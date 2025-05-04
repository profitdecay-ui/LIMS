declare module 'ckeditor5-custom-build' {
  const ClassicEditor: any;
  export = ClassicEditor;
  export default ClassicEditor;
}

// Mở rộng cấu hình CKEditor với math plugin
declare module '@ckeditor/ckeditor5-react' {
  import ClassicEditor from 'ckeditor5-custom-build';
  
  export interface EditorConfig {
    math?: {
      engine?: 'mathjax' | 'katex';
      outputType?: 'span' | 'script';
      forceOutputType?: boolean;
      enablePreview?: boolean;
    };
    specialCharacters?: any;
    toolbar?: any;
    image?: any;
    table?: any;
    placeholder?: string;
  }
}