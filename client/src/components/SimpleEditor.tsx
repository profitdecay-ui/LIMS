import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import { 
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, 
  List, ListOrdered, Table, Image, Link, FileText, Code, Heading1
} from 'lucide-react';
import './SimpleEditor.css';

interface SimpleEditorProps {
  initialContent?: string;
  onChange?: (content: string) => void;
  height?: string;
  placeholder?: string;
}

export function SimpleEditor({
  initialContent = '',
  onChange,
  height = '400px',
  placeholder = 'Nhập nội dung tại đây...'
}: SimpleEditorProps) {
  const [editableContent, setEditableContent] = useState(initialContent);

  useEffect(() => {
    setEditableContent(initialContent);
  }, [initialContent]);

  const handleContentChange = (event: React.FormEvent<HTMLDivElement>) => {
    const newContent = event.currentTarget.innerHTML;
    setEditableContent(newContent);
    
    if (onChange) {
      onChange(newContent);
    }
  };

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value || '');
  };

  const insertTable = () => {
    const tableHtml = `
      <table border="1" style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr>
            <th>Cột 1</th>
            <th>Cột 2</th>
            <th>Cột 3</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Dữ liệu 1</td>
            <td>Dữ liệu 2</td>
            <td>Dữ liệu 3</td>
          </tr>
          <tr>
            <td>Dữ liệu 4</td>
            <td>Dữ liệu 5</td>
            <td>Dữ liệu 6</td>
          </tr>
        </tbody>
      </table>
    `;
    document.execCommand('insertHTML', false, tableHtml);
  };

  const insertMathFormula = () => {
    const formula = prompt('Nhập công thức toán học (Ví dụ: "x^2 + y^2 = z^2"):');
    if (formula) {
      const formulaHtml = `<span class="math-formula" contenteditable="false">$$${formula}$$</span>`;
      document.execCommand('insertHTML', false, formulaHtml);
    }
  };

  const insertSpecialCharacter = () => {
    const specialChars = ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ', 'λ', 'π', 'σ', 'φ', 'ω', '±', '×', '÷', '≈', '≠', '≤', '≥', '∑', '∏', '∫', '√', '∞'];
    const charMenu = document.createElement('div');
    charMenu.className = 'special-char-menu';
    charMenu.style.position = 'absolute';
    charMenu.style.zIndex = '1000';
    charMenu.style.background = 'white';
    charMenu.style.border = '1px solid #ccc';
    charMenu.style.padding = '5px';
    charMenu.style.display = 'flex';
    charMenu.style.flexWrap = 'wrap';
    charMenu.style.width = '200px';
    
    specialChars.forEach(char => {
      const charButton = document.createElement('button');
      charButton.innerText = char;
      charButton.style.width = '30px';
      charButton.style.height = '30px';
      charButton.style.margin = '3px';
      charButton.style.cursor = 'pointer';
      charButton.onclick = () => {
        document.execCommand('insertText', false, char);
        document.body.removeChild(charMenu);
      };
      charMenu.appendChild(charButton);
    });
    
    document.body.appendChild(charMenu);
    
    // Position near toolbar
    const toolbar = document.querySelector('.editor-toolbar');
    if (toolbar) {
      const rect = toolbar.getBoundingClientRect();
      charMenu.style.top = `${rect.bottom + window.scrollY}px`;
      charMenu.style.left = `${rect.left + window.scrollX}px`;
    }
    
    // Remove when clicking elsewhere
    document.addEventListener('click', function closeMenu(e: MouseEvent) {
      if (!charMenu.contains(e.target as Node)) {
        if (document.body.contains(charMenu)) {
          document.body.removeChild(charMenu);
        }
        document.removeEventListener('click', closeMenu);
      }
    });
  };

  return (
    <div className="editor-container">
      <div className="editor-toolbar">
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={() => execCommand('bold')}
          className="toolbar-button"
        >
          <Bold size={16} />
        </Button>
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={() => execCommand('italic')}
          className="toolbar-button"
        >
          <Italic size={16} />
        </Button>
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={() => execCommand('underline')}
          className="toolbar-button"
        >
          <Underline size={16} />
        </Button>
        <span className="toolbar-divider">|</span>
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={() => execCommand('formatBlock', '<h1>')}
          className="toolbar-button"
        >
          <Heading1 size={16} />
        </Button>
        <span className="toolbar-divider">|</span>
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={() => execCommand('justifyLeft')}
          className="toolbar-button"
        >
          <AlignLeft size={16} />
        </Button>
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={() => execCommand('justifyCenter')}
          className="toolbar-button"
        >
          <AlignCenter size={16} />
        </Button>
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={() => execCommand('justifyRight')}
          className="toolbar-button"
        >
          <AlignRight size={16} />
        </Button>
        <span className="toolbar-divider">|</span>
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={() => execCommand('insertUnorderedList')}
          className="toolbar-button"
        >
          <List size={16} />
        </Button>
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={() => execCommand('insertOrderedList')}
          className="toolbar-button"
        >
          <ListOrdered size={16} />
        </Button>
        <span className="toolbar-divider">|</span>
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={insertTable}
          className="toolbar-button"
        >
          <Table size={16} />
        </Button>
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={() => {
            const url = prompt('Nhập URL:');
            if (url) execCommand('createLink', url);
          }}
          className="toolbar-button"
        >
          <Link size={16} />
        </Button>
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={insertMathFormula}
          className="toolbar-button"
        >
          <FileText size={16} />
        </Button>
        <Button 
          type="button" 
          variant="ghost" 
          size="sm" 
          onClick={insertSpecialCharacter}
          className="toolbar-button"
        >
          <Code size={16} />
        </Button>
      </div>
      
      <div
        className="editor-content"
        contentEditable
        dangerouslySetInnerHTML={{ __html: editableContent }}
        onInput={handleContentChange}
        style={{ 
          height, 
          minHeight: '200px',
          padding: '10px',
          border: '1px solid #ccc',
          borderRadius: '4px',
          backgroundColor: 'white',
          overflowY: 'auto'
        }}
        data-placeholder={placeholder}
      />
    </div>
  );
}

export default SimpleEditor;