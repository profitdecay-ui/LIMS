// Quill configuration with advanced features
// This will ensure we have rich text editing capabilities similar to Word

import Quill from 'quill';
// Use local files instead of npm package CSS
// import 'quill/dist/quill.snow.css';

// Temporarily comment out KaTeX imports to fix moduleClass error
// import katex from 'katex';
// import 'katex/dist/katex.min.css';

// Sẽ bổ sung lại KaTeX sau khi sửa lỗi khác
// if (typeof window !== 'undefined') {
//   window.katex = katex;
// }

// Allow user to resize images
const ImageResize = {
  modules: ['Resize', 'DisplaySize', 'Toolbar'],
  overlayStyles: {
    position: 'absolute',
    boxSizing: 'border-box',
    border: '1px dashed #444',
  },
  handleStyles: {
    position: 'absolute',
    height: '12px',
    width: '12px',
    backgroundColor: 'white',
    border: '1px solid #777',
    boxSizing: 'border-box',
    opacity: '0.80',
  },
  displayStyles: {
    position: 'absolute',
    font: '12px/1.0 Arial, Helvetica, sans-serif',
    padding: '4px 8px',
    textAlign: 'center',
    backgroundColor: 'white',
    color: '#333',
    border: '1px solid #777',
    boxSizing: 'border-box',
    opacity: '0.80',
    cursor: 'default',
  }
};

// Quill Custom Modules Registration - run only on client side
// Disable dynamic module loading to prevent errors
/* 
if (typeof window !== 'undefined') {
  // Implementation removed to avoid moduleClass constructor errors
}
*/

// Định nghĩa các tùy chọn cho Quill
export const quillOptions = {
  theme: 'snow',
  modules: {
    toolbar: [
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      [{ 'font': [] }],
      [{ 'size': ['small', false, 'large', 'huge'] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'align': [] }],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      [{ 'script': 'sub' }, { 'script': 'super' }],
      [{ 'indent': '-1' }, { 'indent': '+1' }],
      ['blockquote', 'code-block'],
      // ['formula'], // Tạm thời tắt công thức Toán học do lỗi KaTeX
      ['link', 'image', 'video'],
      ['table'],   // Bảng
      ['clean']    // Xóa định dạng
    ],
    table: true,   // Bật module bảng
    // Temporarily disable imageResize to fix moduleClass constructor errors
    // imageResize: ImageResize, 
    formula: false, // Tạm thời tắt công thức toán học
    clipboard: {
      // Enable clipboard to allow pasting rich text from Word, PDF, etc.
      matchVisual: false,
      matchers: []
    },
  },
  placeholder: 'Viết nội dung tại đây...',
  // Để hỗ trợ tốt hơn cho tiếng Việt và các ký tự đặc biệt
  formats: [
    'header', 'font', 'size',
    'bold', 'italic', 'underline', 'strike',
    'color', 'background',
    'align', 'list', 'bullet',
    'indent', 'script',
    'blockquote', 'code-block',
    'link', 'image', 'video',
    'clean', 'table', 'table-cell', 'table-row', 'table-header'
  ],
};

export default quillOptions;