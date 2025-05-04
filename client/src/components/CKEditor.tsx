import React, { useState, useEffect } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import axios from 'axios';

// Interface cho hóa chất
interface Chemical {
  id: number;
  name: string;
  code: string;
  description?: string;
  casNumber?: string;
}

// Định nghĩa interface cho component
interface CKEditorComponentProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  height?: number;
  readOnly?: boolean;
}

const DEFAULT_EDITOR_HEIGHT = 400;

const CKEditorComponent: React.FC<CKEditorComponentProps> = ({
  value,
  onChange,
  placeholder = 'Viết nội dung...',
  height = DEFAULT_EDITOR_HEIGHT,
  readOnly = false,
}) => {
  const [chemicals, setChemicals] = useState<Chemical[]>([]);
  const [loading, setLoading] = useState(false);
  const [editorInstance, setEditorInstance] = useState<any>(null);

  // Lấy danh sách hóa chất khi component được mount
  useEffect(() => {
    const fetchChemicals = async () => {
      setLoading(true);
      try {
        const response = await axios.get('/api/chemicals');
        if (response.data && Array.isArray(response.data)) {
          setChemicals(response.data);
        }
      } catch (error) {
        console.error('Không thể lấy danh sách hóa chất:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchChemicals();
  }, []);

  // Thiết lập xử lý nhận diện hóa chất và xử lý click vào liên kết hóa chất
  useEffect(() => {
    if (editorInstance) {
      // Xử lý sự kiện click vào liên kết hóa chất
      const handleChemicalLinkClick = (event: MouseEvent) => {
        const target = event.target as HTMLElement;
        if (target.classList.contains('chemical-link')) {
          const chemicalId = target.getAttribute('data-chemical-id');
          if (chemicalId) {
            const chemical = chemicals.find(c => c.id === parseInt(chemicalId));
            if (chemical) {
              alert(`Thông tin hóa chất: ${chemical.name} (${chemical.code})`);
              // Ở đây có thể hiển thị dialog chi tiết hơn nếu cần
            }
          }
        }
      };

      // Thêm sự kiện click vào phần nội dung của editor
      const editorElement = editorInstance.editing.view.domRoots.get('main');
      if (editorElement) {
        editorElement.addEventListener('click', handleChemicalLinkClick);
      }

      // Cleanup khi component unmount
      return () => {
        if (editorElement) {
          editorElement.removeEventListener('click', handleChemicalLinkClick);
        }
      };
    }
  }, [editorInstance, chemicals]);

  // Hàm xử lý khi có thay đổi nội dung
  const handleChange = (_event: any, editor: any) => {
    const data = editor.getData();
    onChange(data);

    // Nhận diện hóa chất sau khi người dùng nhập (có thể tối ưu hóa thêm)
    const editorContent = editor.getData();
    const textContent = editor.editing.view.domRoots.get('main')?.textContent || '';
    const words = textContent.split(/\s+/);

    for (const word of words) {
      if (word.length > 3) {
        const matchedChemical = chemicals.find(chem => 
          chem.name.toLowerCase() === word.toLowerCase() ||
          (chem.casNumber && chem.casNumber.toLowerCase() === word.toLowerCase())
        );

        if (matchedChemical) {
          // Kiểm tra xem từ này đã được liên kết chưa
          const regex = new RegExp(`<span class="chemical-link"[^>]*>${word}</span>`, 'i');
          if (!regex.test(editorContent)) {
            // Nếu người dùng xác nhận, chúng ta sẽ thay thế từ này bằng liên kết
            if (confirm(`Phát hiện hóa chất "${matchedChemical.name}" (${matchedChemical.code}). Bạn có muốn tạo liên kết không?`)) {
              const chemicalLinkHtml = `<span class="chemical-link" data-chemical-id="${matchedChemical.id}" style="color: blue; text-decoration: underline; cursor: pointer;">${word}</span>`;
              
              // Tìm và thay thế trong nội dung (lưu ý: cách này chỉ có tính minh họa và có thể cần cải tiến)
              const updatedContent = editorContent.replace(new RegExp(`\\b${word}\\b`, 'g'), chemicalLinkHtml);
              editor.setData(updatedContent);
              
              // Cập nhật giá trị cho parent component
              onChange(updatedContent);
              
              // Chỉ xử lý một từ mỗi lần để tránh nhiều prompt cùng lúc
              break;
            }
          }
        }
      }
    }
  };

  // Cấu hình CKEditor
  const editorConfig = {
    toolbar: [
      'heading',
      '|',
      'bold', 'italic', 'underline', 'strikethrough',
      '|',
      'bulletedList', 'numberedList',
      '|',
      'outdent', 'indent',
      '|',
      'link', 'blockQuote', 'insertTable', 'mediaEmbed',
      '|',
      'undo', 'redo'
    ],
    table: {
      contentToolbar: [
        'tableColumn', 'tableRow', 'mergeTableCells'
      ]
    },
    placeholder: placeholder,
    
    // CSS tùy chỉnh
    /* CSS tùy chỉnh phải được thiết lập từ bên ngoài vì CKEditor có cơ chế shadow DOM */
  };

  return (
    <div className="editor-container" style={{ position: 'relative' }}>
      {loading && (
        <div className="loading-indicator" style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          padding: '5px',
          backgroundColor: '#e6f7ff',
          color: '#0066cc',
          zIndex: 10,
          fontSize: '14px'
        }}>
          Đang tải danh sách hóa chất...
        </div>
      )}
      
      <div style={{ height: `${height}px`, overflow: 'auto' }}>
        <CKEditor
          editor={ClassicEditor}
          data={value}
          config={editorConfig}
          disabled={readOnly}
          onReady={(editor) => {
            setEditorInstance(editor);
            
            // Thêm CSS tùy chỉnh cho liên kết hóa chất
            const editorElement = editor.editing.view.domRoots.get('main');
            if (editorElement) {
              const style = document.createElement('style');
              style.innerHTML = `
                .chemical-link {
                  color: blue;
                  text-decoration: underline;
                  cursor: pointer;
                }
              `;
              editorElement.ownerDocument.head.appendChild(style);
            }
          }}
          onChange={handleChange}
        />
      </div>
    </div>
  );
};

export default CKEditorComponent;