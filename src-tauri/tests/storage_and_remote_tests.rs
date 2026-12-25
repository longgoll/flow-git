mod common;

use flowgit_lib::git::identity::GitIdentity;
use flowgit_lib::git::remote_ops::{
    add_remote, fetch_specific_remote, get_commits_between, get_remotes, remove_remote,
    set_remote_url, silent_background_fetch,
};
use flowgit_lib::git::sync::smart_sync_upstream;
use flowgit_lib::storage::accounts::{AccountProfile, AccountStore, RepoBinding};

#[test]
fn test_account_store_accounts_identities_and_bindings() {
    let dir = tempfile::tempdir().unwrap();
    let db_path = dir.path().join("accounts.db");
    let store = AccountStore::new(&db_path).unwrap();

    // Save two accounts for github; second should deactivate first
    let acc1 = AccountProfile {
        id: "gh-1".into(),
        username: "alice".into(),
        name: Some("Alice".into()),
        avatar_url: None,
        provider: "github".into(),
        token: "tok1".into(),
        auth_method: "pat".into(),
        is_active: true,
        created_at: 1000,
    };
    let acc2 = AccountProfile {
        id: "gh-2".into(),
        username: "bob".into(),
        name: Some("Bob".into()),
        avatar_url: None,
        provider: "github".into(),
        token: "tok2".into(),
        auth_method: "oauth".into(),
        is_active: true,
        created_at: 2000,
    };
    store.save_account(&acc1).unwrap();
    store.save_account(&acc2).unwrap();

    let active = store.get_active_account(Some("github")).unwrap().unwrap();
    assert_eq!(active.id, "gh-2");
    assert_eq!(store.list_accounts().unwrap().len(), 2);
    assert_eq!(store.get_account_by_id("gh-1").unwrap().unwrap().username, "alice");

    store.delete_account("gh-1").unwrap();
    assert_eq!(store.list_accounts().unwrap().len(), 1);

    // Identities
    store
        .save_identity(GitIdentity {
            id: "id-1".into(),
            label: "Work".into(),
            name: "Bob Work".into(),
            email: "bob@work.dev".into(),
            signing_key: None,
        })
        .unwrap();
    assert_eq!(store.list_identities().unwrap().len(), 1);
    store.delete_identity("id-1").unwrap();
    assert!(store.list_identities().unwrap().is_empty());

    // Repo bindings
    let binding = RepoBinding {
        repo_path: "/tmp/my-repo".into(),
        project_type: "work".into(),
        account_id: Some("gh-2".into()),
        identity_id: Some("id-1".into()),
        updated_at: 3000,
    };
    store.save_repo_binding(&binding).unwrap();
    let loaded = store.get_repo_binding("/tmp/my-repo").unwrap().unwrap();
    assert_eq!(loaded.project_type, "work");
    assert_eq!(store.list_repo_bindings().unwrap().len(), 1);
    store.delete_repo_binding("/tmp/my-repo").unwrap();
    assert!(store.get_repo_binding("/tmp/my-repo").unwrap().is_none());
}

#[test]
fn test_remote_crud_fetch_and_sync_with_bare_remote() {
    let (_local_dir, local_repo) = common::setup_test_repo();
    let bare_dir = tempfile::tempdir().unwrap();
    let _bare_repo = git2::Repository::init_bare(bare_dir.path()).unwrap();
    let remote_url = bare_dir.path().to_string_lossy().to_string();

    // Validation
    assert!(add_remote(&local_repo, "", &remote_url).is_err());
    assert!(add_remote(&local_repo, "origin", "").is_err());

    // Add remote & list
    let r = add_remote(&local_repo, "origin", &remote_url).unwrap();
    assert_eq!(r.name, "origin");
    assert_eq!(get_remotes(&local_repo).unwrap().len(), 1);

    // Update URL
    set_remote_url(&local_repo, "origin", &remote_url).unwrap();

    // Push local branch to bare remote via git2
    let head_branch = local_repo.head().unwrap().shorthand().unwrap().to_string();
    let mut remote = local_repo.find_remote("origin").unwrap();
    let refspec = format!("refs/heads/{0}:refs/heads/{0}", head_branch);
    remote.push(&[&refspec], None).unwrap();

    // Clone a second repo, make a commit, push to bare remote
    let other_dir = tempfile::tempdir().unwrap();
    let other_repo = git2::Repository::clone(&remote_url, other_dir.path()).unwrap();
    let base_oid = local_repo.head().unwrap().target().unwrap();
    let new_oid = common::commit_file(&other_repo, "remote_file.txt", "from remote\n", "remote commit");
    let mut other_remote = other_repo.find_remote("origin").unwrap();
    other_remote.push(&[&refspec], None).unwrap();

    // Fetch & smart_sync on local_repo
    let fetch_status = fetch_specific_remote(&local_repo, "origin", None).unwrap();
    assert!(!fetch_status.is_empty());

    let commits_between = get_commits_between(&local_repo, base_oid, new_oid, 10).unwrap();
    assert_eq!(commits_between.len(), 1);
    assert_eq!(commits_between[0].message, "remote commit");

    let bg_res = silent_background_fetch(&local_repo, None, None).unwrap();
    assert!(bg_res.success);

    let sync_res = smart_sync_upstream(&local_repo, Some("origin"), None, None).unwrap();
    assert!(!sync_res.status.is_empty());

    // Remove remote
    remove_remote(&local_repo, "origin").unwrap();
    assert!(get_remotes(&local_repo).unwrap().is_empty());
}
