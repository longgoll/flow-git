use serde::Serialize;

pub type AppResult<T> = Result<T, AppError>;

#[derive(Debug)]
pub enum AppError {
    Git(git2::Error),
    GitMessage(String),
    Io(std::io::Error),
    NotFound(String),
    InvalidRepo(String),
    Database(rusqlite::Error),
    Internal(String),
}

impl From<git2::Error> for AppError {
    fn from(err: git2::Error) -> Self {
        AppError::Git(err)
    }
}

impl From<std::io::Error> for AppError {
    fn from(err: std::io::Error) -> Self {
        AppError::Io(err)
    }
}

impl From<rusqlite::Error> for AppError {
    fn from(err: rusqlite::Error) -> Self {
        AppError::Database(err)
    }
}

fn format_git_error(err: &git2::Error) -> String {
    let raw_msg = err.message();
    match err.code() {
        git2::ErrorCode::Locked => {
            "Repository is locked by another Git process (.git/index.lock). Please wait or try again.".to_string()
        }
        git2::ErrorCode::Conflict => {
            format!("Unresolved file conflicts ({raw_msg})")
        }
        git2::ErrorCode::NotFound => {
            format!("Requested Git object, branch, or commit was not found ({raw_msg})")
        }
        git2::ErrorCode::Exists => {
            format!("Branch, tag, or reference already exists ({raw_msg})")
        }
        git2::ErrorCode::Auth => {
            format!("Git authentication failed. Please check your account, SSH key, or Personal Access Token ({raw_msg})")
        }
        git2::ErrorCode::Unmerged => {
            format!("Repository has unmerged changes ({raw_msg})")
        }
        git2::ErrorCode::BareRepo => {
            format!("Operation is not supported on a bare repository ({raw_msg})")
        }
        _ => {
            if raw_msg.contains("index.lock") {
                "Repository is locked (.git/index.lock). Please wait or remove the lock file if a previous process crashed.".to_string()
            } else {
                format!("Git error: {raw_msg}")
            }
        }
    }
}

impl std::fmt::Display for AppError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            AppError::Git(e) => write!(f, "{}", format_git_error(e)),
            AppError::GitMessage(msg) => write!(f, "Git: {msg}"),
            AppError::Io(e) => write!(f, "System I/O error: {e}"),
            AppError::NotFound(msg) => write!(f, "Not found: {msg}"),
            AppError::InvalidRepo(msg) => write!(f, "Invalid repository: {msg}"),
            AppError::Database(e) => write!(f, "Database error: {e}"),
            AppError::Internal(msg) => write!(f, "Internal error: {msg}"),
        }
    }
}

impl std::error::Error for AppError {}

impl Serialize for AppError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}

