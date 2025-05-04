import React, { forwardRef, useRef, useEffect } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

interface RichEditorProps {
  value: string;
  onChange: (content: string) => void;
  placeholder?: string;
  height?: number | string;
  modules?: any;
}

// Create a fixed class component to avoid the findDOMNode warning
class QuillWrapper extends React.Component<{
  value: string;
  onChange: (content: string) => void;
  placeholder?: string;
  modules: any;
  style: React.CSSProperties;
  forwardedRef: React.RefObject<ReactQuill>;
}> {
  render() {
    const { forwardedRef, ...rest } = this.props;
    return <ReactQuill ref={forwardedRef} {...rest} />;
  }
}

const CustomRichEditor = forwardRef<ReactQuill, RichEditorProps>(
  ({ value, onChange, placeholder = "", height = "400px", modules = {} }, ref) => {
    const quillRef = useRef<ReactQuill>(null);
    
    // Default modules if not provided
    const defaultModules = {
      toolbar: [
        [{ 'header': [1, 2, 3, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{'color': []}, {'background': []}],
        [{'list': 'ordered'}, {'list': 'bullet'}],
        [{'indent': '-1'}, {'indent': '+1'}],
        [{'align': []}],
        ['link', 'image', 'video'],
        ['clean']
      ],
      ...modules
    };

    // Forward the ref when it changes
    useEffect(() => {
      if (ref) {
        if (typeof ref === 'function') {
          ref(quillRef.current);
        } else {
          ref.current = quillRef.current;
        }
      }
    }, [ref]);

    return (
      <div className="rich-editor-container">
        <QuillWrapper
          forwardedRef={quillRef}
          theme="snow"
          value={value || ''}
          onChange={onChange}
          placeholder={placeholder}
          modules={defaultModules}
          style={{ height: height, minHeight: "300px" }}
        />
      </div>
    );
  }
);

CustomRichEditor.displayName = "CustomRichEditor";

export default CustomRichEditor;