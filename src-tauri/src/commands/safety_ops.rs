use tauri::{command, State};
use crate::commands::state::AppState;
use crate::error::{AppError, AppResult};
use crate::git::{
    commit_ops::{create_tag as git_create_tag, delete_tag as git_delete_tag},
    repo::open_repository as git_open_repo,
    safety::{
        get_reflog_entries as git_get_reflog_entries,
        restore_lost_commit as git_restore_lost_commit,
        scan_staged_secrets as git_scan_staged_secrets,
        ReflogEntry, SecretFinding,
    },
};
use crate::storage::action_log::ActionRecord;

#[command]
pub async fn list_actions(
    path: String,
    limit: Option<usize>,
    state: State<'_, AppState>,
) -> AppResult<Vec<ActionRecord>> {
    let action_store = state.action_store.clone();
    tokio::task::spawn_blocking(move || {
        action_store.list_actions(&path, limit.unwrap_or(50))
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn undo_action(path: String, state: State<'_, AppState>) -> AppResult<ActionRecord> {
    let action_store = state.action_store.clone();
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        action_store.undo_action(&repo)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn redo_action(path: String, state: State<'_, AppState>) -> AppResult<ActionRecord> {
    let action_store = state.action_store.clone();
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        action_store.redo_action(&repo)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn time_travel_to(
    path: String,
    action_id: i64,
    state: State<'_, AppState>,
) -> AppResult<ActionRecord> {
    let action_store = state.action_store.clone();
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        action_store.time_travel_to(&repo, action_id)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn create_tag(
    path: String,
    tag_name: String,
    target_commit_id: String,
    message: Option<String>,
) -> AppResult<String> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_create_tag(&repo, &tag_name, &target_commit_id, message.as_deref())
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn delete_tag(
    path: String,
    tag_name: String,
) -> AppResult<()> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_delete_tag(&repo, &tag_name)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn scan_staged_secrets(path: String) -> AppResult<Vec<SecretFinding>> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_scan_staged_secrets(&repo)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn get_reflog_entries(
    path: String,
    limit: Option<usize>,
) -> AppResult<Vec<ReflogEntry>> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_get_reflog_entries(&repo, limit)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn restore_lost_commit(
    path: String,
    commit_id: String,
    branch_name: String,
    state: State<'_, AppState>,
) -> AppResult<String> {
    let action_store = state.action_store.clone();
    let path_clone = path.clone();
    let cid_clone = commit_id.clone();
    let bname_clone = branch_name.clone();

    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        let prev_head = repo
            .head()
            .ok()
            .and_then(|h| h.target())
            .map(|t| t.to_string())
            .unwrap_or_default();

        let refname = git_restore_lost_commit(&repo, &commit_id, &branch_name)?;

        let _ = action_store.record_action(
            &path_clone,
            "restore_lost_commit",
            &format!(
                "Restored lost commit {} to branch {}",
                &cid_clone[..7.min(cid_clone.len())],
                bname_clone
            ),
            &prev_head,
            &cid_clone,
            Some(&bname_clone),
            "safe",
        );

        Ok(refname)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}
