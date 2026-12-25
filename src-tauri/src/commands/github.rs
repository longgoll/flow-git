use reqwest::header::{ACCEPT, AUTHORIZATION, LOCATION, USER_AGENT};
use reqwest::redirect::Policy;
use reqwest::StatusCode;
use std::time::Duration;
use tauri::{command, State};

use crate::commands::state::AppState;
use crate::error::{AppError, AppResult};

const GITHUB_API_BASE: &str = "https://api.github.com";

/// Resolve the effective GitHub token from the explicit parameter or the stored active GitHub account.
fn resolve_github_token(state: &AppState, token: Option<String>) -> Option<String> {
    if let Some(t) = token {
        let trimmed = t.trim().to_string();
        if !trimmed.is_empty() {
            return Some(trimmed);
        }
    }

    state
        .account_store
        .get_active_account(Some("github"))
        .ok()
        .flatten()
        .map(|acc| acc.token)
        .filter(|t| !t.trim().is_empty())
}

/// Fetch raw GitHub Actions job logs via Rust HTTP client.
/// Bypasses WebView CORS restrictions and handles 302 redirects to signed Azure Blob Storage URLs
/// without forwarding the GitHub Authorization header to third-party storage.
#[command]
pub async fn fetch_github_job_logs(
    owner: String,
    repo: String,
    job_id: u64,
    token: Option<String>,
    state: State<'_, AppState>,
) -> AppResult<String> {
    let owner_trimmed = owner.trim();
    let repo_trimmed = repo.trim();
    if owner_trimmed.is_empty() || repo_trimmed.is_empty() {
        return Err(AppError::GitMessage(
            "Repository owner and name are required to fetch GitHub Actions logs.".to_string(),
        ));
    }

    let effective_token = resolve_github_token(&state, token);
    let url = format!(
        "{GITHUB_API_BASE}/repos/{owner_trimmed}/{repo_trimmed}/actions/jobs/{job_id}/logs"
    );

    let no_redirect_client = reqwest::Client::builder()
        .redirect(Policy::none())
        .timeout(Duration::from_secs(30))
        .build()
        .map_err(|e| AppError::Internal(format!("Failed to initialize HTTP client: {e}")))?;

    let mut req = no_redirect_client
        .get(&url)
        .header(USER_AGENT, "FlowGit-Desktop")
        .header(ACCEPT, "application/vnd.github+json")
        .header("X-GitHub-Api-Version", "2022-11-28");

    if let Some(ref tok) = effective_token {
        req = req.header(AUTHORIZATION, format!("Bearer {tok}"));
    }

    let res = req
        .send()
        .await
        .map_err(|e| AppError::GitMessage(format!("Failed to reach GitHub API: {e}")))?;

    let status = res.status();

    if status.is_redirection() {
        let location = res
            .headers()
            .get(LOCATION)
            .and_then(|v| v.to_str().ok())
            .map(|s| s.to_string())
            .ok_or_else(|| {
                AppError::GitMessage(
                    "GitHub API returned a redirect without a Location header.".to_string(),
                )
            })?;

        // Follow the signed storage URL without sending GitHub's Authorization header
        let storage_client = reqwest::Client::builder()
            .timeout(Duration::from_secs(60))
            .build()
            .map_err(|e| AppError::Internal(format!("Failed to initialize HTTP client: {e}")))?;

        let storage_res = storage_client
            .get(&location)
            .header(USER_AGENT, "FlowGit-Desktop")
            .send()
            .await
            .map_err(|e| {
                AppError::GitMessage(format!("Failed to download job logs from storage: {e}"))
            })?;

        let storage_status = storage_res.status();
        if !storage_status.is_success() {
            return Err(AppError::GitMessage(format!(
                "Failed to download job logs from storage (HTTP {}).",
                storage_status.as_u16()
            )));
        }

        return storage_res.text().await.map_err(|e| {
            AppError::GitMessage(format!("Failed to read job logs response body: {e}"))
        });
    }

    if status.is_success() {
        return res.text().await.map_err(|e| {
            AppError::GitMessage(format!("Failed to read job logs response body: {e}"))
        });
    }

    match status {
        StatusCode::UNAUTHORIZED => Err(AppError::GitMessage(
            "GitHub authentication is required or your token has expired (HTTP 401). Please connect your GitHub account.".to_string(),
        )),
        StatusCode::FORBIDDEN => Err(AppError::GitMessage(
            "Access denied or GitHub API rate limit exceeded (HTTP 403). Please connect a GitHub account with actions:read permission.".to_string(),
        )),
        StatusCode::NOT_FOUND => Err(AppError::NotFound(
            "Job logs were not found. The job may still be queued/in progress or logs have expired (HTTP 404).".to_string(),
        )),
        StatusCode::GONE => Err(AppError::NotFound(
            "Job logs have expired and are no longer available (HTTP 410).".to_string(),
        )),
        _ => Err(AppError::GitMessage(format!(
            "GitHub API error while fetching job logs (HTTP {}).",
            status.as_u16()
        ))),
    }
}
