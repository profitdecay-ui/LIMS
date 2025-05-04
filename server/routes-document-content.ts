/**
 * Routes for document content extraction
 */
import { Express, Request, Response } from 'express';
import { isAuthenticated } from './middleware';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';

// Định nghĩa tạm IStorage interface để tránh lỗi
interface IStorage {
  getStandard: (id: number) => Promise<any>;
  getStandardDocument: (id: number) => Promise<any>;
  getDB: () => any;
}

// Import modules with dynamic imports for ESM compatibility
let pdfParse: any = null;
let mammoth: any = null;
let textract: any = null;

// Use dynamic imports to properly load CommonJS modules in ESM environment
const importModule = async (moduleName: string) => {
  try {
    return await import(moduleName);
  } catch (error) {
    console.log(`${moduleName} module not available`);
    return null;
  }
};

// Initialize modules asynchronously
const initModules = async () => {
  pdfParse = await importModule('pdf-parse');
  mammoth = await importModule('mammoth');
  textract = await importModule('textract');
  
  if (pdfParse) console.log('pdf-parse module loaded successfully');
  if (mammoth) console.log('mammoth module loaded successfully');
  if (textract) console.log('textract module loaded successfully');
};

// Call initialization
initModules().catch(err => console.error('Error initializing document modules:', err));

const readFile = promisify(fs.readFile);

export function registerDocumentContentRoutes(app: Express, storage: IStorage) {
  // Endpoint để lấy nội dung tài liệu
  app.get('/api/documents/content/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      if (isNaN(documentId)) {
        return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
      }

      // Lấy thông tin tài liệu từ database
      const document = await storage.getStandardDocument(documentId);
      if (!document) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy tài liệu' });
      }

      // Kiểm tra xem file có tồn tại không
      const filePath = document.filePath || '';
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, message: 'File không tồn tại trên server' });
      }

      // Trích xuất nội dung theo định dạng file
      const fileType = document.fileType || path.extname(filePath).toLowerCase();
      let content = '';

      if (fileType.includes('pdf')) {
        // Xử lý file PDF
        if (pdfParse) {
          try {
            const dataBuffer = await readFile(filePath);
            const pdfData = await pdfParse(dataBuffer);
            content = pdfData.text || 'Không thể trích xuất nội dung từ PDF này';
          } catch (error) {
            console.error('Lỗi trích xuất nội dung PDF:', error);
            content = 'Lỗi khi trích xuất nội dung từ PDF này';
          }
        } else {
          content = 'Module pdf-parse không khả dụng. Không thể trích xuất nội dung PDF.';
        }
      } else if (fileType.includes('docx')) {
        // Xử lý file DOCX
        if (mammoth) {
          try {
            const result = await mammoth.extractRawText({ path: filePath });
            content = result.value || 'Không thể trích xuất nội dung từ DOCX này';
          } catch (error) {
            console.error('Lỗi trích xuất nội dung DOCX:', error);
            content = 'Lỗi khi trích xuất nội dung từ DOCX này';
          }
        } else {
          content = 'Module mammoth không khả dụng. Không thể trích xuất nội dung DOCX.';
        }
      } else if (fileType.includes('doc') && !fileType.includes('docx')) {
        // Xử lý file DOC cũ
        if (textract) {
          try {
            await new Promise<void>((resolve, reject) => {
              textract.fromFileWithPath(filePath, { preserveLineBreaks: true }, (error: any, text: any) => {
                if (error) {
                  reject(error);
                } else {
                  content = text || 'Không thể trích xuất nội dung từ DOC này';
                  resolve();
                }
              });
            });
          } catch (error) {
            console.error('Lỗi trích xuất nội dung DOC:', error);
            content = 'Lỗi khi trích xuất nội dung từ DOC này';
          }
        } else {
          content = 'Module textract không khả dụng. Không thể trích xuất nội dung DOC.';
        }
      } else {
        return res.status(400).json({ success: false, message: 'Định dạng file không được hỗ trợ' });
      }

      // Format nội dung với HTML cơ bản để hiển thị đẹp hơn
      const formattedContent = formatContent(content);

      // Trả về nội dung đã trích xuất
      res.json({
        success: true,
        fileName: document.fileName || path.basename(filePath),
        fileType: fileType,
        content: formattedContent
      });
    } catch (error) {
      console.error('Error extracting document content:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi trích xuất nội dung tài liệu' });
    }
  });

  // Endpoint để xem file trực tiếp
  app.get('/api/documents/direct-view/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      if (isNaN(documentId)) {
        return res.status(400).send('ID không hợp lệ');
      }

      // Lấy thông tin tài liệu từ database
      const document = await storage.getStandardDocument(documentId);
      if (!document) {
        return res.status(404).send('Không tìm thấy tài liệu');
      }

      // Kiểm tra xem file có tồn tại không
      const filePath = document.filePath || '';
      if (!fs.existsSync(filePath)) {
        return res.status(404).send('File không tồn tại trên server');
      }

      // Đọc file và gửi về client
      const fileType = document.fileType || path.extname(filePath).toLowerCase();
      
      // Xử lý phù hợp với loại file
      if (fileType.includes('pdf')) {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${document.fileName}"`);
        fs.createReadStream(filePath).pipe(res);
      } else {
        // Đối với các file khác, chỉ cho phép tải xuống
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename="${document.fileName}"`);
        fs.createReadStream(filePath).pipe(res);
      }
    } catch (error) {
      console.error('Error viewing document:', error);
      res.status(500).send('Lỗi khi xem tài liệu');
    }
  });

  // Endpoint để tải xuống file
  app.get('/api/documents/download/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      if (isNaN(documentId)) {
        return res.status(400).send('ID không hợp lệ');
      }

      // Lấy thông tin tài liệu từ database
      const document = await storage.getStandardDocument(documentId);
      if (!document) {
        return res.status(404).send('Không tìm thấy tài liệu');
      }

      // Kiểm tra xem file có tồn tại không
      const filePath = document.filePath || '';
      if (!fs.existsSync(filePath)) {
        return res.status(404).send('File không tồn tại trên server');
      }

      // Thiết lập headers để tải xuống file
      res.setHeader('Content-Type', document.fileType || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${document.fileName}"`);
      
      // Gửi file về client
      fs.createReadStream(filePath).pipe(res);
    } catch (error) {
      console.error('Error downloading document:', error);
      res.status(500).send('Lỗi khi tải xuống tài liệu');
    }
  });
}

/**
 * Định dạng nội dung văn bản thành HTML cơ bản
 */
function formatContent(text: string): string {
  if (!text) return '';

  // Thay thế xuống dòng bằng thẻ paragraph
  let formatted = text
    .split('\n\n')
    .map(para => para.trim())
    .filter(para => para.length > 0)
    .map(para => `<p>${para}</p>`)
    .join('');

  // Tìm và định dạng các tiêu đề dựa trên mẫu thông thường
  formatted = formatted.replace(/<p>([A-Z0-9\s]{3,}):?<\/p>/g, '<h3>$1</h3>');
  
  // Xử lý danh sách
  formatted = formatted.replace(/<p>(\s*[\-\*•]\s+[^<]+)<\/p>/g, '<ul><li>$1</li></ul>');
  formatted = formatted.replace(/<\/ul>\s*<ul>/g, '');
  
  // Xử lý danh sách số
  formatted = formatted.replace(/<p>(\s*\d+\.\s+[^<]+)<\/p>/g, '<ol><li>$1</li></ol>');
  formatted = formatted.replace(/<\/ol>\s*<ol>/g, '');

  // Xử lý các từ khóa quan trọng
  const keywords = ['DEFINITION', 'IDENTIFICATION', 'TESTS', 'ASSAY', 'CONTENT', 'STORAGE', 
    'IMPURITIES', 'LABELLING', 'METHOD', 'RESULT', 'CONCLUSION'];
  
  keywords.forEach(keyword => {
    formatted = formatted.replace(
      new RegExp(`<p>(${keyword})([\\s\\:]+)`, 'g'), 
      `<p><strong>$1</strong>$2`
    );
  });

  return formatted;
}