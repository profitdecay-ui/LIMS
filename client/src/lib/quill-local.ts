/**
 * Cấu hình để sử dụng phiên bản Quill từ thư mục public thay vì từ CDN
 * Tệp này được nhập vào trong file entry chính để tải tài nguyên từ máy chủ nội bộ
 */

// Đường dẫn tới các tệp CSS
export const QUILL_CSS = {
  snow: '/quill/quill.snow.css',
  bubble: '/quill/quill.bubble.css',
  core: '/quill/quill.core.css'
};

// Đường dẫn tới các tệp JavaScript
export const QUILL_JS = {
  // Phiên bản không nén, tốt cho phát triển và gỡ lỗi
  dev: '/quill/quill.js',
  // Phiên bản nén, tốt cho production
  min: '/quill/quill.min.js',
  // Chỉ tải core, dùng khi cần tối ưu hóa
  core: '/quill/quill.core.js'
};

// Đường dẫn tới module bảng nâng cao
export const QUILL_TABLE_MODULE = '/quill/modules/quill-better-table/quill-better-table.min.js';

// Hàm tải các tệp CSS cần thiết
export const loadQuillCSS = (theme: 'snow' | 'bubble' | 'core' = 'snow') => {
  // Chỉ chạy ở phía client
  if (typeof document === 'undefined') return;

  // Kiểm tra xem đã tải CSS chưa
  const existingLink = document.getElementById('quill-css');
  if (existingLink) {
    // Nếu đã tồn tại nhưng cần thay đổi theme
    if (existingLink.getAttribute('href') !== QUILL_CSS[theme]) {
      existingLink.setAttribute('href', QUILL_CSS[theme]);
    }
    return;
  }

  // Tạo thẻ link mới
  const link = document.createElement('link');
  link.id = 'quill-css';
  link.rel = 'stylesheet';
  link.href = QUILL_CSS[theme];
  document.head.appendChild(link);
};

// Tải tự động CSS trong theme snow (phổ biến nhất)
if (typeof document !== 'undefined') {
  // Tự động tải CSS khi import module này
  loadQuillCSS('snow');
}

export default {
  loadQuillCSS,
  QUILL_CSS,
  QUILL_JS,
  QUILL_TABLE_MODULE
};