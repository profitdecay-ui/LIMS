import React, { useEffect } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import 'katex/dist/katex.min.css';
import katex from 'katex';

// Thêm định nghĩa cho window.katex
declare global {
  interface Window {
    katex: any; // Sử dụng any để tránh lỗi type
  }
}

// Thêm katex vào window để Quill có thể sử dụng
if (typeof window !== 'undefined') {
  window.katex = katex;
}

// Tạo chức năng định dạng công thức toán học
class Formula {
  // @ts-ignore
  static create(value: string) {
    const node = document.createElement('span');
    // Sử dụng window.katex để tránh lỗi tham chiếu
    if (typeof window !== 'undefined' && window.katex) {
      window.katex.render(value, node, { throwOnError: false });
    }
    return node;
  }

  // @ts-ignore
  static value(node: HTMLElement) {
    return node.textContent;
  }
}

// Khởi tạo Formula trước khi sử dụng
if (typeof window !== 'undefined') {
  // @ts-ignore
  if (typeof window.Quill !== 'undefined') {
    // @ts-ignore
    window.Quill.register('formats/formula', Formula);
  }
}

interface QuillEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  style?: React.CSSProperties;
  className?: string;
  height?: number | string;
  readOnly?: boolean;
}

// Cấu hình các module của Quill
const modules = {
  toolbar: [
    [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
    [{ 'font': [] }],
    [{ 'size': ['small', false, 'large', 'huge'] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'script': 'sub' }, { 'script': 'super' }],
    [{ 'color': [] }, { 'background': [] }],
    [{ 'align': [] }],
    [{ 'list': 'ordered' }, { 'list': 'bullet' }],
    [{ 'indent': '-1' }, { 'indent': '+1' }],
    ['formula', 'blockquote', 'code-block'],
    ['link', 'image'],
    ['clean']
  ],
  clipboard: {
    matchVisual: false
  }
};

// Cấu hình các định dạng được hỗ trợ
const formats = [
  'header', 'font', 'size',
  'bold', 'italic', 'underline', 'strike',
  'script', 'color', 'background',
  'align', 'list', 'bullet', 'indent',
  'formula', 'blockquote', 'code-block',
  'link', 'image', 'clean'
];

const QuillEditor: React.FC<QuillEditorProps> = ({
  value,
  onChange,
  placeholder = 'Viết nội dung...',
  style = {},
  className = '',
  height = 300,
  readOnly = false,
}) => {
  // Load katex CSS nếu chưa được load
  useEffect(() => {
    if (!document.getElementById('katex-js')) {
      const link = document.createElement('link');
      link.id = 'katex-css';
      link.rel = 'stylesheet';
      link.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css';
      document.head.appendChild(link);
    }
  }, []);

  // Xử lý khi giá trị thay đổi
  const handleChange = (content: string) => {
    onChange(content);
  };

  // Tính toán chiều cao
  const editorHeight = typeof height === 'number' ? height : 
                       typeof height === 'string' && height.match(/^\d+$/) ? parseInt(height) : 300;

  return (
    <div className={`quill-editor-container ${className}`} style={style}>
      <ReactQuill
        theme="snow"
        value={value || ''}
        onChange={handleChange}
        modules={modules}
        formats={formats}
        placeholder={placeholder}
        readOnly={readOnly}
        style={{ 
          height: editorHeight, 
          marginBottom: '40px' // Để tránh toolbar che mất nội dung khi scroll
        }}
      />
    </div>
  );
};

export default QuillEditor;