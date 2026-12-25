mod common;

use flowgit_lib::git::bisect::{
    abort_bisect, bisect_step, get_bisect_status, run_auto_bisect, start_bisect,
};
use flowgit_lib::git::branches::{checkout_branch, create_branch};
use flowgit_lib::git::interactive_rebase::{
    execute_interactive_rebase, prepare_interactive_rebase,
};
use flowgit_lib::git::patch::{apply_patch, check_patch, export_commit_patch};
use flowgit_lib::git::rebase::{abort_operation, execute_rebase, is_rebasing};
use flowgit_lib::git::stacked::{get_unpushed_commits, reorder_stacked_commits};
use flowgit_lib::git::worktree::{add_worktree, list_worktrees, remove_worktree};
use flowgit_lib::storage::action_log::ActionLogStore;

#[test]
fn test_rebase_clean_and_conflict_abort() {
    let (dir, repo) = common::setup_test_repo();
    let main_branch = repo.head().unwrap().shorthand().unwrap().to_string();

    // Create feature branch from initial commit
    create_branch(&repo, "feature", "HEAD", false).unwrap();
    checkout_branch(&repo, "feature").unwrap();
    common::commit_file(&repo, "feat.txt", "feature line\n", "feat commit");

    // Advance main with non-conflicting file
    checkout_branch(&repo, &main_branch).unwrap();
    common::commit_file(&repo, "main.txt", "main line\n", "main commit");

    // Switch back to feature and test dirty workdir guard
    checkout_branch(&repo, "feature").unwrap();
    std::fs::write(dir.path().join("feat.txt"), "dirty\n").unwrap();
    assert!(execute_rebase(&repo, &main_branch).is_err());

    // Clean workdir and execute clean rebase
    std::fs::write(dir.path().join("feat.txt"), "feature line\n").unwrap();
    let res = execute_rebase(&repo, &main_branch).unwrap();
    assert_eq!(res.status, "completed");
    assert!(!is_rebasing(&repo));
    assert!(dir.path().join("main.txt").exists());

    // Now create conflicting change on main and feature
    common::commit_file(&repo, "shared.txt", "from feature\n", "feature shared");
    checkout_branch(&repo, &main_branch).unwrap();
    common::commit_file(&repo, "shared.txt", "from main\n", "main shared");
    checkout_branch(&repo, "feature").unwrap();

    let conflict_res = execute_rebase(&repo, &main_branch).unwrap();
    assert_eq!(conflict_res.status, "conflict");
    assert!(is_rebasing(&repo));
    assert!(conflict_res.conflicted_files.contains(&"shared.txt".to_string()));

    // Abort rebase
    abort_operation(&repo).unwrap();
    assert!(!is_rebasing(&repo));
}

#[test]
fn test_interactive_rebase_drop_and_pick() {
    let (dir, repo) = common::setup_test_repo();
    let base_oid = repo.head().unwrap().target().unwrap().to_string();

    common::commit_file(&repo, "keep.txt", "keep\n", "keep commit");
    common::commit_file(&repo, "drop_me.txt", "drop\n", "drop commit");
    common::commit_file(&repo, "keep2.txt", "keep2\n", "keep2 commit");

    let mut todos = prepare_interactive_rebase(&repo, &base_oid).unwrap();
    assert_eq!(todos.len(), 3);
    assert_eq!(todos[0].summary, "keep commit");
    assert_eq!(todos[1].summary, "drop commit");
    assert_eq!(todos[2].summary, "keep2 commit");

    todos[1].action = "drop".to_string();
    let res = execute_interactive_rebase(&repo, &base_oid, todos).unwrap();
    assert_eq!(res.status, "completed");
    assert!(dir.path().join("keep.txt").exists());
    assert!(!dir.path().join("drop_me.txt").exists());
    assert!(dir.path().join("keep2.txt").exists());
}

#[test]
fn test_bisect_manual_and_auto() {
    let (_dir, repo) = common::setup_test_repo();
    let good_oid = repo.head().unwrap().target().unwrap().to_string();

    common::commit_file(&repo, "status.txt", "ok\n", "step 1 ok");
    let culprit_oid = common::commit_file(&repo, "status.txt", "BUG\n", "step 2 bug").to_string();
    let bad_oid = common::commit_file(&repo, "other.txt", "later\n", "step 3 later").to_string();

    // Manual bisect
    let st = start_bisect(&repo, &bad_oid, &good_oid).unwrap();
    assert!(st.is_active);
    let mut cur = st;
    while cur.is_active {
        let content = std::fs::read_to_string(repo.workdir().unwrap().join("status.txt")).unwrap();
        let is_good = !content.contains("BUG");
        cur = bisect_step(&repo, is_good).unwrap();
    }
    assert_eq!(cur.culprit_commit_id.as_deref(), Some(culprit_oid.as_str()));
    abort_bisect(&repo).unwrap();
    assert!(!get_bisect_status(&repo).unwrap().is_active);

    // Auto bisect
    start_bisect(&repo, &bad_oid, &good_oid).unwrap();
    let auto_res = run_auto_bisect::<fn(&_)>(
        &repo,
        "grep -q 'BUG' status.txt && exit 1 || exit 0",
        None,
    )
    .unwrap();
    assert!(auto_res.completed);
    assert_eq!(
        auto_res.status.culprit_commit_id.as_deref(),
        Some(culprit_oid.as_str())
    );
    abort_bisect(&repo).unwrap();
}

#[test]
fn test_stacked_commits_reorder_including_oldest() {
    let (dir, repo) = common::setup_test_repo();
    let db_path = dir.path().join("action_log.db");
    let action_store = ActionLogStore::new(&db_path).unwrap();
    let repo_path = dir.path().to_string_lossy().to_string();

    let c1 = common::commit_file(&repo, "f1.txt", "1\n", "commit 1").to_string();
    let c2 = common::commit_file(&repo, "f2.txt", "2\n", "commit 2").to_string();
    let c3 = common::commit_file(&repo, "f3.txt", "3\n", "commit 3").to_string();

    let unpushed = get_unpushed_commits(&repo).unwrap();
    assert!(unpushed.len() >= 3);

    // Reorder so oldest (c1) moves to newest: [c2, c3, c1] (oldest-first)
    let new_tip = reorder_stacked_commits(
        &repo,
        &action_store,
        &repo_path,
        vec![c2.clone(), c3.clone(), c1.clone()],
    )
    .unwrap();

    let tip_commit = repo
        .find_commit(git2::Oid::from_str(&new_tip).unwrap())
        .unwrap();
    assert_eq!(tip_commit.summary(), Some("commit 1"));
    assert_eq!(tip_commit.parent(0).unwrap().summary(), Some("commit 3"));
    assert_eq!(
        tip_commit.parent(0).unwrap().parent(0).unwrap().summary(),
        Some("commit 2")
    );
}

#[test]
fn test_worktree_lifecycle() {
    let (dir, repo) = common::setup_test_repo();
    let wt_dir = tempfile::tempdir().unwrap();
    let wt_path = wt_dir.path().join("wt1");

    let initial_list = list_worktrees(&repo).unwrap();
    assert_eq!(initial_list.len(), 1);
    assert!(initial_list[0].is_main);

    create_branch(&repo, "wt-branch", "HEAD", false).unwrap();
    let added = add_worktree(
        &repo,
        "wt1",
        &wt_path.to_string_lossy(),
        Some("wt-branch"),
    )
    .unwrap();
    assert_eq!(added.name, "wt1");
    assert!(wt_path.join("file1.txt").exists());

    let list_after = list_worktrees(&repo).unwrap();
    assert_eq!(list_after.len(), 2);

    remove_worktree(&repo, "wt1").unwrap();
    let list_final = list_worktrees(&repo).unwrap();
    assert_eq!(list_final.len(), 1);
    drop(dir);
}

#[test]
fn test_patch_export_check_and_apply() {
    let (dir, repo) = common::setup_test_repo();
    let base_oid = repo.head().unwrap().target().unwrap();

    let c1 = common::commit_file(&repo, "patched.txt", "patched content\n", "add patched");
    let patch_text = export_commit_patch(&repo, &c1.to_string()).unwrap();
    assert!(patch_text.contains("Subject: [PATCH] add patched"));
    assert!(patch_text.contains("+patched content"));

    // Reset back to base so patched.txt doesn't exist
    let base_obj = repo.find_object(base_oid, None).unwrap();
    repo.reset(&base_obj, git2::ResetType::Hard, None).unwrap();
    assert!(!dir.path().join("patched.txt").exists());

    // Check empty patch
    let empty_chk = check_patch(&repo, "   ").unwrap();
    assert!(!empty_chk.can_apply);

    // Check valid patch
    let chk = check_patch(&repo, &patch_text).unwrap();
    assert!(chk.can_apply);
    assert_eq!(chk.files.len(), 1);
    assert_eq!(chk.files[0].path, "patched.txt");

    // Apply patch
    let apply_res = apply_patch(&repo, &patch_text, true, false).unwrap();
    assert!(apply_res.success);
    assert_eq!(
        std::fs::read_to_string(dir.path().join("patched.txt")).unwrap(),
        "patched content\n"
    );
}
