<div align="center">

# 📂 Multi-Repo Workspace Discovery & Picker
### Tự Động Quét & Mở Nhiều Dự Án Từ Thư Mục Cha

> **Components:** `MultiRepoPickerModal.svelte`, `WorkspaceTabBar.svelte`, `ModalState`, `WorkspaceTabState`  
> **Backend:** `scan_sub_repositories` (`src-tauri/src/git/repo.rs` & `src-tauri/src/commands/repo.rs`)

**[ 🇬🇧 Read in English ](#-english)** &nbsp;•&nbsp; **[ 🇻🇳 Đọc Tiếng Việt ](#-tiếng-việt)**

</div>

---

<a name="-english"></a>
# 🇬🇧 English

## 1. Overview
Developers often organize multiple microservices or related repositories inside a single parent workspace folder (for example, `zapoviet/` containing `zapo-admin-portal`, `zapo-common`, `zapo-vlxd`, etc.). Previously, selecting the parent folder in the **Open Repository** dialog triggered a `git init` prompt because the parent folder itself has no `.git` directory.

With **Multi-Repo Workspace Discovery**, FlowGit automatically scans subdirectories (up to 2 levels deep by default) whenever a selected folder is not a Git repository:
- If Git repositories are discovered inside, FlowGit opens **`MultiRepoPickerModal.svelte`** instead of `InitRepoDialog`.
- If no Git repositories are found, FlowGit falls back to **`InitRepoDialog`** as before.

## 2. How It Works
1. **Rust Backend (`scan_sub_repositories`):**
   - Walks subdirectories up to `max_depth` (clamped to `1..=3`, default `2`), skipping hidden folders and heavy build/dependency directories (`node_modules`, `target`, `dist`, `build`, `.next`, `.nuxt`, `vendor`, `__pycache__`).
   - Stops descending into a directory once `.git` is found, avoiding nested fixture or submodule noise.
   - Uses `git2::Repository::open` to read each repository's current branch (or short detached commit ID) and quick dirty status (`is_dirty`).
2. **Frontend Picker & Lazy Tab Loading:**
   - Displays all discovered repositories with search/filter, Select All / Deselect All, current branch badge, and dirty indicator.
   - Includes a fallback link **"Initialize Git in parent folder instead"** in case the user intentionally wants to run `git init` on the parent directory.
   - Registers all selected repositories in `WorkspaceTabState` (`openTab(..., false)` for background tabs) and immediately loads only the first selected repository—keeping startup instant and memory usage low while the remaining tabs lazy-load on click.

---

<a name="-tiếng-việt"></a>
# 🇻🇳 Tiếng Việt

## 1. Tổng Quan
Lập trình viên thường gom nhiều dự án / microservice vào chung một thư mục cha (ví dụ `zapoviet/` chứa `zapo-admin-portal`, `zapo-common`, `zapo-vlxd`,...). Trước đây, khi chọn thư mục cha trong hộp thoại mở repo, FlowGit báo không tìm thấy `.git` và bật popup `git init`.

Với **Multi-Repo Workspace Discovery**, khi thư mục được chọn không phải là Git repository, FlowGit tự động quét các thư mục con (mặc định sâu 2 cấp):
- Nếu tìm thấy các Git repo con bên trong: mở **`MultiRepoPickerModal.svelte`** để chọn 1, nhiều, hoặc tất cả dự án.
- Nếu không tìm thấy repo con nào: giữ nguyên hành vi cũ, mở **`InitRepoDialog`**.

## 2. Cơ Chế Hoạt Động
1. **Backend Rust (`scan_sub_repositories`):**
   - Quét thư mục con tối đa `max_depth` cấp (giới hạn `1..=3`, mặc định `2`), bỏ qua thư mục ẩn và thư mục nặng (`node_modules`, `target`, `dist`, `build`, `.next`, `.nuxt`, `vendor`, `__pycache__`).
   - Dừng quét sâu hơn khi đã gặp `.git` tại thư mục đó.
   - Dùng `git2::Repository::open` để lấy nhanh nhánh hiện tại (`current_branch`) và trạng thái thay đổi (`is_dirty`).
2. **Frontend Picker & Tải Lười Theo Tab (Lazy Loading):**
   - Cho phép tìm nhanh theo tên/nhánh, chọn tất cả / bỏ chọn tất cả, hiển thị nhánh hiện tại và dấu chấm báo thay đổi chưa commit.
   - Vẫn có nút phụ **"Khởi tạo Git mới ở thư mục cha"** nếu người dùng thực sự muốn `git init` tại thư mục gốc.
   - Các dự án được chọn sẽ được thêm sẵn vào `WorkspaceTabState` (`activate = false` cho các tab nền) và chỉ load toàn bộ commit graph cho dự án đầu tiên; các tab còn lại sẽ tự load khi bạn bấm chuyển sang.
