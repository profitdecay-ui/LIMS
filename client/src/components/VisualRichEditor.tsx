import React, { useRef, useEffect, useState } from 'react';
import { Editor } from '@tinymce/tinymce-react';

interface VisualRichEditorProps {
  value: string;
  onChange: (content: string) => void;
  height?: number;
  placeholder?: string;
  readOnly?: boolean;
}

const VisualRichEditor: React.FC<VisualRichEditorProps> = ({
  value,
  onChange,
  height = 400,
  placeholder = 'Nhập nội dung...',
  readOnly = false
}) => {
  const editorRef = useRef<any>(null);
  const [editorInitialized, setEditorInitialized] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleEditorChange = (content: string) => {
    onChange(content);
  };

  // Cấu hình công cụ cho editor
  const editorConfig = {
    height,
    menubar: !readOnly,
    disabled: readOnly,
    plugins: [
      'advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'preview',
      'searchreplace', 'visualblocks', 'code', 'fullscreen',
      'insertdatetime', 'media', 'table', 'help', 'wordcount'
    ],
    toolbar: readOnly ? false : (
      'undo redo | styles | ' +
      'bold italic underline strikethrough | alignleft aligncenter ' +
      'alignright alignjustify | bullist numlist outdent indent | ' +
      'table image media insertMath | removeformat | help'
    ),
    placeholder,
    content_style: `
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; }
      table { border-collapse: collapse; width: 100%; }
      table, th, td { border: 1px solid #ccc; }
      th, td { padding: 8px; text-align: left; }
      th { background-color: #f2f2f2; }
      .mce-math-wrapper { display: inline-block; padding: 2px; }
      .mce-math-wrapper > img { vertical-align: middle; }
    `,
    table_default_attributes: {
      border: '1'
    },
    table_default_styles: {
      'border-collapse': 'collapse',
      'width': '100%'
    },
    setup: (editor: any) => {
      // Thêm nút chèn công thức toán học
      editor.ui.registry.addButton('insertMath', {
        text: 'Công thức',
        tooltip: 'Chèn công thức toán học',
        onAction: () => {
          editor.windowManager.open({
            title: 'Chèn công thức toán học',
            body: {
              type: 'panel',
              items: [
                {
                  type: 'htmlpanel',
                  html: '<div style="text-align: center; margin-bottom: 10px;"><strong>Ví dụ công thức:</strong><br />' +
                    'y = ax<sup>2</sup> + bx + c<br />' +
                    '∑<sub>i=1</sub><sup>n</sup> i<sup>2</sup> = n(n+1)(2n+1)/6<br />' +
                    'E = mc<sup>2</sup></div>'
                },
                {
                  type: 'textarea',
                  name: 'equation',
                  label: 'Nhập công thức HTML hoặc văn bản thường',
                }
              ]
            },
            buttons: [
              {
                type: 'cancel',
                text: 'Đóng'
              },
              {
                type: 'submit',
                text: 'Chèn',
                primary: true
              }
            ],
            onSubmit: (api: any) => {
              const data = api.getData();
              const formulaHtml = `<span class="math-formula">${data.equation}</span>`;
              editor.insertContent(formulaHtml);
              api.close();
            }
          });
        }
      });
      
      editor.on('init', function() {
        setEditorInitialized(true);
      });
    },
    // Cài đặt lưu lưới trong bảng và hỗ trợ kéo thả
    table_grid: true,
    table_resize_bars: true,
    table_responsive_width: true,
    table_cell_advtab: true,
    table_row_advtab: true,
    table_advtab: true,
    
    // Cấu hình cho việc tải lên hình ảnh
    automatic_uploads: true,
    file_picker_types: 'image',
    file_picker_callback: function (cb: any) {
      const input = document.createElement('input');
      input.setAttribute('type', 'file');
      input.setAttribute('accept', 'image/*');

      input.onchange = function () {
        if (!input.files) return;
        const file = input.files[0];

        const reader = new FileReader();
        reader.onload = function () {
          if (typeof reader.result === 'string') {
            cb(reader.result, { title: file.name });
          }
        };
        reader.readAsDataURL(file);
      };

      input.click();
    },
    
    // Cấu hình xử lý tải lên hình ảnh
    images_upload_handler: function (blobInfo: any, progress: any) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function() {
          if (typeof reader.result === 'string') {
            progress(100);
            resolve(reader.result);
          } else {
            reject('Không thể tải ảnh lên');
          }
        };
        reader.onerror = () => {
          reject('Lỗi khi đọc file');
        };
        reader.readAsDataURL(blobInfo.blob());
      });
    }
  };

  if (!isClient) {
    return <div>Đang tải trình soạn thảo...</div>;
  }

  return (
    <div className="visual-rich-editor">
      <Editor
        tinymceScriptSrc="/tinymce/tinymce.min.js"
        onInit={(evt, editor) => editorRef.current = editor}
        value={value}
        onEditorChange={handleEditorChange}
        init={editorConfig}
      />
      {!editorInitialized && <div className="loading-editor">Đang tải trình soạn thảo...</div>}
    </div>
  );
};

export default VisualRichEditor;