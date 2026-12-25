use std::path::Path;
use git2::{Repository, StatusOptions};
use serde::{Deserialize, Serialize};
use crate::error::{AppError, AppResult};
use crate::git::cli::silent_command;
use super::RepoSummary;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiscoveredRepo {
    pub name: String,
    pub path: String,
    pub current_branch: Option<String>,
    pub is_dirty: bool,
}

pub fn open_repository<P: AsRef<Path>>(path: P) -> AppResult<Repository> {
    let repo = Repository::discover(path.as_ref())
        .map_err(|e| AppError::InvalidRepo(format!("Failed to open repository: {}", e)))?;
    Ok(repo)
}

pub fn init_repository<P: AsRef<Path>>(path: P, default_branch: Option<&str>) -> AppResult<Repository> {
    let target_path = path.as_ref();
    if !target_path.exists() {
        std::fs::create_dir_all(target_path)?;
    }
    let repo = Repository::init(target_path)?;

    let branch = default_branch.unwrap_or("main");
    let _ = repo.set_head(&format!("refs/heads/{}", branch));

    Ok(repo)
}

pub fn get_repo_summary(repo: &Repository) -> AppResult<RepoSummary> {
    let repo_path = repo.workdir()
        .or_else(|| repo.path().parent())
        .map(|p| p.to_string_lossy().to_string())
        .unwrap_or_else(|| repo.path().to_string_lossy().to_string());

    let repo_name = Path::new(&repo_path)
        .file_name()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| "Unknown".to_string());

    let is_bare = repo.is_bare();

    let (current_branch, is_detached, head_commit_id) = match repo.head() {
        Ok(head_ref) => {
            let is_detached = repo.head_detached().unwrap_or(false);
            let branch_name = if is_detached {
                None
            } else {
                head_ref.shorthand().map(|s| s.to_string())
            };
            let head_commit = head_ref.target().map(|oid| oid.to_string());
            (branch_name, is_detached, head_commit)
        }
        Err(_) => {
            // Unborn branch (e.g. freshly initialized repo before first commit)
            let unborn_branch = repo.find_reference("HEAD")
                .ok()
                .and_then(|r| r.symbolic_target().map(|s| s.strip_prefix("refs/heads/").unwrap_or(s).to_string()));
            (unborn_branch.or_else(|| Some("main".to_string())), false, None)
        }
    };

    // Calculate dirty / staged files count
    let mut status_opts = StatusOptions::new();
    status_opts.include_untracked(true);
    status_opts.recurse_untracked_dirs(true);
    status_opts.include_ignored(false);

    let (dirty_count, staged_count) = if !is_bare {
        match repo.statuses(Some(&mut status_opts)) {
            Ok(statuses) => {
                let mut dirty = 0;
                let mut staged = 0;
                for entry in statuses.iter() {
                    let s = entry.status();
                    if s.is_index_new() || s.is_index_modified() || s.is_index_deleted() || s.is_index_renamed() || s.is_index_typechange() {
                        staged += 1;
                    }
                    if s.is_wt_new() || s.is_wt_modified() || s.is_wt_deleted() || s.is_wt_renamed() || s.is_wt_typechange() {
                        dirty += 1;
                    }
                }
                (dirty, staged)
            }
            Err(e) => {
                let err_msg = e.message().to_lowercase();
                if err_msg.contains("path too long") || err_msg.contains("filesystem") {
                    let mut fallback = StatusOptions::new();
                    fallback.include_untracked(true);
                    fallback.recurse_untracked_dirs(false);
                    fallback.include_ignored(false);
                    let st_result = repo.statuses(Some(&mut fallback)).or_else(|_| {
                        let mut tracked_only = StatusOptions::new();
                        tracked_only.include_untracked(false);
                        tracked_only.include_ignored(false);
                        repo.statuses(Some(&mut tracked_only))
                    });
                    if let Ok(st) = st_result {
                        let mut dirty = 0;
                        let mut staged = 0;
                        for entry in st.iter() {
                            let s = entry.status();
                            if s.is_index_new() || s.is_index_modified() || s.is_index_deleted() || s.is_index_renamed() || s.is_index_typechange() {
                                staged += 1;
                            }
                            if s.is_wt_new() || s.is_wt_modified() || s.is_wt_deleted() || s.is_wt_renamed() || s.is_wt_typechange() {
                                dirty += 1;
                            }
                        }
                        (dirty, staged)
                    } else {
                        (0, 0)
                    }
                } else {
                    (0, 0)
                }
            }
        }
    } else {
        (0, 0)
    };

    Ok(RepoSummary {
        path: repo_path,
        name: repo_name,
        is_bare,
        current_branch,
        head_commit_id,
        is_detached,
        dirty_files_count: dirty_count,
        staged_files_count: staged_count,
    })
}

pub fn clone_repository(
    url: &str,
    target_path: &str,
    credentials: Option<crate::git::auth::GitCredentials>,
) -> AppResult<RepoSummary> {
    let target = Path::new(target_path);
    if let Some(parent) = target.parent() {
        let _ = std::fs::create_dir_all(parent);
    }

    let mut cmd = silent_command("git");
    cmd.env("GIT_TERMINAL_PROMPT", "0");

    if let Some(ref creds) = credentials {
        if creds.auth_type == "ssh_passphrase" {
            if let Some(ref passphrase) = creds.ssh_passphrase {
                cmd.env("SSH_PASSPHRASE", passphrase);
            }
        } else if let Some(ref token) = creds.token {
            let user = creds.username.as_deref().unwrap_or("x-access-token");
            let auth_str = format!("{}:{}", user, token);
            let b64 = crate::git::auth::base64_encode(auth_str.as_bytes());
            cmd.arg("-c").arg(format!("http.extraHeader=Authorization: Basic {}", b64));
        }
    }

    cmd.arg("clone").arg(url).arg(target_path);

    let output = cmd.output().map_err(|e| AppError::Internal(format!("Failed to execute git clone: {e}")))?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        let stdout = String::from_utf8_lossy(&output.stdout);
        let combined = format!("{}\n{}", stdout, stderr);
        if combined.to_lowercase().contains("401") || combined.to_lowercase().contains("authentication failed") {
            return Err(AppError::GitMessage(format!("AUTH_REQUIRED: {}", combined.trim())));
        }
        return Err(AppError::GitMessage(format!("Clone failed: {}", combined.trim())));
    }

    let repo = open_repository(target_path)?;
    get_repo_summary(&repo)
}

const SKIP_SCAN_DIRS: &[&str] = &[
    "node_modules",
    "target",
    "dist",
    "build",
    ".next",
    ".nuxt",
    "vendor",
    "__pycache__",
];

/// Scan subdirectories (up to `max_depth`, clamped to 1..=3) for Git repositories.
/// Stops descending into a directory once a `.git` folder/file is found there.
pub fn scan_sub_repositories<P: AsRef<Path>>(root_path: P, max_depth: usize) -> AppResult<Vec<DiscoveredRepo>> {
    let root = root_path.as_ref();
    if !root.is_dir() {
        return Ok(Vec::new());
    }

    let depth_limit = max_depth.clamp(1, 3);
    let mut results = Vec::new();
    scan_dir_recursive(root, 0, depth_limit, &mut results);

    results.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(results)
}

fn scan_dir_recursive(
    dir: &Path,
    current_depth: usize,
    max_depth: usize,
    results: &mut Vec<DiscoveredRepo>,
) {
    if current_depth >= max_depth {
        return;
    }

    let Ok(entries) = std::fs::read_dir(dir) else {
        return;
    };

    for entry in entries.flatten() {
        let child_path = entry.path();
        if !child_path.is_dir() {
            continue;
        }

        let Some(name_os) = child_path.file_name() else {
            continue;
        };
        let name = name_os.to_string_lossy().to_string();

        // Skip hidden folders and common dependency/build directories
        if name.starts_with('.') || SKIP_SCAN_DIRS.contains(&name.as_str()) {
            continue;
        }

        if child_path.join(".git").exists() {
            if let Ok(repo) = Repository::open(&child_path) {
                let current_branch = match repo.head() {
                    Ok(head) => {
                        if head.is_branch() {
                            head.shorthand().map(|s| s.to_string())
                        } else {
                            head.target().map(|oid| format!("{:.7}", oid))
                        }
                    }
                    Err(_) => repo
                        .find_reference("HEAD")
                        .ok()
                        .and_then(|r| r.symbolic_target().map(|s| s.trim_start_matches("refs/heads/").to_string())),
                };

                let mut opts = StatusOptions::new();
                opts.include_untracked(true)
                    .recurse_untracked_dirs(false)
                    .exclude_submodules(true);
                let is_dirty = repo
                    .statuses(Some(&mut opts))
                    .map(|s| !s.is_empty())
                    .unwrap_or(false);

                results.push(DiscoveredRepo {
                    name,
                    path: child_path.to_string_lossy().replace('\\', "/"),
                    current_branch,
                    is_dirty,
                });
            }
            // Do not descend into an already-discovered repository
            continue;
        }

        scan_dir_recursive(&child_path, current_depth + 1, max_depth, results);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_init_repository_and_summary() {
        let temp_dir = tempfile::tempdir().unwrap();
        let target_path = temp_dir.path().join("my_new_project");

        // 1. Initialize new repo with default branch "main"
        let repo = init_repository(&target_path, Some("main")).expect("Failed to init repository");
        assert!(repo.path().exists());

        // 2. Summary should detect unborn "main" branch and 0 commits
        let summary = get_repo_summary(&repo).expect("Failed to get summary");
        assert_eq!(summary.current_branch, Some("main".to_string()));
        assert_eq!(summary.head_commit_id, None);
        assert_eq!(summary.dirty_files_count, 0);

        // 3. Open repository directly
        let opened_repo = open_repository(&target_path).expect("Failed to reopen repository");
        let summary2 = get_repo_summary(&opened_repo).expect("Failed to get summary2");
        assert_eq!(summary2.current_branch, Some("main".to_string()));
    }

    #[test]
    fn test_scan_sub_repositories() {
        let temp_dir = tempfile::tempdir().unwrap();
        let workspace = temp_dir.path().join("zapoviet");
        std::fs::create_dir_all(&workspace).unwrap();
        std::fs::create_dir_all(workspace.join("non_git_folder")).unwrap();

        init_repository(workspace.join("zapo-common"), Some("main")).unwrap();
        init_repository(workspace.join("zapo-vlxd"), Some("dev")).unwrap();

        let found = scan_sub_repositories(&workspace, 2).unwrap();
        assert_eq!(found.len(), 2);
        assert_eq!(found[0].name, "zapo-common");
        assert_eq!(found[0].current_branch.as_deref(), Some("main"));
        assert_eq!(found[1].name, "zapo-vlxd");
        assert_eq!(found[1].current_branch.as_deref(), Some("dev"));
    }
}

