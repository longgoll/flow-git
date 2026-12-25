mod common;

use flowgit_lib::git::branches::{checkout_branch, create_branch};
use flowgit_lib::git::conflict::resolve_conflict_file;
use flowgit_lib::git::diff::{
    get_commit_file_diff, get_working_tree_file_diff, stage_all, stage_hunk, unstage_all,
    unstage_hunk,
};
use flowgit_lib::git::focus::get_focus_branch_info;
use flowgit_lib::git::history::{get_commit_detail, get_paginated_commit_history};
use flowgit_lib::git::lfs::get_lfs_summary;
use flowgit_lib::git::rebase::{continue_rebase, execute_rebase, is_rebasing, skip_rebase};
use flowgit_lib::git::sparse::{
    disable_sparse_checkout, get_sparse_checkout_info, reapply_sparse_checkout, set_sparse_checkout,
};
use flowgit_lib::git::status::get_working_tree_status;
use flowgit_lib::git::submodule::get_submodules;

#[test]
fn test_sparse_checkout_and_directory_discovery() {
    let (dir, repo) = common::setup_test_repo();
    common::commit_file(&repo, "apps/web/index.ts", "export {};\n", "add web");
    common::commit_file(&repo, "packages/core/lib.rs", "pub fn x() {}\n", "add core");

    let repo_path = dir.path().to_string_lossy().to_string();
    let info = get_sparse_checkout_info(&repo_path).unwrap();
    assert!(!info.is_enabled);
    assert!(info.available_directories.contains(&"apps".to_string()));
    assert!(info.available_directories.contains(&"packages".to_string()));

    // Enable sparse checkout on apps only
    set_sparse_checkout(&repo_path, vec!["apps".to_string()], true).unwrap();
    let enabled_info = get_sparse_checkout_info(&repo_path).unwrap();
    assert!(enabled_info.is_enabled);
    assert!(dir.path().join("apps/web/index.ts").exists());
    assert!(!dir.path().join("packages/core/lib.rs").exists());

    // Reapply & Disable
    reapply_sparse_checkout(&repo_path).unwrap();
    disable_sparse_checkout(&repo_path).unwrap();
    let disabled_info = get_sparse_checkout_info(&repo_path).unwrap();
    assert!(!disabled_info.is_enabled);
    assert!(dir.path().join("packages/core/lib.rs").exists());
}

#[test]
fn test_focus_branch_ahead_behind_and_lfs_summary() {
    let (dir, repo) = common::setup_test_repo();
    let main_branch = repo.head().unwrap().shorthand().unwrap().to_string();

    create_branch(&repo, "feature/focus", "HEAD", false).unwrap();
    checkout_branch(&repo, "feature/focus").unwrap();
    common::commit_file(&repo, "f1.txt", "1\n", "focus 1");
    common::commit_file(&repo, "f2.txt", "2\n", "focus 2");

    checkout_branch(&repo, &main_branch).unwrap();
    common::commit_file(&repo, "m1.txt", "m\n", "main 1");

    let focus = get_focus_branch_info(&repo, Some("feature/focus"), Some(&main_branch)).unwrap();
    assert_eq!(focus.branch_name, "feature/focus");
    assert_eq!(focus.base_branch, main_branch);
    assert_eq!(focus.ahead_count, 2);
    assert_eq!(focus.behind_count, 1);
    assert_eq!(focus.commits.len(), 3); // 2 ahead commits + 1 base anchor node
    assert!(focus.commits[2].is_trunk);

    // LFS summary on normal repo (should not panic even if git-lfs is absent or uninitialized)
    let lfs = get_lfs_summary(&repo, &dir.path().to_string_lossy()).unwrap();
    assert!(lfs.tracked_patterns.is_empty());

    // Submodules on normal repo
    let sms = get_submodules(&repo).unwrap();
    assert!(sms.is_empty());
}

#[test]
fn test_rebase_conflict_resolve_and_continue_and_skip() {
    let (_dir, repo) = common::setup_test_repo();
    let main_branch = repo.head().unwrap().shorthand().unwrap().to_string();

    // Create feature branch with 2 commits, first conflicts with main
    create_branch(&repo, "feat-cont", "HEAD", false).unwrap();
    checkout_branch(&repo, "feat-cont").unwrap();
    common::commit_file(&repo, "file1.txt", "Line 1\nFeature Line 2\nLine 3\n", "feat 1");
    common::commit_file(&repo, "extra.txt", "extra\n", "feat 2");

    checkout_branch(&repo, &main_branch).unwrap();
    common::commit_file(&repo, "file1.txt", "Line 1\nMain Line 2\nLine 3\n", "main edit");

    checkout_branch(&repo, "feat-cont").unwrap();
    let res = execute_rebase(&repo, &main_branch).unwrap();
    assert_eq!(res.status, "conflict");
    assert!(is_rebasing(&repo));

    // Continuing without resolving still returns conflict
    let still_conflict = continue_rebase(&repo).unwrap();
    assert_eq!(still_conflict.status, "conflict");

    // Resolve and continue
    resolve_conflict_file(&repo, "file1.txt", "Line 1\nResolved Line 2\nLine 3\n").unwrap();
    let cont_res = continue_rebase(&repo).unwrap();
    assert_eq!(cont_res.status, "completed");
    assert!(!is_rebasing(&repo));

    // Now test skip_rebase on a conflicting commit
    create_branch(&repo, "feat-skip", &main_branch, false).unwrap();
    checkout_branch(&repo, "feat-skip").unwrap();
    common::commit_file(&repo, "file1.txt", "Line 1\nSkip Me\nLine 3\n", "skip commit");
    checkout_branch(&repo, &main_branch).unwrap();
    common::commit_file(&repo, "file1.txt", "Line 1\nMain Newer\nLine 3\n", "main newer");

    checkout_branch(&repo, "feat-skip").unwrap();
    let res2 = execute_rebase(&repo, &main_branch).unwrap();
    assert_eq!(res2.status, "conflict");
    let skip_res = skip_rebase(&repo).unwrap();
    assert_eq!(skip_res.status, "completed");
    assert!(!is_rebasing(&repo));
}

#[test]
fn test_diff_hunks_stage_unstage_and_paginated_history() {
    let (dir, repo) = common::setup_test_repo();

    // Create multi-hunk file
    let original = (1..=20).map(|i| format!("line {i}")).collect::<Vec<_>>().join("\n") + "\n";
    let c1 = common::commit_file(&repo, "multi.txt", &original, "add multi").to_string();

    // Modify line 2 and line 19 (2 separate hunks)
    let modified = (1..=20)
        .map(|i| match i {
            2 => "line 2 MODIFIED".to_string(),
            19 => "line 19 MODIFIED".to_string(),
            _ => format!("line {i}"),
        })
        .collect::<Vec<_>>()
        .join("\n")
        + "\n";
    std::fs::write(dir.path().join("multi.txt"), &modified).unwrap();

    // Unstaged diff has 2 hunks
    let unstaged_diff = get_working_tree_file_diff(&repo, "multi.txt", false, None).unwrap();
    assert_eq!(unstaged_diff.hunks.len(), 2);

    // Stage only hunk 0
    stage_hunk(&repo, "multi.txt", 0).unwrap();
    let st = get_working_tree_status(&repo).unwrap();
    assert_eq!(st.staged.len(), 1);
    assert_eq!(st.unstaged.len(), 1);

    // Unstage hunk 0
    unstage_hunk(&repo, "multi.txt", 0).unwrap();
    let st2 = get_working_tree_status(&repo).unwrap();
    assert!(st2.staged.is_empty());
    assert_eq!(st2.unstaged.len(), 1);

    // Stage all & unstage all
    stage_all(&repo).unwrap();
    assert_eq!(get_working_tree_status(&repo).unwrap().staged.len(), 1);
    unstage_all(&repo).unwrap();
    assert!(get_working_tree_status(&repo).unwrap().staged.is_empty());

    // Commit detail & commit file diff
    let detail = get_commit_detail(&repo, &c1).unwrap();
    assert_eq!(detail.message.trim(), "add multi");
    assert_eq!(detail.files_changed.len(), 1);

    let commit_diff = get_commit_file_diff(&repo, &c1, "multi.txt", None).unwrap();
    assert!(!commit_diff.hunks.is_empty());

    // Paginated commit history
    let page1 = get_paginated_commit_history(&repo, 0, 1).unwrap();
    assert_eq!(page1.commits.len(), 1);
    assert!(page1.has_more);
    let page2 = get_paginated_commit_history(&repo, 1, 10).unwrap();
    assert!(!page2.commits.is_empty());
}
