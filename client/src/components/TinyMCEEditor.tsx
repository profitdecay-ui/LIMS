import React, { useEffect, useRef } from 'react';
import '../index.css';
import 'katex/dist/katex.min.css';

declare global {
  interface Window {
    tinymce: any;
  }
}

interface TinyMCEEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  style?: React.CSSProperties;
  className?: string;
  height?: number | string;
  readOnly?: boolean;
}

const TinyMCEEditor: React.FC<TinyMCEEditorProps> = ({
  value,
  onChange,
  placeholder = 'Viết nội dung...',
  style = {},
  className = '',
  height = 300,
  readOnly = false,
}) => {
  const editorRef = useRef<any>(null);
  const id = useRef(`editor-${Math.random().toString(36).substring(2, 11)}`);
  const initialized = useRef(false);
  const elementRef = useRef<HTMLDivElement>(null);

  // Khởi tạo TinyMCE khi component mount
  useEffect(() => {
    let scriptLoaded = false;

    // Kiểm tra xem đã tải TinyMCE chưa
    if (window.tinymce) {
      scriptLoaded = true;
      initEditor();
    } else {
      // Tạo script tag để tải TinyMCE
      const script = document.createElement('script');
      script.id = 'tinymce-js';
      script.src = '/tinymce/tinymce.min.js';
      script.async = true;
      
      script.onload = () => {
        scriptLoaded = true;
        console.log('TinyMCE script loaded successfully');
        initEditor();
      };
      
      script.onerror = () => {
        console.error('Failed to load TinyMCE script');
      };
      
      document.head.appendChild(script);
    }

    // Cleanup khi component unmount
    return () => {
      if (scriptLoaded && editorRef.current && window.tinymce) {
        try {
          window.tinymce.remove(`#${id.current}`);
          console.log('TinyMCE removed successfully');
        } catch (e) {
          console.error('Error removing TinyMCE:', e);
        }
        editorRef.current = null;
      }
    };
  }, []);

  const initEditor = () => {
    if (initialized.current || !window.tinymce) {
      console.log('TinyMCE already initialized or not available');
      return;
    }
    
    try {
      console.log('Initializing TinyMCE with selector:', `#${id.current}`);
      
      // Đảm bảo textarea đã được render
      if (!document.getElementById(id.current)) {
        console.error('TinyMCE target element not found:', id.current);
        return;
      }
      
      // Cấu hình TinyMCE
      window.tinymce.init({
        selector: `#${id.current}`,
        height: typeof height === 'number' ? height : parseInt(height as string, 10) || 300,
        menubar: true,
        skin: 'oxide',
        content_css: [
          '/tinymce/skins/content/default/content.min.css',
          '/math-formula.css'
        ],
        relative_urls: false,
        remove_script_host: false,
        branding: false,
        // Đơn giản hóa các plugins để giảm khả năng lỗi
        plugins: [
          'advlist', 'autolink', 'link', 'image', 'lists', 'charmap', 
          'searchreplace', 'code', 'fullscreen', 
          'media', 'table', 'wordcount', 'help'
        ],
        // Đơn giản hóa toolbar và thêm nút công thức
        toolbar: [
          'undo redo | formatselect | bold italic | alignleft aligncenter alignright | bullist numlist',
          'table | katexformula link image | code fullscreen'
        ],
        table_default_attributes: {
          border: '1'
        },
        table_default_styles: {
          'border-collapse': 'collapse',
          'width': '100%'
        },
        // Sử dụng placeholder
        placeholder: placeholder,
        setup: function(editor: any) {
          // Thêm nút chèn công thức toán học
          editor.ui.registry.addButton('katexformula', {
            text: '∑',
            tooltip: 'Chèn công thức toán học',
            onAction: function() {
              editor.windowManager.open({
                title: 'Thêm công thức toán học',
                body: {
                  type: 'panel',
                  items: [
                    {
                      type: 'textarea',
                      name: 'formula',
                      label: 'Nhập công thức LaTeX',
                      placeholder: 'E = mc^2'
                    },
                    {
                      type: 'htmlpanel',
                      html: '<div style="margin-top: 10px; color: #555; font-size: 12px;">Ví dụ:<br>- Phân số: \\frac{a}{b}<br>- Căn bậc hai: \\sqrt{x}<br>- Tích phân: \\int_{a}^{b} f(x) dx<br>- Đơn vị: x^{2}</div>'
                    }
                  ]
                },
                buttons: [
                  {
                    type: 'cancel',
                    text: 'Hủy'
                  },
                  {
                    type: 'submit',
                    text: 'Chèn',
                    primary: true
                  }
                ],
                onSubmit: function(api: any) {
                  const data = api.getData();
                  // Chèn thẻ span với dữ liệu LaTeX
                  editor.insertContent(`<span class="math-formula" data-latex="${data.formula}">${data.formula}</span>`);
                  api.close();
                }
              });
            }
          });
          
          // Đăng ký callbacks
          editor.on('init', () => {
            console.log('TinyMCE initialized successfully');
            editorRef.current = editor;
            
            if (value) {
              editor.setContent(value);
            }
            
            if (readOnly) {
              editor.setMode('readonly');
            }
            
            initialized.current = true;
          });
          
          editor.on('Change', () => {
            if (editorRef.current) {
              const content = editorRef.current.getContent();
              onChange(content);
            }
          });
        }
      }).catch((err: any) => {
        console.error('TinyMCE initialization error:', err);
      });
      
    } catch (err) {
      console.error('Error in TinyMCE initialization:', err);
    }
  };

  // Cập nhật nội dung khi value prop thay đổi
  useEffect(() => {
    if (editorRef.current && initialized.current && editorRef.current.getContent() !== value) {
      try {
        editorRef.current.setContent(value || '');
      } catch (err) {
        console.error('Error updating TinyMCE content:', err);
      }
    }
  }, [value]);

  return (
    <div 
      ref={elementRef}
      className={`tinymce-container ${className}`} 
      style={{ ...style, width: '100%' }}
    >
      <textarea 
        id={id.current} 
        defaultValue={value || ''}
        style={{ visibility: 'hidden', width: '100%', minHeight: typeof height === 'number' ? `${height}px` : height }}
      />
    </div>
  );
};

export default TinyMCEEditor;