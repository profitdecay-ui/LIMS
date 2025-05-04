import React, { useEffect, useState } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import 'katex/dist/katex.min.css';
import katex from 'katex';

// Thêm định nghĩa cho window.katex
declare global {
  interface Window {
    katex: any;
    Quill: any;
  }
}

// Thêm katex vào window để Quill có thể sử dụng
if (typeof window !== 'undefined') {
  window.katex = katex;
}

// Tạo chức năng định dạng công thức toán học
class Formula {
  static create(value: string) {
    const node = document.createElement('span');
    // Sử dụng window.katex để tránh lỗi tham chiếu
    if (typeof window !== 'undefined' && window.katex) {
      window.katex.render(value || '\\Delta', node, { throwOnError: false });
    }
    return node;
  }

  static value(node: HTMLElement) {
    return node.getAttribute('data-formula') || node.textContent;
  }
}

interface EnhancedQuillEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  style?: React.CSSProperties;
  className?: string;
  height?: number | string;
  readOnly?: boolean;
}

// Tùy chỉnh modules cho Quill
const defaultModules = {
  toolbar: {
    container: [
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      [{ 'font': [] }],
      [{ 'size': ['small', false, 'large', 'huge'] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'script': 'sub' }, { 'script': 'super' }],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'align': [] }],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      [{ 'indent': '-1' }, { 'indent': '+1' }],
      ['blockquote', 'code-block'],
      ['formula'],
      ['link', 'image'],
      ['table'],
      ['clean']
    ],
    handlers: {
      'formula': function(this: any) {
        // Tham chiếu tới đối tượng Quill editor
        const quill = (this as any).quill;
        const range = quill.getSelection();
        if (range) {
          // Mặc định công thức mẫu
          const defaultFormula = '\\sum_{i=0}^n i^2 = \\frac{(n^2+n)(2n+1)}{6}';
          
          // Thêm một ô input đơn giản để nhập công thức
          const value = prompt('Nhập công thức LaTeX:', defaultFormula);
          
          if (value) {
            quill.insertEmbed(range.index, 'formula', value);
            quill.setSelection(range.index + 1, 0);
          }
        }
      },
      'table': function(this: any) {
        // Tham chiếu tới đối tượng Quill editor
        const quill = (this as any).quill;
        const range = quill.getSelection();
        if (range) {
          // Lấy số hàng và cột từ người dùng
          const rows = parseInt(prompt('Số hàng:', '3') || '3');
          const cols = parseInt(prompt('Số cột:', '3') || '3');
          
          if (rows > 0 && cols > 0) {
            // Tạo HTML cho bảng
            let tableHTML = '<table style="width:100%; border-collapse: collapse;">';
            
            // Thêm header
            tableHTML += '<thead><tr>';
            for (let c = 0; c < cols; c++) {
              tableHTML += '<th style="border: 1px solid #ccc; padding: 8px; background-color: #f2f2f2;">Header ' + (c+1) + '</th>';
            }
            tableHTML += '</tr></thead>';
            
            // Thêm body
            tableHTML += '<tbody>';
            for (let r = 0; r < rows; r++) {
              tableHTML += '<tr>';
              for (let c = 0; c < cols; c++) {
                tableHTML += '<td style="border: 1px solid #ccc; padding: 8px;">Cell ' + (r+1) + '-' + (c+1) + '</td>';
              }
              tableHTML += '</tr>';
            }
            tableHTML += '</tbody></table><p></p>';
            
            // Chèn HTML vào editor
            const delta = quill.clipboard.convert(tableHTML);
            quill.updateContents(
              quill.editor.deleteText(range.index, range.length),
              'user'
            );
            quill.updateContents(
              quill.clipboard.convert(tableHTML),
              'user'
            );
          }
        }
      }
    }
  },
  clipboard: {
    matchVisual: false
  }
};

// Định nghĩa các định dạng được hỗ trợ
const formats = [
  'header', 'font', 'size',
  'bold', 'italic', 'underline', 'strike',
  'script', 'color', 'background',
  'align', 'list', 'bullet', 'indent',
  'formula', 'blockquote', 'code-block',
  'link', 'image', 'clean'
];

const EnhancedQuillEditor: React.FC<EnhancedQuillEditorProps> = ({
  value,
  onChange,
  placeholder = 'Viết nội dung...',
  style = {},
  className = '',
  height = 300,
  readOnly = false,
}) => {
  const [isClientSide, setIsClientSide] = useState(false);
  const [modules, setModules] = useState(defaultModules);

  // Chỉ thực hiện ở phía client
  useEffect(() => {
    setIsClientSide(true);
    
    // Đăng ký Formula format cho Quill
    if (typeof window !== 'undefined' && window.Quill) {
      window.Quill.register('formats/formula', Formula);
    }
    
    // Load katex CSS nếu chưa được load
    if (!document.getElementById('katex-css')) {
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

  if (!isClientSide) {
    return <div>Loading editor...</div>;
  }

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
          marginBottom: '50px' // Để tránh toolbar che mất nội dung khi scroll
        }}
      />
      <div className="text-sm text-gray-500 mt-1">
        <p>* Sử dụng nút <strong>formula</strong> để chèn công thức toán học dạng LaTeX.</p>
        <p>* Sử dụng nút <strong>table</strong> để tạo bảng với số hàng và cột tùy chỉnh.</p>
      </div>
    </div>
  );
};

export default EnhancedQuillEditor;