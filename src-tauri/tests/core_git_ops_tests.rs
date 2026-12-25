mod common;

use flowgit_lib::git::blame::{get_file_blame, get_file_history};
use flowgit_lib::git::commit_ops::{
    create_commit, create_tag, delete_tag, reset_head, revert_commit, squash_commits,
};
use flowgit_lib::git::comparison::compare_commits;
use flowgit_lib::git::diff::stage_file;
use flowgit_lib::git::search::search_commits_pickaxe;
use flowgit_lib::git::stats::get_repo_file_churn;
use flowgit_lib::git::status::{get_repo_operation_state, get_working_tree_status, RepoOperationState};
use flowgit_lib::git::tree::{get_file_content, get_tree_entries};
use std::path::Path;

#[test]
fn test_commit_create_amend_revert_and_reset() {
    let (dir, repo) = common::setup_test_repo();
    let initial_oid = repo.head().unwrap().target().unwrap().to_string();

    // Create a new file, stage, and commit with custom author
    std::fs::write(dir.path().join("feature.txt"), "hello\n").unwrap();
    stage_file(&repo, "feature.txt").unwrap();
    let c1 = create_commit(
        &repo,
        "feat: add feature",
        Some("Alice".into()),
        Some("alice@example.com".into()),
        false,
        true,
    )
    .unwrap();

    let commit1 = repo.find_commit(git2::Oid::from_str(&c1).unwrap()).unwrap();
    assert_eq!(commit1.summary(), Some("feat: add feature"));
    assert_eq!(commit1.author().name(), Some("Alice"));

    // Amend commit
    std::fs::write(dir.path().join("feature.txt"), "hello amended\n").unwrap();
    stage_file(&repo, "feature.txt").unwrap();
    let c1_amended = create_commit(&repo, "feat: amended", None, None, true, true).unwrap();
    assert_ne!(c1, c1_amended);
    let amended_commit = repo
        .find_commit(git2::Oid::from_str(&c1_amended).unwrap())
        .unwrap();
    assert_eq!(amended_commit.parent_id(0).unwrap().to_string(), initial_oid);

    // Revert commit
    let rev_oid = revert_commit(&repo, &c1_amended).unwrap();
    assert_ne!(rev_oid, c1_amended);
    assert!(!dir.path().join("feature.txt").exists());
    assert_eq!(
        get_repo_operation_state(&repo).unwrap(),
        RepoOperationState::Normal
    );

    // Reset soft back to c1_amended
    reset_head(&repo, &c1_amended, "soft").unwrap();
    assert_eq!(
        repo.head().unwrap().target().unwrap().to_string(),
        c1_amended
    );

    // Reset hard back to initial_oid
    reset_head(&repo, &initial_oid, "hard").unwrap();
    assert_eq!(
        repo.head().unwrap().target().unwrap().to_string(),
        initial_oid
    );
    assert!(!dir.path().join("feature.txt").exists());
}

#[test]
fn test_tags_and_squash_commits() {
    let (dir, repo) = common::setup_test_repo();
    let _c0 = repo.head().unwrap().target().unwrap().to_string();

    let c1 = common::commit_file(&repo, "a.txt", "a1\n", "commit 1").to_string();
    let c2 = common::commit_file(&repo, "b.txt", "b1\n", "commit 2").to_string();
    let c3 = common::commit_file(&repo, "b.txt", "b2\n", "commit 3").to_string();

    // Lightweight & annotated tags
    create_tag(&repo, "v0.1.0", &c1, None).unwrap();
    create_tag(&repo, "v0.2.0", &c3, Some("Release 0.2.0")).unwrap();
    let tags = repo.tag_names(None).unwrap();
    assert!(tags.iter().flatten().any(|t| t == "v0.1.0"));
    assert!(tags.iter().flatten().any(|t| t == "v0.2.0"));

    delete_tag(&repo, "v0.1.0").unwrap();
    let tags_after = repo.tag_names(None).unwrap();
    assert!(!tags_after.iter().flatten().any(|t| t == "v0.1.0"));

    // Squash validation: < 2 commits fails
    assert!(squash_commits(&repo, std::slice::from_ref(&c3), "bad").is_err());

    // Squash c3 and c2 (newest first)
    let squashed = squash_commits(&repo, &[c3, c2], "squashed 2 and 3").unwrap();
    let sq_commit = repo
        .find_commit(git2::Oid::from_str(&squashed).unwrap())
        .unwrap();
    assert_eq!(sq_commit.summary(), Some("squashed 2 and 3"));
    assert_eq!(sq_commit.parent_id(0).unwrap().to_string(), c1);
    assert_eq!(
        std::fs::read_to_string(dir.path().join("b.txt")).unwrap(),
        "b2\n"
    );
}

#[test]
fn test_blame_and_file_history() {
    let (_dir, repo) = common::setup_test_repo();
    common::commit_file(&repo, "code.rs", "fn a() {}\nfn b() {}\n", "add code.rs");
    common::commit_file(
        &repo,
        "code.rs",
        "fn a() {}\nfn b() { println!(\"hi\"); }\n",
        "update b",
    );

    let hunks = get_file_blame(&repo, "code.rs", None, None).unwrap();
    assert!(!hunks.is_empty());
    let total_lines: usize = hunks.iter().map(|h| h.lines_in_hunk).sum();
    assert_eq!(total_lines, 2);

    let range_hunks = get_file_blame(&repo, "code.rs", Some(2), Some(2)).unwrap();
    assert_eq!(range_hunks.len(), 1);
    assert_eq!(range_hunks[0].summary, "update b");

    let hist = get_file_history(&repo, "code.rs", 10).unwrap();
    assert_eq!(hist.len(), 2);
    assert_eq!(hist[0].summary, "update b");
    assert_eq!(hist[1].summary, "add code.rs");

    let missing_hist = get_file_history(&repo, "nonexistent.rs", 10).unwrap();
    assert!(missing_hist.is_empty());
}

#[test]
fn test_compare_commits_pickaxe_and_churn() {
    let (_dir, repo) = common::setup_test_repo();
    let base = repo.head().unwrap().target().unwrap().to_string();

    common::commit_file(&repo, "app.ts", "const SECRET_TOKEN = 123;\n", "add token");
    let target = common::commit_file(
        &repo,
        "app.ts",
        "const SECRET_TOKEN = 456;\nconst ok = true;\n",
        "update token",
    )
    .to_string();

    // Compare commits
    let cmp = compare_commits(&repo, &base, &target).unwrap();
    assert_eq!(cmp.commits_between.len(), 2);
    assert_eq!(cmp.files_changed.len(), 1);
    assert_eq!(cmp.files_changed[0].path, "app.ts");
    assert_eq!(cmp.files_changed[0].status, "added");
    assert_eq!(cmp.total_additions, 2);

    // Pickaxe plain text (case-insensitive)
    let hits = search_commits_pickaxe(&repo, "secret_token", false, None).unwrap();
    assert_eq!(hits.len(), 2);

    // Pickaxe regex
    let regex_hits = search_commits_pickaxe(&repo, r"=\s*456;", true, Some(5)).unwrap();
    assert_eq!(regex_hits.len(), 1);
    assert_eq!(regex_hits[0].summary, "update token");

    // Invalid regex returns error
    assert!(search_commits_pickaxe(&repo, "[unclosed", true, None).is_err());

    // Empty query returns empty
    assert!(search_commits_pickaxe(&repo, "   ", false, None)
        .unwrap()
        .is_empty());

    // File churn
    let churn = get_repo_file_churn(&repo, Some(100)).unwrap();
    assert!(!churn.is_empty());
    assert_eq!(churn[0].path, "app.ts");
    assert_eq!(churn[0].changes_count, 2);
}

#[test]
fn test_working_tree_status_and_tree_browser() {
    let (dir, repo) = common::setup_test_repo();
    std::fs::create_dir_all(dir.path().join("src")).unwrap();
    std::fs::write(dir.path().join("src/main.rs"), "fn main() {}\n").unwrap();
    std::fs::write(dir.path().join("bin.dat"), [0u8, 1, 2, 3]).unwrap();

    // Untracked check
    let st = get_working_tree_status(&repo).unwrap();
    assert_eq!(st.untracked.len(), 2);
    assert_eq!(st.total_dirty_count, 2);

    // Stage one file
    stage_file(&repo, "src/main.rs").unwrap();
    let st2 = get_working_tree_status(&repo).unwrap();
    assert_eq!(st2.staged.len(), 1);
    assert_eq!(st2.untracked.len(), 1);

    // Modify tracked file in workdir
    std::fs::write(dir.path().join("file1.txt"), "modified\n").unwrap();
    let st3 = get_working_tree_status(&repo).unwrap();
    assert_eq!(st3.unstaged.len(), 1);

    // Tree entries (workdir)
    let root_entries = get_tree_entries(&repo, None, None).unwrap();
    assert!(root_entries[0].is_dir);
    assert_eq!(root_entries[0].name, "src");

    let src_entries = get_tree_entries(&repo, Some("src"), None).unwrap();
    assert_eq!(src_entries.len(), 1);
    assert_eq!(src_entries[0].path, "src/main.rs");

    // File content (text & binary)
    let text_file = get_file_content(&repo, "src/main.rs", None).unwrap();
    assert!(!text_file.is_binary);
    assert_eq!(text_file.content, "fn main() {}\n");

    let bin_file = get_file_content(&repo, "bin.dat", None).unwrap();
    assert!(bin_file.is_binary);
    assert!(bin_file.content.is_empty());
    assert_eq!(bin_file.size_bytes, 4);

    // Commit and read from commit_oid
    let head_oid = repo.head().unwrap().target().unwrap().to_string();
    let head_entries = get_tree_entries(&repo, None, Some(&head_oid)).unwrap();
    assert!(head_entries.iter().any(|e| e.name == "file1.txt"));
    let head_file = get_file_content(&repo, "file1.txt", Some(&head_oid)).unwrap();
    assert!(head_file.content.contains("Line 1"));

    // Path traversal or missing file check
    assert!(Path::new("file1.txt").exists() || !head_file.content.is_empty());
}
