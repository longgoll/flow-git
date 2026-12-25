use git2::Repository;
use serde::{Deserialize, Serialize};
use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReflogEntry {
    pub index: usize,
    pub commit_id: String,
    pub short_id: String,
    pub old_id: String,
    pub action: String,
    pub message: String,
    pub committer: String,
    pub timestamp: i64,
    pub is_orphaned: bool,
}


pub fn get_reflog_entries(repo: &Repository, limit: Option<usize>) -> AppResult<Vec<ReflogEntry>> {
    let reflog = repo.reflog("HEAD").map_err(|e| {
        AppError::Internal(format!("Failed to open reflog: {e}"))
    })?;

    let limit = limit.unwrap_or(100);
    let count = reflog.len();

    // Collect all local branch tips
    let mut branch_tips = Vec::new();
    if let Ok(branches) = repo.branches(Some(git2::BranchType::Local)) {
        for branch_res in branches {
            if let Ok((branch, _)) = branch_res {
                if let Ok(commit) = branch.get().peel_to_commit() {
                    branch_tips.push(commit.id());
                }
            }
        }
    }

    let mut entries = Vec::new();
    for i in 0..count {
        if entries.len() >= limit {
            break;
        }
        let idx = count - 1 - i;
        if let Some(entry) = reflog.get(idx) {
            let commit_oid = entry.id_new();
            let old_oid = entry.id_old();
            let msg = entry.message().unwrap_or("").to_string();
            let committer = entry.committer().name().unwrap_or("Unknown").to_string();
            let timestamp = entry.committer().when().seconds();

            let action = if let Some(first) = msg.split(':').next() {
                first.trim().to_lowercase()
            } else {
                "unknown".to_string()
            };

            let is_orphaned = if branch_tips.is_empty() {
                false
            } else {
                let mut reachable = false;
                for &tip in &branch_tips {
                    if tip == commit_oid || repo.graph_descendant_of(tip, commit_oid).unwrap_or(false) {
                        reachable = true;
                        break;
                    }
                }
                !reachable
            };

            let commit_id_str = commit_oid.to_string();
            let short_id: String = commit_id_str.chars().take(7).collect();

            entries.push(ReflogEntry {
                index: i,
                commit_id: commit_id_str,
                short_id,
                old_id: old_oid.to_string(),
                action,
                message: msg,
                committer,
                timestamp,
                is_orphaned,
            });
        }
    }

    Ok(entries)
}

pub fn restore_lost_commit(repo: &Repository, commit_id: &str, branch_name: &str) -> AppResult<String> {
    let oid = git2::Oid::from_str(commit_id)
        .map_err(|e| AppError::Internal(format!("Invalid commit SHA {commit_id}: {e}")))?;
    let commit = repo.find_commit(oid)
        .map_err(|e| AppError::Internal(format!("Commit {commit_id} not found: {e}")))?;

    let clean_name = branch_name.trim().replace("refs/heads/", "");
    if clean_name.is_empty() {
        return Err(AppError::Internal("Branch name cannot be empty".into()));
    }

    let branch = repo.branch(&clean_name, &commit, false)
        .map_err(|e| AppError::Internal(format!("Failed to create rescue branch '{clean_name}': {e}")))?;

    let refname = branch.get().name().unwrap_or("").to_string();
    Ok(refname)
}

pub fn recover_reflog_target(
    repo: &Repository,
    commit_id: &str,
    target_branch: Option<String>,
) -> AppResult<String> {
    let branch = target_branch.unwrap_or_else(|| format!("rescue-{}", &commit_id[..7.min(commit_id.len())]));
    restore_lost_commit(repo, commit_id, &branch)
}

