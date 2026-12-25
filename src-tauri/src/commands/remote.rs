use tauri::{command, State};
use crate::commands::state::AppState;
use crate::error::{AppError, AppResult};
use crate::git::{
    auth::GitCredentials,
    remote_ops::{
        add_remote as git_add_remote, fetch_specific_remote as git_fetch_remote,
        get_incoming_commits as git_get_incoming_commits, get_remotes as git_get_remotes,
        remove_remote as git_remove_remote, set_remote_url as git_set_remote_url,
        silent_background_fetch as git_silent_background_fetch, BackgroundFetchResult,
        CommitSummary, RemoteInfo,
    },
    repo::open_repository as git_open_repo,
};

#[command]
pub async fn get_remotes(path: String) -> AppResult<Vec<RemoteInfo>> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_get_remotes(&repo)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn add_remote(path: String, name: String, url: String) -> AppResult<RemoteInfo> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_add_remote(&repo, &name, &url)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn remove_remote(path: String, name: String) -> AppResult<()> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_remove_remote(&repo, &name)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn set_remote_url(path: String, name: String, new_url: String) -> AppResult<()> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_set_remote_url(&repo, &name, &new_url)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn fetch_remote(
    path: String,
    name: String,
    credentials: Option<GitCredentials>,
    state: State<'_, AppState>,
) -> AppResult<String> {
    let effective_creds =
        crate::commands::auth::resolve_remote_credentials(&state, &path, &name, credentials);
    let repo_lock = state.get_repo_lock(&path);
    tokio::task::spawn_blocking(move || {
        let _guard = repo_lock.lock().unwrap_or_else(|p| p.into_inner());
        let repo = git_open_repo(&path)?;
        git_fetch_remote(&repo, &name, effective_creds)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn silent_background_fetch(
    path: String,
    remote: Option<String>,
    credentials: Option<GitCredentials>,
    state: State<'_, AppState>,
) -> AppResult<BackgroundFetchResult> {
    let target_remote = remote.as_deref().unwrap_or("origin");
    let effective_creds =
        crate::commands::auth::resolve_remote_credentials(&state, &path, target_remote, credentials);
    let repo_lock = state.get_repo_lock(&path);
    tokio::task::spawn_blocking(move || {
        let _guard = repo_lock.lock().unwrap_or_else(|p| p.into_inner());
        let repo = git_open_repo(&path)?;
        git_silent_background_fetch(&repo, remote.as_deref(), effective_creds)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn get_incoming_commits(
    path: String,
    branch: Option<String>,
) -> AppResult<Vec<CommitSummary>> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_get_incoming_commits(&repo, branch.as_deref())
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}


