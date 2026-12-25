use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use crate::storage::accounts::AccountStore;
use crate::storage::action_log::{normalize_repo_path, ActionLogStore};
use crate::storage::trash::TrashStore;
use crate::watcher::RepoWatcherState;

pub struct AppState {
    pub trash_store: Arc<TrashStore>,
    pub action_store: Arc<ActionLogStore>,
    pub account_store: Arc<AccountStore>,
    pub watcher: Arc<RepoWatcherState>,
    pub repo_locks: Mutex<HashMap<String, Arc<Mutex<()>>>>,
}

impl AppState {
    /// Returns a per-repository mutex to serialize concurrent remote/fetch/sync operations.
    pub fn get_repo_lock(&self, repo_path: &str) -> Arc<Mutex<()>> {
        let key = normalize_repo_path(repo_path);
        let mut locks = self.repo_locks.lock().unwrap_or_else(|p| p.into_inner());
        locks
            .entry(key)
            .or_insert_with(|| Arc::new(Mutex::new(())))
            .clone()
    }
}
