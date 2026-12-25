use tauri::command;
use crate::error::{AppError, AppResult};
use crate::git::{
    repo::open_repository as git_open_repo,
    signing::{
        get_commit_signature as git_get_commit_signature,
        get_signing_config as git_get_signing_config,
        set_signing_config as git_set_signing_config,
        SignatureInfo, SigningConfig,
    },
    tree::{
        get_file_content as git_get_file_content,
        get_tree_entries as git_get_tree_entries,
        grep_repository_content as git_grep_repository_content,
        open_file_in_editor as git_open_file_in_editor,
        reveal_in_file_manager as git_reveal_in_file_manager,
        save_file_content as git_save_file_content,
        FileGrepMatch,
    },
    FileContentResponse, TreeEntryItem,
};

#[command]
pub async fn get_tree_entries(
    path: String,
    dir_path: Option<String>,
    commit_oid: Option<String>,
) -> AppResult<Vec<TreeEntryItem>> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_get_tree_entries(&repo, dir_path.as_deref(), commit_oid.as_deref())
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn get_file_content(
    path: String,
    file_path: String,
    commit_oid: Option<String>,
) -> AppResult<FileContentResponse> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_get_file_content(&repo, &file_path, commit_oid.as_deref())
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn save_file_content(
    path: String,
    file_path: String,
    content: String,
) -> AppResult<()> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_save_file_content(&repo, &file_path, &content)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn grep_repository_content(
    path: String,
    query: String,
    case_sensitive: Option<bool>,
    max_results: Option<usize>,
) -> AppResult<Vec<FileGrepMatch>> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_grep_repository_content(
            &repo,
            &query,
            case_sensitive.unwrap_or(false),
            max_results.unwrap_or(200),
        )
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn open_in_external_editor(
    full_path: String,
    editor: Option<String>,
) -> AppResult<()> {
    tokio::task::spawn_blocking(move || {
        git_open_file_in_editor(&full_path, editor.as_deref())
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn reveal_in_file_manager(
    full_path: String,
) -> AppResult<()> {
    tokio::task::spawn_blocking(move || {
        git_reveal_in_file_manager(&full_path)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn export_commit_patch(
    path: String,
    commit_id: String,
) -> AppResult<String> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        crate::git::patch::export_commit_patch(&repo, &commit_id)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn check_patch(
    path: String,
    patch_content: String,
) -> AppResult<crate::git::patch::PatchCheckResult> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        crate::git::patch::check_patch(&repo, &patch_content)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn apply_patch(
    path: String,
    patch_content: String,
    stage_to_index: Option<bool>,
    reverse: Option<bool>,
) -> AppResult<crate::git::patch::PatchApplyResult> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        crate::git::patch::apply_patch(
            &repo,
            &patch_content,
            stage_to_index.unwrap_or(false),
            reverse.unwrap_or(false),
        )
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn get_repo_file_churn(
    path: String,
    max_commits: Option<usize>,
) -> AppResult<Vec<crate::git::stats::FileChurnInfo>> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        crate::git::stats::get_repo_file_churn(&repo, max_commits)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn get_commit_signature(
    path: String,
    commit_id: String,
) -> AppResult<SignatureInfo> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_get_commit_signature(&repo, &commit_id)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn get_signing_config(path: String) -> AppResult<SigningConfig> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_get_signing_config(&repo)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}

#[command]
pub async fn set_signing_config(
    path: String,
    gpg_sign: bool,
    gpg_format: String,
    signing_key: Option<String>,
    is_global: Option<bool>,
) -> AppResult<SigningConfig> {
    tokio::task::spawn_blocking(move || {
        let repo = git_open_repo(&path)?;
        git_set_signing_config(
            &repo,
            gpg_sign,
            &gpg_format,
            signing_key.as_deref(),
            is_global.unwrap_or(false),
        )?;
        git_get_signing_config(&repo)
    })
    .await
    .map_err(|e| AppError::Internal(e.to_string()))?
}
