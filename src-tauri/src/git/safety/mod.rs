pub mod reflog;
pub mod secrets;
pub mod trash_ops;

pub use reflog::{get_reflog_entries, recover_reflog_target, restore_lost_commit, ReflogEntry};
pub use secrets::{scan_staged_secrets, SecretFinding};
pub use trash_ops::{
    clear_trash_snapshots, delete_trash_snapshot, discard_all_changes, discard_file_changes,
    list_trash_snapshots, restore_trash_batch, restore_trash_snapshot,
};

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;
    use tempfile::tempdir;
    use git2::{Repository, Signature};
    use crate::storage::trash::TrashStore;

    #[test]
    fn test_safe_discard_and_restore() {
        let dir = tempdir().unwrap();
        let repo = Repository::init(dir.path()).unwrap();
        let db_file = dir.path().join("trash_test.db");
        let store = TrashStore::new(&db_file).unwrap();

        // 1. Initial commit
        let file_path = dir.path().join("hello.txt");
        std::fs::write(&file_path, "Initial line\n").unwrap();

        let sig = Signature::now("Tester", "test@flowgit.local").unwrap();
        let mut index = repo.index().unwrap();
        index.add_path(Path::new("hello.txt")).unwrap();
        let tree_id = index.write_tree().unwrap();
        let tree = repo.find_tree(tree_id).unwrap();
        repo.commit(Some("HEAD"), &sig, &sig, "Initial commit", &tree, &[]).unwrap();

        // 2. Modify file in workdir
        std::fs::write(&file_path, "Modified line\nExtra line\n").unwrap();

        // 3. Discard file changes
        let snap_id = discard_file_changes(&repo, &store, "hello.txt").unwrap();
        assert!(snap_id > 0);

        // File on disk should be back to initial content
        let content_after = std::fs::read_to_string(&file_path).unwrap().replace("\r\n", "\n");
        assert_eq!(content_after, "Initial line\n");

        // 4. Check TrashStore
        let repo_path = repo.workdir().unwrap().to_string_lossy().to_string();
        let trash_items = list_trash_snapshots(&store, &repo_path).unwrap();
        assert_eq!(trash_items.len(), 1);
        assert_eq!(trash_items[0].file_path, "hello.txt");

        // 5. Restore from trash
        restore_trash_snapshot(&repo, &store, trash_items[0].id).unwrap();
        let content_restored = std::fs::read_to_string(&file_path).unwrap().replace("\r\n", "\n");
        assert_eq!(content_restored, "Modified line\nExtra line\n");

        // 6. Trash store should now be empty for this snapshot
        let trash_items_after = list_trash_snapshots(&store, &repo_path).unwrap();
        assert_eq!(trash_items_after.len(), 0);
    }

    #[test]
    fn test_scan_staged_secrets_detects_keys_and_env() {
        let dir = tempdir().unwrap();
        let repo = Repository::init(dir.path()).unwrap();

        // 1. Initial commit
        let readme = dir.path().join("README.md");
        std::fs::write(&readme, "# Hello\n").unwrap();
        let sig = Signature::now("Tester", "test@flowgit.local").unwrap();
        let mut index = repo.index().unwrap();
        index.add_path(Path::new("README.md")).unwrap();
        let tree_id = index.write_tree().unwrap();
        let tree = repo.find_tree(tree_id).unwrap();
        repo.commit(Some("HEAD"), &sig, &sig, "Initial commit", &tree, &[]).unwrap();

        // 2. Stage a .env file
        let env_file = dir.path().join(".env.production");
        std::fs::write(&env_file, "SECRET_KEY=12345\n").unwrap();
        index.add_path(Path::new(".env.production")).unwrap();

        // 3. Stage a code file with an OpenAI key and AWS key
        let code_file = dir.path().join("config.ts");
        std::fs::write(
            &code_file,
            "export const apiKey = 'sk-proj-1234567890abcdef1234567890abcdef1234';\nexport const aws = 'AKIAIOSFODNN7EXAMPLE';\n",
        )
        .unwrap();
        index.add_path(Path::new("config.ts")).unwrap();
        index.write().unwrap();

        // 4. Scan staged secrets
        let findings = scan_staged_secrets(&repo).unwrap();
        assert!(findings.len() >= 3);

        let has_env = findings.iter().any(|f| f.rule_id == "env_file");
        let has_openai = findings.iter().any(|f| f.rule_id == "openai_key");
        let has_aws = findings.iter().any(|f| f.rule_id == "aws_access_key");

        assert!(has_env, "Should detect .env file");
        assert!(has_openai, "Should detect OpenAI key");
        assert!(has_aws, "Should detect AWS key");

        // Verify snippet is masked
        let openai_finding = findings.iter().find(|f| f.rule_id == "openai_key").unwrap();
        assert!(openai_finding.snippet_masked.as_ref().unwrap().contains("****...****"));
    }

    #[test]
    fn test_reflog_detects_orphaned_commit() {
        let dir = tempdir().unwrap();
        let repo = Repository::init(dir.path()).unwrap();
        let sig = Signature::now("Tester", "test@flowgit.local").unwrap();

        // Commit 1
        let f1 = dir.path().join("f1.txt");
        std::fs::write(&f1, "1").unwrap();
        let mut index = repo.index().unwrap();
        index.add_path(Path::new("f1.txt")).unwrap();
        let t1 = repo.find_tree(index.write_tree().unwrap()).unwrap();
        let c1 = repo.commit(Some("HEAD"), &sig, &sig, "Commit 1", &t1, &[]).unwrap();

        // Create main branch
        let c1_obj = repo.find_commit(c1).unwrap();
        repo.branch("main", &c1_obj, true).unwrap();
        repo.set_head("refs/heads/main").unwrap();

        // Commit 2
        let f2 = dir.path().join("f2.txt");
        std::fs::write(&f2, "2").unwrap();
        index.add_path(Path::new("f2.txt")).unwrap();
        let t2 = repo.find_tree(index.write_tree().unwrap()).unwrap();
        let c2 = repo.commit(Some("HEAD"), &sig, &sig, "Commit 2", &t2, &[&c1_obj]).unwrap();

        // Reset main back to Commit 1
        let mut target_branch = repo.find_reference("refs/heads/main").unwrap();
        target_branch.set_target(c1, "reset: back to c1").unwrap();

        // Get reflog
        let entries = get_reflog_entries(&repo, Some(50)).unwrap();
        assert!(!entries.is_empty());

        // Commit 2 should now be marked as orphaned!
        let c2_entry = entries.iter().find(|e| e.commit_id == c2.to_string());
        assert!(c2_entry.is_some(), "Commit 2 should be in reflog");
        assert!(c2_entry.unwrap().is_orphaned, "Commit 2 should be orphaned after reset");

        // Restore Commit 2 into a new branch
        let rescue_ref = restore_lost_commit(&repo, &c2.to_string(), "rescue-branch").unwrap();
        assert_eq!(rescue_ref, "refs/heads/rescue-branch");

        // After restoring, Commit 2 should no longer be orphaned
        let entries_after = get_reflog_entries(&repo, Some(50)).unwrap();
        let c2_after = entries_after.iter().find(|e| e.commit_id == c2.to_string()).unwrap();
        assert!(!c2_after.is_orphaned, "Commit 2 should not be orphaned after rescue branch is created");
    }
}
