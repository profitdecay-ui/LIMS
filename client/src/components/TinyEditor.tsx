import React, { useRef, useEffect, useState } from 'react';
import axios from 'axios';

// Định nghĩa cấu trúc dữ liệu cho hóa chất
interface Chemical {
  id: number;
  name: string;
  code: string;
  description?: string;
  casNumber?: string;
}

// Props cho component TinyEditor
interface TinyEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  height?: number;
  readOnly?: boolean;
}

// Component TinyEditor
const TinyEditor: React.FC<TinyEditorProps> = ({
  value,
  onChange,
  placeholder = 'Nhập nội dung tại đây...',
  height = 500,
  readOnly = false
}) => {
  const editorRef = useRef<any>(null);
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const [chemicals, setChemicals] = useState<Chemical[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [initialized, setInitialized] = useState<boolean>(false);

  // Tải danh sách hóa chất từ API
  useEffect(() => {
    const fetchChemicals = async () => {
      try {
        const response = await axios.get('/api/chemicals');
        setChemicals(response.data);
        setLoading(false);
      } catch (error) {
        console.error('Lỗi khi tải danh sách hóa chất:', error);
        setLoading(false);
      }
    };

    fetchChemicals();
  }, []);

  useEffect(() => {
    // Load TinyMCE từ CDN
    const loadScript = (id: string, src: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        // Kiểm tra xem script đã tồn tại chưa
        if (document.getElementById(id)) {
          resolve();
          return;
        }
        
        const script = document.createElement('script');
        script.id = id;
        script.src = src;
        script.async = true;
        script.referrerPolicy = 'origin';
        
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
        
        document.head.appendChild(script);
      });
    };

    const initEditor = async () => {
      try {
        // Tải TinyMCE từ CDN với tất cả các plugin
        if (!window.tinymce) {
          await loadScript('tinymce-script', 'https://cdn.tiny.cloud/1/no-api-key/tinymce/6/tinymce.min.js');
          // Tải ngôn ngữ tiếng Việt nếu cần
          await loadScript('tinymce-lang-vi', 'https://cdn.jsdelivr.net/npm/tinymce-langs@1.0.0/langs/vi.js');
        }
        
        if (window.tinymce) {
          initializeTinyMCE();
        } else {
          console.error('TinyMCE không thể tải được');
        }
      } catch (error) {
        console.error('Lỗi khi tải TinyMCE:', error);
      }
    };
    
    initEditor();
    
    return () => {
      // Cleanup khi component unmount
      if (window.tinymce) {
        window.tinymce.remove('#tiny-editor');
      }
    };
  }, [chemicals, loading]);

  // Hàm để escape các ký tự đặc biệt trong regex
  const escapeRegExp = (string: string) => {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  };

  // Hàm thiết lập nhận dạng hóa chất
  const setupChemicalDetection = (editor: TinyMCEEditor) => {
    // Nếu không có danh sách hóa chất thì bỏ qua
    if (!chemicals || chemicals.length === 0) return;

    // Hàm đánh dấu hóa chất trong nội dung
    const markChemicals = () => {
      const content = editor.getContent();
      let modifiedContent = content;

      // Sắp xếp hóa chất theo độ dài tên (dài đến ngắn)
      const sortedChemicals = [...chemicals].sort((a, b) => 
        b.name.length - a.name.length
      );

      const markedChemicals = new Set<string>();

      for (const chemical of sortedChemicals) {
        if (modifiedContent.includes(chemical.name) && !markedChemicals.has(chemical.name)) {
          const regex = new RegExp(`(?<!(>|class="|">[^<]*))${escapeRegExp(chemical.name)}(?!([^<]*<|"<))`, 'g');
          
          modifiedContent = modifiedContent.replace(
            regex,
            `<span class="chemical-link" data-id="${chemical.id}" data-name="${chemical.name}">${chemical.name}</span>`
          );
          
          markedChemicals.add(chemical.name);
        }
      }

      if (modifiedContent !== content) {
        const selection = editor.selection.getBookmark();
        editor.setContent(modifiedContent);
        editor.selection.moveToBookmark(selection);
      }
    };

    // Xử lý khi click vào hóa chất
    const handleChemicalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      
      if (target.classList.contains('chemical-link')) {
        const chemicalId = target.getAttribute('data-id');
        const chemicalName = target.getAttribute('data-name');
        
        if (chemicalId && chemicalName) {
          alert(`Bạn đã chọn hóa chất: ${chemicalName} (ID: ${chemicalId})\nTính năng quản lý hóa chất đang được phát triển.`);
        }
      }
    };

    // Đăng ký sự kiện click
    editor.getBody().addEventListener('click', handleChemicalClick);

    // Thực hiện đánh dấu sau khi nội dung thay đổi
    editor.on('Change', markChemicals);

    // Thực hiện đánh dấu ban đầu
    markChemicals();
  };

  const initializeTinyMCE = () => {
    if (initialized || !editorContainerRef.current) return;
    
    if (!window.tinymce) {
      console.error('TinyMCE chưa được tải');
      return;
    }

    // Xóa các phiên bản cũ
    window.tinymce.remove('#tiny-editor');

    // Tạo textarea nếu chưa có
    let textareaElement = document.getElementById('tiny-editor') as HTMLTextAreaElement;
    if (!textareaElement) {
      textareaElement = document.createElement('textarea');
      textareaElement.id = 'tiny-editor';
      textareaElement.value = value || '';
      editorContainerRef.current.appendChild(textareaElement);
    }

    // Khởi tạo TinyMCE
    window.tinymce.init({
      selector: '#tiny-editor',
      height: height,
      menubar: 'file edit view insert format tools table help',
      plugins: [
        'advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'preview', 
        'anchor', 'searchreplace', 'visualblocks', 'code', 'fullscreen',
        'insertdatetime', 'media', 'table', 'help', 'wordcount', 
        'emoticons', 'importcss', 'autoresize', 'paste', 'quickbars',
        'textpattern', 'nonbreaking', 'directionality', 'visualchars'
      ],
      toolbar: [
        'undo redo | formatselect | bold italic underline strikethrough subscript superscript | forecolor backcolor',
        'alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | ltr rtl',
        'table tabledelete | tableprops tablerowprops tablecellprops | tableinsertrowbefore tableinsertrowafter tableinsertcolbefore tableinsertcolafter | tabledeleterow tabledeletecolumn',
        'charmap emoticons | image link media | removeformat | fullscreen code help'
      ],
      content_style: `
        @import url('https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&display=swap');
        body { font-family: 'Roboto', Helvetica, Arial, sans-serif; font-size: 14px; line-height: 1.5; margin: 12px; }
        .chemical-link { color: #2563eb; text-decoration: underline; cursor: pointer; }
        table, th, td { border: 1px solid #e5e7eb; }
        table { border-collapse: collapse; margin: 8px 0; width: 100%; }
        th { background-color: #f9fafb; font-weight: 600; }
        th, td { padding: 8px; text-align: left; }
        tr:nth-child(even) { background-color: #f9fafb; }
        h1, h2, h3, h4, h5, h6 { margin-top: 16px; margin-bottom: 8px; font-weight: 700; }
        p { margin-top: 0; margin-bottom: 12px; }
        blockquote { border-left: 4px solid #e5e7eb; margin-left: 0; padding-left: 16px; }
        code { font-family: monospace; background-color: #f9fafb; padding: 2px 4px; border-radius: 4px; }
        img { max-width: 100%; height: auto; }
        a { color: #2563eb; }
        ul, ol { padding-left: 24px; }
        sup, sub { font-size: 75%; }
      `,
      paste_data_images: true,
      paste_as_text: false,
      paste_merge_formats: true,
      paste_webkit_styles: "all",
      paste_retain_style_properties: "all",
      paste_enable_default_filters: true,
      placeholder: placeholder,
      branding: false,
      promotion: false,
      // Cấu hình nâng cao
      forced_root_block: 'p',
      resize: true,
      statusbar: true,
      min_height: 350,
      language: 'vi',
      readonly: readOnly,
      extended_valid_elements: 'span[*],img[*],svg[*],math[*],mrow[*],mi[*],mo[*],mn[*],msup[*],msub[*],mfrac[*],mspace[*]',
      valid_children: '+body[style],+body[link]',
      importcss_append: true,
      convert_urls: false,
      relative_urls: false,
      remove_script_host: false,
      setup: function(editor: TinyMCEEditor) {
        editorRef.current = editor;
        
        // Cập nhật giá trị ban đầu
        editor.on('init', function() {
          editor.setContent(value || '');
          setupChemicalDetection(editor);
          setInitialized(true);
        });
        
        // Cập nhật khi nội dung thay đổi
        editor.on('change', function() {
          onChange(editor.getContent());
        });
      }
    });
  };

  // Cập nhật nội dung khi value thay đổi từ bên ngoài
  useEffect(() => {
    if (initialized && editorRef.current) {
      const currentContent = editorRef.current.getContent();
      if (currentContent !== value) {
        editorRef.current.setContent(value || '');
      }
    }
  }, [value, initialized]);

  return (
    <div className="editor-container" ref={editorContainerRef}>
      {loading && <div className="loading-indicator">Đang tải danh sách hóa chất...</div>}
      {/* TinyMCE sẽ được khởi tạo và gắn vào đây */}
    </div>
  );
};

// Thêm khai báo type toàn cục để TypeScript không báo lỗi
declare global {
  interface Window {
    tinymce: any;
  }
}

// Interface cho TinyMCE Editor
interface TinyMCEEditor {
  getContent: () => string;
  setContent: (content: string) => void;
  selection: {
    getBookmark: () => any;
    moveToBookmark: (bookmark: any) => void;
  };
  getBody: () => HTMLElement;
  on: (event: string, callback: Function) => void;
}

export default TinyEditor;