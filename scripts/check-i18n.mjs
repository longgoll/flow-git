import fs from 'node:fs';
import path from 'node:path';

const VI_REGEX = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ]/;

const TARGETS = [
  {
    root: 'src',
    exts: new Set(['.svelte', '.ts']),
    excludeDirs: new Set(['i18n', 'node_modules']),
    excludeFiles: new Set(['ToolbarMoreMenu.svelte']), // intentional native language name "Tiếng Việt"
  },
  {
    root: 'src-tauri/src',
    exts: new Set(['.rs']),
    excludeDirs: new Set(['target']),
    excludeFiles: new Set(),
  },
];

// Allowlist for intentional native labels (e.g. language switcher "Tiếng Việt")
const ALLOW_PATTERNS = [/<span>Tiếng Việt<\/span>/];

function walk(dir, target, violations) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!target.excludeDirs.has(entry.name)) {
        walk(path.join(dir, entry.name), target, violations);
      }
      continue;
    }
    const ext = path.extname(entry.name);
    if (!target.exts.has(ext)) continue;

    const filePath = path.join(dir, entry.name);
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (
        trimmed.startsWith('//') ||
        trimmed.startsWith('/*') ||
        trimmed.startsWith('*') ||
        trimmed.startsWith('<!--') ||
        trimmed.startsWith('///')
      ) {
        continue;
      }
      if (ALLOW_PATTERNS.some((re) => re.test(trimmed))) continue;
      if (VI_REGEX.test(trimmed)) {
        violations.push(`${filePath}:${i + 1}: ${trimmed.slice(0, 120)}`);
      }
    }
  }
}

const violations = [];
for (const target of TARGETS) {
  walk(target.root, target, violations);
}

if (violations.length > 0) {
  console.error(`\n❌ Found ${violations.length} hardcoded Vietnamese string(s) outside src/lib/i18n/:\n`);
  for (const v of violations) {
    console.error(`  ${v}`);
  }
  console.error('\nPlease move UI text to src/lib/i18n/locales/{vi,en}/ and use English in Rust backend.\n');
  process.exit(1);
}

console.log('✅ i18n check passed: 0 hardcoded Vietnamese strings found.');
