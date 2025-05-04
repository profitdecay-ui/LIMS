import { ReactNode, useRef, ChangeEvent, DragEvent, RefObject } from 'react';

interface FileUploaderProps {
  onFileSelect: (files: FileList | null) => void;
  children: ReactNode;
  accept?: string;
  multiple?: boolean;
  isUploading?: boolean;
  disabled?: boolean;
  fileInputRef?: RefObject<HTMLInputElement>;
}

export function FileUploader({
  onFileSelect,
  children,
  accept = '*',
  multiple = false,
  isUploading = false,
  disabled = false,
  fileInputRef,
}: FileUploaderProps) {
  // Create a ref if one is not provided
  const internalRef = useRef<HTMLInputElement>(null);
  const ref = fileInputRef || internalRef;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (isUploading || disabled) return;
    onFileSelect(e.target.files);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isUploading || disabled) return;
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFileSelect(e.dataTransfer.files);
    }
  };

  const handleClick = () => {
    if (isUploading || disabled) return;
    ref.current?.click();
  };

  return (
    <div 
      className={`relative ${disabled ? 'opacity-50' : 'cursor-pointer'}`}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onClick={handleClick}
    >
      <input
        type="file"
        ref={ref}
        className="hidden"
        accept={accept}
        multiple={multiple}
        onChange={handleFileChange}
        disabled={isUploading || disabled}
      />
      {children}
    </div>
  );
}