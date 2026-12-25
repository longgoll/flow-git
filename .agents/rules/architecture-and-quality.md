# QUY CHUẨN KIẾN TRÚC, TÁCH FILE & CHẤT LƯỢNG CODE (MODULARITY & QUALITY GATES)
> **Phạm vi:** Toàn bộ Frontend (`src/`) và Backend Rust (`src-tauri/src/`).

Tài liệu này quy định các nguyên tắc bắt buộc để giữ codebase FlowGit gọn gàng, dễ bảo trì, không bị phình to file ("God file") và không phát sinh lỗi ngôn ngữ / build khi nhiều AI Agent cùng phát triển.

---

## 1. QUY TẮC TÁCH FILE & KIẾN TRÚC MODULAR (NO GOD FILES)

1. **Nguyên tắc Đơn trách nhiệm (Single Responsibility):**
   - Mỗi file chỉ đảm nhiệm một chức năng/domain rõ ràng. Không gom nhiều tính năng không liên quan vào một file lớn.
2. **Ngưỡng kích thước file & Thời điểm bắt buộc tách file:**
   - **Svelte Component (`.svelte`):** Khuyến nghị **< 350–400 dòng**. Nếu component vượt quá ~500 dòng hoặc chứa nhiều tab/section độc lập, **bắt buộc tách** thành các sub-component trong thư mục con theo feature (ví dụ: `components/toolbar/`, `components/sidebar/`, `components/pr-reviewer/`, `components/auth/`).
   - **i18n Locales (`src/lib/i18n/locales/{vi,en}/`):** Không gom tất cả key vào một file duy nhất. Tách theo module (`common.ts`, `navigation.ts`, `modals.ts`, `workflows.ts`, `guideData.ts`, v.v.) và đăng ký qua `index.ts`.
   - **State Stores (`src/lib/state/`):** Tách riêng theo domain (`repoState`, `workingTreeState`, `remoteState`, `gitSafetyState`, `localeState`, `themeState`, `toastState`).
   - **API Wrappers (`src/lib/api/`):** Mỗi nhóm IPC command hoặc dịch vụ ngoài đặt trong file riêng (`branches.ts`, `commits.ts`, `githubApi.ts`, `ai.ts`, ...).
   - **Rust Backend (`src-tauri/src/`):** Tách rõ tầng IPC (`commands/<module>.rs`) và tầng nghiệp vụ Git (`git/<module>.rs`), lưu trữ (`storage/`). Không nhồi toàn bộ command vào `lib.rs` hay `repo.rs`.
3. **Không nhân bản Helper (DRY):**
   - Các hàm tiện ích dùng chung (như format thời gian tương đối `formatRelativeTime`, format byte, parse branch) phải đặt tập trung ở `src/lib/utils/` và import lại, không copy-paste vào nhiều component.

---

## 2. CHUẨN NGÔN NGỮ TRONG CODE (CODE & ERROR LANGUAGE)

1. **Identifiers 100% Tiếng Anh:**
   - Toàn bộ tên biến, hàm, class, interface, type, enum, tên file, IPC command, CSS class **bắt buộc viết bằng Tiếng Anh** rõ nghĩa.
2. **Backend Rust 100% Tiếng Anh:**
   - Mọi chuỗi lỗi (`AppError`), log, và thông báo trạng thái trả về từ Rust (`src-tauri/src/`) **bắt buộc viết bằng Tiếng Anh chuẩn**. Không hardcode Tiếng Việt trong Rust.
3. **Frontend Song ngữ (`vi` & `en`):**
   - Mọi text hiển thị cho người dùng (UI, tooltip, placeholder, modal, toast, dữ liệu tĩnh như Playbook) **bắt buộc đi qua `localeState.t(...)`** và có mặt ở cả `locales/vi/` lẫn `locales/en/`.
   - Tham khảo chi tiết tại `.agents/rules/i18n.md`.

---

## 3. CHỐT CHẶN KIỂM TRA TRƯỚC KHI HOÀN THÀNH (VERIFICATION GATES)

Trước khi báo hoàn thành tác vụ hoặc commit/push code, AI Agent **bắt buộc kiểm tra** các bước sau (nếu môi trường hỗ trợ đủ dependencies):

1. **Kiểm tra i18n (Bắt buộc):**
   ```bash
   npm run check:i18n
   ```
   Phải đạt `0 hardcoded Vietnamese strings found`.
2. **Kiểm tra TypeScript & Svelte 5:**
   ```bash
   npm run check
   ```
   Phải pass không có lỗi type (đặc biệt là khớp schema giữa `locales/vi/` và `locales/en/`).
3. **Kiểm tra Rust Backend (khi sửa `src-tauri/`):**
   ```bash
   cargo check --manifest-path src-tauri/Cargo.toml
   ```
   Không dùng `unwrap()` / `expect()` trong runtime command handlers.
4. **Cập nhật Tài liệu & Sitemap:**
   - Kiểm tra đồng bộ `docs/features/`, `docs/architecture/ipc-api-reference.md` (nếu đổi IPC) và `docs/README.md` theo rule trong `AGENTS.md`.
