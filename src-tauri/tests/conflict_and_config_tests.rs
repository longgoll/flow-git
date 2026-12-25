mod common;

use flowgit_lib::git::branches::{checkout_branch, create_branch};
use flowgit_lib::git::conflict::{
    abort_merge_or_rebase, get_conflict_details, get_conflicted_files, resolve_conflict_file,
};
use flowgit_lib::git::edge_cases::{
    check_file_locks, clear_index_lock, is_index_locked, scan_heavy_files, shelve_untracked_files,
};
use flowgit_lib::git::hooks::{list_git_hooks, save_git_hook, toggle_git_hook};
use flowgit_lib::git::identity::{get_current_repo_identity, set_repo_identity};
use flowgit_lib::git::ignore::{add_pattern_to_gitignore, generate_smart_gitignore};
use flowgit_lib::git::signing::{get_commit_signature, get_signing_config, set_signing_config};
use flowgit_lib::git::diff::stage_file;
use std::process::Command;

#[test]
fn test_3way_conflict_details_resolve_and_abort() {
    let (dir, repo) = common::setup_test_repo();
    let main_branch = repo.head().unwrap().shorthand().unwrap().to_string();

    // Base commit has file1.txt = "Line 1\nLine 2\nLine 3\n"
    create_branch(&repo, "incoming", "HEAD", false).unwrap();
    checkout_branch(&repo, "incoming").unwrap();
    common::commit_file(&repo, "file1.txt", "Line 1\nIncoming Line 2\nLine 3\n", "incoming edit");

    checkout_branch(&repo, &main_branch).unwrap();
    common::commit_file(&repo, "file1.txt", "Line 1\nOur Line 2\nLine 3\n", "our edit");

    // Trigger a real merge conflict using git merge
    let out = Command::new("git")
        .current_dir(dir.path())
        .args(["merge", "incoming"])
        .output()
        .unwrap();
    assert!(!out.status.success());

    let conflicted = get_conflicted_files(&repo).unwrap();
    assert_eq!(conflicted, vec!["file1.txt".to_string()]);

    let detail = get_conflict_details(&repo, "file1.txt").unwrap();
    assert!(detail.base_content.contains("Line 2"));
    assert!(detail.our_content.contains("Our Line 2"));
    assert!(detail.their_content.contains("Incoming Line 2"));
    assert!(!detail.is_resolved);

    // Resolve and verify conflict clears
    resolve_conflict_file(&repo, "file1.txt", "Line 1\nMerged Line 2\nLine 3\n").unwrap();
    assert!(get_conflicted_files(&repo).unwrap().is_empty());

    // Abort cleans up MERGE_HEAD
    abort_merge_or_rebase(&repo).unwrap();
    assert!(!repo.path().join("MERGE_HEAD").exists());
}

#[test]
fn test_edge_cases_locks_heavy_files_and_shelve() {
    let (dir, repo, trash_store) = common::setup_test_repo_with_trash();

    // Index lock detection & clearing
    assert!(!is_index_locked(&repo));
    std::fs::write(repo.path().join("index.lock"), b"lock").unwrap();
    assert!(is_index_locked(&repo));
    assert!(clear_index_lock(&repo).unwrap());
    assert!(!is_index_locked(&repo));
    assert!(!clear_index_lock(&repo).unwrap());

    // File lock check on existing file
    let locks = check_file_locks(&repo, &["file1.txt".to_string(), "missing.txt".to_string()]);
    assert_eq!(locks.len(), 1);
    assert!(!locks[0].is_locked);

    // Heavy file scan (threshold = 1 MB)
    let big_data = vec![b'A'; 1024 * 1024 + 10];
    std::fs::write(dir.path().join("big.bin"), big_data).unwrap();
    stage_file(&repo, "big.bin").unwrap();
    let heavy = scan_heavy_files(&repo, 1).unwrap();
    assert_eq!(heavy.len(), 1);
    assert_eq!(heavy[0].path, "big.bin");

    // Shelve untracked files into 48h Trash
    std::fs::write(dir.path().join("temp_untracked.txt"), b"keep me safe").unwrap();
    let shelved = shelve_untracked_files(&repo, &trash_store, &["temp_untracked.txt".to_string()]).unwrap();
    assert_eq!(shelved, 1);
    assert!(!dir.path().join("temp_untracked.txt").exists());
    let trash_items = trash_store.list_snapshots(&repo.path().to_string_lossy()).unwrap();
    assert_eq!(trash_items.len(), 1);
}

#[test]
fn test_gitignore_and_hooks_management() {
    let (dir, repo) = common::setup_test_repo();
    let repo_path = dir.path().to_string_lossy().to_string();

    // Add pattern and check deduplication
    add_pattern_to_gitignore(&repo_path, "dist/").unwrap();
    add_pattern_to_gitignore(&repo_path, "dist").unwrap();
    let content = std::fs::read_to_string(dir.path().join(".gitignore")).unwrap();
    assert_eq!(content.matches("dist").count(), 1);

    // Smart gitignore detection for Rust + Node
    std::fs::write(dir.path().join("package.json"), "{}").unwrap();
    std::fs::write(dir.path().join("Cargo.toml"), "[package]").unwrap();
    let added = generate_smart_gitignore(&repo_path).unwrap();
    assert!(added.contains(&"node_modules/".to_string()));
    assert!(added.contains(&"target/".to_string()));

    // Hooks lifecycle
    let hooks = list_git_hooks(&repo).unwrap();
    assert!(hooks.iter().any(|h| h.name == "pre-commit" && !h.exists));

    save_git_hook(&repo, "pre-commit", "#!/bin/sh\nexit 0\n", true).unwrap();
    let hooks_after = list_git_hooks(&repo).unwrap();
    let pre = hooks_after.iter().find(|h| h.name == "pre-commit").unwrap();
    assert!(pre.exists && pre.enabled);

    toggle_git_hook(&repo, "pre-commit", false).unwrap();
    let hooks_disabled = list_git_hooks(&repo).unwrap();
    let pre_disabled = hooks_disabled.iter().find(|h| h.name == "pre-commit").unwrap();
    assert!(pre_disabled.exists && !pre_disabled.enabled);
}

#[test]
fn test_identity_and_signing_config() {
    let (_dir, repo) = common::setup_test_repo();
    let head_oid = repo.head().unwrap().target().unwrap().to_string();

    // Validation errors
    assert!(set_repo_identity(&repo, "   ", "a@b.com", false).is_err());
    assert!(set_repo_identity(&repo, "Alice", "  ", false).is_err());

    // Local identity
    set_repo_identity(&repo, "Alice Dev", "alice@flowgit.local", false).unwrap();
    let id = get_current_repo_identity(&repo).unwrap();
    assert_eq!(id.name.as_deref(), Some("Alice Dev"));
    assert_eq!(id.email.as_deref(), Some("alice@flowgit.local"));
    assert!(id.is_local);

    // Signing config (local)
    set_signing_config(&repo, true, "ssh", Some("~/.ssh/id_ed25519.pub"), false).unwrap();
    let cfg = get_signing_config(&repo).unwrap();
    assert!(cfg.gpg_sign);
    assert_eq!(cfg.gpg_format, "ssh");
    assert_eq!(cfg.signing_key.as_deref(), Some("~/.ssh/id_ed25519.pub"));

    // Unsigned commit signature check
    let sig_info = get_commit_signature(&repo, &head_oid).unwrap();
    assert!(!sig_info.is_signed);
}
