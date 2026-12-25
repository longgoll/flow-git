use git2::Repository;
use regex::Regex;
use serde::{Deserialize, Serialize};
use crate::error::AppResult;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecretFinding {
    pub file_path: String,
    pub rule_id: String,
    pub rule_name: String,
    pub description: String,
    pub line_number: Option<usize>,
    pub snippet_masked: Option<String>,
    pub severity: String, // "critical" | "warning"
}

fn mask_secret(val: &str) -> String {

    let len = val.len();
    if len <= 8 {
        format!("{}****", &val[..2.min(len)])
    } else {
        let prefix = &val[..4.min(len)];
        let suffix = &val[len.saturating_sub(4)..];
        format!("{prefix}****...****{suffix}")
    }
}

pub fn scan_staged_secrets(repo: &Repository) -> AppResult<Vec<SecretFinding>> {
    let mut findings = Vec::new();
    let index = repo.index()?;

    // 1. Scan staged filenames for sensitive patterns
    for entry in index.iter() {
        let path_bytes = &entry.path;
        let path_str = String::from_utf8_lossy(path_bytes);
        let path_lower = path_str.to_lowercase();

        if path_lower.ends_with(".env") || path_lower.contains(".env.") || path_lower.starts_with(".env.") {
            findings.push(SecretFinding {
                file_path: path_str.to_string(),
                rule_id: "env_file".to_string(),
                rule_name: "Environment File".to_string(),
                description: "Environment configuration file containing secrets or credentials".to_string(),
                line_number: None,
                snippet_masked: None,
                severity: "critical".to_string(),
            });
        } else if path_lower.contains("id_rsa") || path_lower.contains("id_ed25519") || path_lower.contains("id_ecdsa") || path_lower.contains("id_dsa") {
            findings.push(SecretFinding {
                file_path: path_str.to_string(),
                rule_id: "ssh_key".to_string(),
                rule_name: "SSH Private Key".to_string(),
                description: "SSH Private Key file should never be committed to Git".to_string(),
                line_number: None,
                snippet_masked: None,
                severity: "critical".to_string(),
            });
        } else if path_lower.ends_with(".pem") || path_lower.ends_with(".key") || path_lower.ends_with(".pfx") || path_lower.ends_with(".p12") || path_lower.ends_with(".keystore") {
            findings.push(SecretFinding {
                file_path: path_str.to_string(),
                rule_id: "cert_key".to_string(),
                rule_name: "Private Key / Certificate".to_string(),
                description: "Cryptographic private key or identity certificate file".to_string(),
                line_number: None,
                snippet_masked: None,
                severity: "critical".to_string(),
            });
        } else if path_lower.ends_with("credentials.json") || path_lower.ends_with("client_secret.json") || path_lower.ends_with("service_account.json") {
            findings.push(SecretFinding {
                file_path: path_str.to_string(),
                rule_id: "oauth_credentials".to_string(),
                rule_name: "OAuth / Cloud Credentials".to_string(),
                description: "Cloud service account or OAuth client credentials file".to_string(),
                line_number: None,
                snippet_masked: None,
                severity: "critical".to_string(),
            });
        }
    }

    // 2. Scan staged content diff for API keys & tokens
    let head_tree = match repo.head().and_then(|h| h.peel_to_tree()) {
        Ok(tree) => Some(tree),
        Err(_) => None,
    };

    let mut diff_opts = git2::DiffOptions::new();
    diff_opts.context_lines(0);
    let diff = repo.diff_tree_to_index(head_tree.as_ref(), Some(&index), Some(&mut diff_opts))?;

    // Precompile Regex rules
    let rules: Vec<(&str, &str, &str, Regex)> = vec![
        (
            "aws_access_key",
            "AWS Access Key",
            "AWS Access Key ID found in staged content",
            Regex::new(r"\b(AKIA[0-9A-Z]{16})\b").unwrap(),
        ),
        (
            "aws_secret_key",
            "AWS Secret Access Key",
            "AWS Secret Access Key found in staged content",
            Regex::new(r#"(?i)\b(?:aws_secret_access_key|aws_secret_key)\s*[:=]\s*['"]?([A-Za-z0-9/+=]{40})['"]?"#).unwrap(),
        ),
        (
            "openai_key",
            "OpenAI API Key",
            "OpenAI API Secret Key found in staged content",
            Regex::new(r"\b(sk-[a-zA-Z0-9]{20}T3BlbkFJ[a-zA-Z0-9]{20,}|sk-proj-[a-zA-Z0-9_-]{30,})\b").unwrap(),
        ),
        (
            "github_token",
            "GitHub Token",
            "GitHub Personal Access Token found in staged content",
            Regex::new(r"\b(ghp_[a-zA-Z0-9]{36}|github_pat_[a-zA-Z0-9_]{50,})\b").unwrap(),
        ),
        (
            "slack_token",
            "Slack Token",
            "Slack API token found in staged content",
            Regex::new(r"\b(xox[baprs]-[0-9a-zA-Z]{10,48})\b").unwrap(),
        ),
        (
            "stripe_key",
            "Stripe Secret Key",
            "Stripe live secret key found in staged content",
            Regex::new(r"\b(sk_live_[0-9a-zA-Z]{24,})\b").unwrap(),
        ),
        (
            "google_key",
            "Google API Key",
            "Google API key found in staged content",
            Regex::new(r"\b(AIza[0-9A-Za-z\-_]{35})\b").unwrap(),
        ),
        (
            "private_key_block",
            "Private Key Header",
            "PEM formatted private key block detected",
            Regex::new(r"-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----").unwrap(),
        ),
    ];

    let mut content_findings = Vec::new();

    let _ = diff.print(git2::DiffFormat::Patch, |delta, _hunk, line| {
        if line.origin() == '+' {
            if let Ok(line_str) = std::str::from_utf8(line.content()) {
                let file_path = delta
                    .new_file()
                    .path()
                    .map(|p| p.to_string_lossy().to_string())
                    .unwrap_or_default();
                let line_num = line.new_lineno().map(|n| n as usize);

                for (rule_id, rule_name, desc, re) in &rules {
                    if let Some(mat) = re.find(line_str) {
                        let masked = mask_secret(mat.as_str());
                        content_findings.push(SecretFinding {
                            file_path: file_path.clone(),
                            rule_id: rule_id.to_string(),
                            rule_name: rule_name.to_string(),
                            description: desc.to_string(),
                            line_number: line_num,
                            snippet_masked: Some(masked),
                            severity: "critical".to_string(),
                        });
                        break;
                    }
                }
            }
        }
        true
    });

    findings.extend(content_findings);
    Ok(findings)
}

