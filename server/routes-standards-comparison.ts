import { Express, Request, Response } from 'express';
import { Database } from 'better-sqlite3';
import { db, sqlite } from './db-sqlite';
import { formatDate } from '../client/src/lib/utils';
import { isAuthenticated, allowPublicAccess } from './middleware';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import mammoth from 'mammoth';
// Use dynamic import for pdf-parse
import('pdf-parse').then(module => {
    pdfParse = module.default;
}).catch(err => {
    console.warn('Warning: pdf-parse module could not be loaded:', err.message);
});

// Provide a fallback implementation
let pdfParse: any = async () => ({ text: 'PDF extraction unavailable' });
import * as diff from 'diff';

// Định nghĩa các thư mục cho files
// Sử dụng import.meta.url thay cho __dirname vì chúng ta đang sử dụng ESM
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const UPLOAD_DIR = path.join(__dirname, '../uploads');
const TEMP_DIR = path.join(__dirname, '../uploads/temp');

// Đảm bảo thư mục tồn tại
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// Cấu hình multer cho upload file
const storage = multer.diskStorage({
    destination: function(req, file, cb) {
        cb(null, TEMP_DIR);
    },
    filename: function(req, file, cb) {
        const fileExt = path.extname(file.originalname);
        const fileName = `${uuidv4()}-${Date.now()}${fileExt}`;
        cb(null, fileName);
    }
});

const fileFilter = (req, file, cb) => {
    // Chỉ chấp nhận các loại file văn bản
    const allowedTypes = ['.doc', '.docx', '.pdf'];
    const ext = path.extname(file.originalname).toLowerCase();
    
    if (allowedTypes.includes(ext)) {
        cb(null, true);
    } else {
        cb(new Error('Loại file không được hỗ trợ. Chỉ chấp nhận .doc, .docx, và .pdf'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024 // Giới hạn 10MB
    }
});

// Hàm trích xuất nội dung từ file
async function extractContent(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    let content = '';
    
    try {
        if (ext === '.pdf') {
            const dataBuffer = fs.readFileSync(filePath);
            const data = await pdfParse(dataBuffer);
            content = data.text;
        } else if (ext === '.docx' || ext === '.doc') {
            const result = await mammoth.extractRawText({ path: filePath });
            content = result.value;
        }
        
        return content;
    } catch (error) {
        console.error(`Lỗi khi trích xuất nội dung file: ${error.message}`);
        throw error;
    }
}

// Hàm chuẩn hóa nội dung
function normalizeContent(content) {
    // Loại bỏ khoảng trắng thừa và các ký tự điều khiển
    let normalized = content.replace(/\s+/g, ' ').trim();
    
    // Xử lý các định dạng tiêu đề thông thường
    normalized = normalized.replace(/([0-9]+\.)\s*([A-Za-z])/g, '\n$1 $2');
    
    // Phân đoạn văn bản theo đoạn
    const paragraphs = normalized.split('\n').filter(p => p.trim().length > 0);
    
    return paragraphs;
}

// Hàm phân tích cấu trúc
function parseStructure(content) {
    const structure = [];
    const lines = content.split('\n');
    
    // Regex cho các tiêu đề thông thường trong tiêu chuẩn
    const sectionRegex = /^([0-9]+)\.\s*(.*)/;
    const subSectionRegex = /^([0-9]+\.[0-9]+)\s*(.*)/;
    
    let currentSection = null;
    
    for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine) continue;
        
        // Kiểm tra nếu là tiêu đề section
        const sectionMatch = trimmedLine.match(sectionRegex);
        if (sectionMatch && !trimmedLine.match(subSectionRegex)) {
            currentSection = {
                type: 'section',
                number: sectionMatch[1],
                title: sectionMatch[2],
                content: '',
                subSections: []
            };
            structure.push(currentSection);
            continue;
        }
        
        // Kiểm tra nếu là tiêu đề subsection
        const subSectionMatch = trimmedLine.match(subSectionRegex);
        if (subSectionMatch && currentSection) {
            const subSection = {
                type: 'subsection',
                number: subSectionMatch[1],
                title: subSectionMatch[2],
                content: ''
            };
            currentSection.subSections.push(subSection);
            continue;
        }
        
        // Nếu không phải tiêu đề, thêm vào nội dung của section/subsection gần nhất
        if (currentSection) {
            if (currentSection.subSections.length > 0) {
                const lastSubSection = currentSection.subSections[currentSection.subSections.length - 1];
                lastSubSection.content += trimmedLine + ' ';
            } else {
                currentSection.content += trimmedLine + ' ';
            }
        }
    }
    
    return structure;
}

// Hàm so sánh nội dung
function compareContents(content1, content2) {
    // So sánh toàn bộ văn bản
    const textDiff = diff.diffWords(content1, content2);
    
    // So sánh từng dòng
    const lines1 = content1.split('\n');
    const lines2 = content2.split('\n');
    const lineDiff = diff.diffLines(content1, content2);
    
    // Phân tích cấu trúc để so sánh từng phần
    const structure1 = parseStructure(content1);
    const structure2 = parseStructure(content2);
    
    // So sánh cấu trúc
    const structureChanges = [];
    
    // Đếm số lượng thay đổi
    const changes = {
        added: textDiff.filter(d => d.added).reduce((sum, d) => sum + d.value.length, 0),
        removed: textDiff.filter(d => d.removed).reduce((sum, d) => sum + d.value.length, 0),
        total: content1.length + content2.length,
        sections: {
            added: structure2.length - structure1.length > 0 ? structure2.length - structure1.length : 0,
            removed: structure1.length - structure2.length > 0 ? structure1.length - structure2.length : 0,
            modified: 0
        }
    };
    
    return {
        textDiff,
        lineDiff,
        changes,
        structure1,
        structure2,
        structureChanges
    };
}

export function registerStandardsComparisonRoutes(app: Express) {
  /**
   * API endpoint for unified standards comparison
   */
  app.get('/api/standards/unified-comparison', isAuthenticated, async (req: Request, res: Response) => {
    try {
      // This is a minimal endpoint returning success status
      // Actual data is loaded through other API endpoints in the client
      res.json({
        success: true,
        message: 'Unified comparison API ready'
      });
    } catch (error: any) {
      console.error('Error in unified comparison API:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi xử lý yêu cầu so sánh'
      });
    }
  });

  /**
   * Upload a standard document for comparison
   */
  app.post('/api/standards/upload-for-comparison', isAuthenticated, upload.single('document'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Không có file nào được tải lên'
        });
      }

      const { code, version, standardId } = req.body;
      
      if (!code || !version) {
        // Xóa file tạm nếu thông tin không đầy đủ
        if (req.file.path && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        
        return res.status(400).json({
          success: false,
          message: 'Vui lòng cung cấp mã và phiên bản tiêu chuẩn'
        });
      }

      // Trích xuất nội dung file
      const content = await extractContent(req.file.path);
      
      // Chuẩn hóa nội dung
      const normalizedContent = normalizeContent(content).join('\n');
      
      // Phân tích cấu trúc
      const structure = parseStructure(normalizedContent);
      
      // Tạo thư mục lưu trữ chính thức nếu cần
      const standardDir = path.join(UPLOAD_DIR, 'standards', code);
      if (!fs.existsSync(standardDir)) {
        fs.mkdirSync(standardDir, { recursive: true });
      }
      
      // Di chuyển file từ thư mục tạm sang thư mục lưu trữ chính thức
      const fileExt = path.extname(req.file.originalname);
      const finalFileName = `${code}-${version}${fileExt}`;
      const finalFilePath = path.join(standardDir, finalFileName);
      
      fs.copyFileSync(req.file.path, finalFilePath);
      fs.unlinkSync(req.file.path); // Xóa file tạm
      
      // Lưu thông tin vào database nếu standard ID đã có sẵn
      if (standardId) {
        const standard = db.prepare(`
          SELECT * FROM standards WHERE id = ?
        `).get(standardId);
        
        if (!standard) {
          return res.status(404).json({
            success: false,
            message: 'Không tìm thấy tiêu chuẩn với ID cung cấp'
          });
        }
        
        // Kiểm tra xem đã có document cho standard này chưa
        const existingDoc = db.prepare(`
          SELECT * FROM standard_documents 
          WHERE code = ? AND version = ?
        `).get(code, version);
        
        if (existingDoc) {
          // Cập nhật document hiện có
          db.prepare(`
            UPDATE standard_documents 
            SET file_path = ?, file_name = ?, file_size = ?, file_type = ?, content_text = ?
            WHERE code = ? AND version = ?
          `).run(
            finalFilePath,
            req.file.originalname,
            req.file.size,
            req.file.mimetype,
            normalizedContent,
            code, 
            version
          );
        } else {
          // Thêm document mới
          db.prepare(`
            INSERT INTO standard_documents 
            (code, version, name, file_path, file_name, file_size, file_type, uploaded_at, content_text)
            VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), ?)
          `).run(
            code,
            version,
            standard.name || '',
            finalFilePath,
            req.file.originalname,
            req.file.size,
            req.file.mimetype,
            normalizedContent
          );
        }
      }
      
      res.json({
        success: true,
        message: 'File đã được tải lên thành công',
        fileInfo: {
          originalName: req.file.originalname,
          fileName: finalFileName,
          filePath: finalFilePath,
          fileSize: req.file.size,
          fileType: req.file.mimetype
        },
        content: {
          length: normalizedContent.length,
          preview: normalizedContent.substring(0, 200) + '...',
          structure: structure
        }
      });
    } catch (error: any) {
      console.error('Error uploading standard document:', error);
      
      // Xóa file tạm nếu có lỗi
      if (req.file && req.file.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi tải lên tài liệu tiêu chuẩn'
      });
    }
  });
  
  /**
   * Compare two document files directly
   */
  app.post('/api/standards/compare-documents', isAuthenticated, upload.array('documents', 2), async (req: Request, res: Response) => {
    try {
      const files = req.files as Express.Multer.File[];
      
      if (!files || files.length !== 2) {
        return res.status(400).json({
          success: false,
          message: 'Phải tải lên đúng 2 file để so sánh'
        });
      }
      
      // Trích xuất nội dung từ các file
      const content1 = await extractContent(files[0].path);
      const content2 = await extractContent(files[1].path);
      
      // Chuẩn hóa nội dung
      const normalizedContent1 = normalizeContent(content1).join('\n');
      const normalizedContent2 = normalizeContent(content2).join('\n');
      
      // So sánh nội dung
      const comparisonResult = compareContents(normalizedContent1, normalizedContent2);
      
      // Xóa các file tạm sau khi xử lý xong
      files.forEach(file => {
        if (file.path && fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
      
      res.json({
        success: true,
        comparison: comparisonResult,
        files: [
          {
            fileName: files[0].originalname,
            fileSize: files[0].size,
            fileType: files[0].mimetype
          },
          {
            fileName: files[1].originalname,
            fileSize: files[1].size,
            fileType: files[1].mimetype
          }
        ],
        summary: {
          totalChanges: comparisonResult.changes.added + comparisonResult.changes.removed,
          addedContent: comparisonResult.changes.added,
          removedContent: comparisonResult.changes.removed,
          sectionsAdded: comparisonResult.changes.sections.added,
          sectionsRemoved: comparisonResult.changes.sections.removed
        }
      });
    } catch (error: any) {
      console.error('Error comparing documents:', error);
      
      // Xóa các file tạm nếu có lỗi
      if (req.files) {
        const files = req.files as Express.Multer.File[];
        files.forEach(file => {
          if (file.path && fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        });
      }
      
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi so sánh tài liệu'
      });
    }
  });

  /**
   * Get comparison data for standards by product
   */
  app.get('/api/standards/product/:productId/comparison', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const productId = parseInt(req.params.productId);
      if (isNaN(productId)) {
        return res.status(400).json({ success: false, message: 'Mã sản phẩm không hợp lệ' });
      }

      // Get product info
      const product = db.prepare(`
        SELECT * FROM products WHERE id = ?
      `).get(productId);

      if (!product) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
      }

      // Get all standards for this product
      const standards = db.prepare(`
        SELECT id, code, name, version, product_id as productId, status, 
               created_at as createdAt, details, requirements, effective_date as effectiveDate, 
               expiry_date as expiryDate, description
        FROM standards
        WHERE product_id = ?
        ORDER BY created_at DESC
      `).all(productId);

      // Get documents associated with each standard
      const standardsWithDocuments = standards.map((standard: any) => {
        const documents = db.prepare(`
          SELECT id, code, name, version, file_name as fileName, file_size as fileSize, 
                 file_type as fileType, uploaded_at as uploadedAt
          FROM standard_documents
          WHERE code = ? AND version = ?
        `).all(standard.code, standard.version);

        return {
          ...standard,
          documents
        };
      });

      res.json({
        success: true,
        product,
        standards: standardsWithDocuments,
        comparisonAvailable: standards.length >= 2
      });
    } catch (error: any) {
      console.error('Error fetching standards comparison data:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi lấy dữ liệu so sánh tiêu chuẩn'
      });
    }
  });

  /**
   * Generate a comparison report
   */
  app.get('/api/standards/comparison-report', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { standard1Id, standard2Id, format = 'html' } = req.query;
      
      if (!standard1Id || !standard2Id) {
        return res.status(400).json({
          success: false,
          message: 'Phải cung cấp ID của hai tiêu chuẩn để so sánh'
        });
      }
      
      // Lấy thông tin tiêu chuẩn và tài liệu
      const standard1 = db.prepare(`
        SELECT s.*, d.content_text, d.file_path, d.file_name
        FROM standards s
        LEFT JOIN standard_documents d ON s.code = d.code AND s.version = d.version
        WHERE s.id = ?
      `).get(standard1Id);
      
      const standard2 = db.prepare(`
        SELECT s.*, d.content_text, d.file_path, d.file_name
        FROM standards s
        LEFT JOIN standard_documents d ON s.code = d.code AND s.version = d.version
        WHERE s.id = ?
      `).get(standard2Id);
      
      if (!standard1 || !standard2) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy một hoặc cả hai tiêu chuẩn'
        });
      }
      
      // Trích xuất nội dung nếu chưa có
      let content1 = standard1.content_text;
      let content2 = standard2.content_text;
      
      if (!content1 && standard1.file_path) {
        content1 = await extractContent(standard1.file_path);
      }
      
      if (!content2 && standard2.file_path) {
        content2 = await extractContent(standard2.file_path);
      }
      
      if (!content1 || !content2) {
        return res.status(404).json({
          success: false,
          message: 'Không có nội dung để so sánh'
        });
      }
      
      // Chuẩn hóa nội dung
      const normalizedContent1 = normalizeContent(content1).join('\n');
      const normalizedContent2 = normalizeContent(content2).join('\n');
      
      // So sánh nội dung
      const comparisonResult = compareContents(normalizedContent1, normalizedContent2);
      
      // Tạo báo cáo theo định dạng yêu cầu
      if (format === 'html') {
        // Tạo báo cáo HTML
        const htmlReport = `
        <!DOCTYPE html>
        <html lang="vi">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Báo cáo so sánh tiêu chuẩn</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              max-width: 1200px;
              margin: 0 auto;
              padding: 20px;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              border-bottom: 1px solid #ddd;
              padding-bottom: 20px;
            }
            .comparison-info {
              display: flex;
              justify-content: space-between;
              margin-bottom: 20px;
            }
            .standard-info {
              flex: 1;
              padding: 15px;
              border: 1px solid #eee;
              border-radius: 5px;
              margin: 0 10px;
            }
            .summary {
              background-color: #f9f9f9;
              padding: 15px;
              margin-bottom: 20px;
              border-radius: 5px;
            }
            .diff-section {
              margin-bottom: 30px;
              padding: 15px;
              border: 1px solid #eee;
              border-radius: 5px;
            }
            .diff-title {
              font-weight: bold;
              margin-bottom: 10px;
              padding-bottom: 5px;
              border-bottom: 1px solid #eee;
            }
            .diff-content {
              display: flex;
              flex-direction: column;
            }
            .diff-old {
              background-color: #ffecec;
              padding: 10px;
              margin-bottom: 10px;
              border-left: 3px solid #f88;
            }
            .diff-new {
              background-color: #eaffea;
              padding: 10px;
              border-left: 3px solid #8f8;
            }
            .stats {
              display: flex;
              justify-content: space-around;
              text-align: center;
              margin: 20px 0;
            }
            .stat-item {
              flex: 1;
              padding: 10px;
              border-right: 1px solid #eee;
            }
            .stat-item:last-child {
              border-right: none;
            }
            .stat-value {
              font-size: 24px;
              font-weight: bold;
              display: block;
            }
            .stat-label {
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Báo cáo so sánh tiêu chuẩn</h1>
            <p>Ngày tạo: ${new Date().toLocaleDateString('vi-VN')}</p>
          </div>
          
          <div class="comparison-info">
            <div class="standard-info">
              <h3>${standard1.name || standard1.code}</h3>
              <p>Mã: ${standard1.code}</p>
              <p>Phiên bản: ${standard1.version}</p>
              <p>Ngày tạo: ${formatDate(standard1.createdAt)}</p>
              <p>Tệp: ${standard1.file_name || 'N/A'}</p>
            </div>
            
            <div class="standard-info">
              <h3>${standard2.name || standard2.code}</h3>
              <p>Mã: ${standard2.code}</p>
              <p>Phiên bản: ${standard2.version}</p>
              <p>Ngày tạo: ${formatDate(standard2.createdAt)}</p>
              <p>Tệp: ${standard2.file_name || 'N/A'}</p>
            </div>
          </div>
          
          <div class="summary">
            <h2>Tóm tắt thay đổi</h2>
            
            <div class="stats">
              <div class="stat-item">
                <span class="stat-value">${comparisonResult.changes.added + comparisonResult.changes.removed}</span>
                <span class="stat-label">Tổng số thay đổi</span>
              </div>
              <div class="stat-item">
                <span class="stat-value" style="color: green;">+${comparisonResult.changes.added}</span>
                <span class="stat-label">Nội dung thêm mới</span>
              </div>
              <div class="stat-item">
                <span class="stat-value" style="color: red;">-${comparisonResult.changes.removed}</span>
                <span class="stat-label">Nội dung bị xóa</span>
              </div>
              <div class="stat-item">
                <span class="stat-value">${comparisonResult.changes.sections.added + comparisonResult.changes.sections.removed}</span>
                <span class="stat-label">Phần thay đổi</span>
              </div>
            </div>
          </div>
          
          <h2>Chi tiết thay đổi</h2>
          
          <div class="diff-details">
            ${comparisonResult.structure1.map((section, index) => {
              const section2 = comparisonResult.structure2[index];
              if (!section2) return `
                <div class="diff-section">
                  <div class="diff-title">${section.number}. ${section.title}</div>
                  <div class="diff-content">
                    <div class="diff-old">${section.content}</div>
                    <div class="diff-new">Đã xóa trong phiên bản mới</div>
                  </div>
                </div>
              `;
              
              if (section.number !== section2.number || section.title !== section2.title) {
                return `
                  <div class="diff-section">
                    <div class="diff-title">Thay đổi: ${section.number}. ${section.title} -> ${section2.number}. ${section2.title}</div>
                    <div class="diff-content">
                      <div class="diff-old">${section.content}</div>
                      <div class="diff-new">${section2.content}</div>
                    </div>
                  </div>
                `;
              }
              
              if (section.content !== section2.content) {
                return `
                  <div class="diff-section">
                    <div class="diff-title">${section.number}. ${section.title}</div>
                    <div class="diff-content">
                      <div class="diff-old">${section.content}</div>
                      <div class="diff-new">${section2.content}</div>
                    </div>
                  </div>
                `;
              }
              
              return '';
            }).join('')}
            
            ${comparisonResult.structure2.slice(comparisonResult.structure1.length).map(section => `
              <div class="diff-section">
                <div class="diff-title">${section.number}. ${section.title}</div>
                <div class="diff-content">
                  <div class="diff-old">Phần mới thêm</div>
                  <div class="diff-new">${section.content}</div>
                </div>
              </div>
            `).join('')}
          </div>
          
          <div class="footer" style="margin-top: 50px; text-align: center; color: #666; font-size: 14px;">
            <p>Báo cáo này được tạo tự động bởi hệ thống LIMS</p>
          </div>
        </body>
        </html>
        `;
        
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Content-Disposition', `attachment; filename="comparison-report-${standard1.version}-${standard2.version}.html"`);
        return res.send(htmlReport);
      }
      
      // Mặc định trả về định dạng JSON
      res.json({
        success: true,
        standard1,
        standard2,
        comparison: comparisonResult,
        summary: {
          totalChanges: comparisonResult.changes.added + comparisonResult.changes.removed,
          addedContent: comparisonResult.changes.added,
          removedContent: comparisonResult.changes.removed,
          sectionsAdded: comparisonResult.changes.sections.added,
          sectionsRemoved: comparisonResult.changes.sections.removed
        }
      });
    } catch (error: any) {
      console.error('Error generating comparison report:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi tạo báo cáo so sánh'
      });
    }
  });

  /**
   * Compare two specific standards
   */
  app.get('/api/standards/compare', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { standard1Id, standard2Id } = req.query;
      
      if (!standard1Id || !standard2Id) {
        return res.status(400).json({ 
          success: false, 
          message: 'Phải cung cấp ID của hai tiêu chuẩn để so sánh' 
        });
      }

      // Get standard 1
      const standard1 = db.prepare(`
        SELECT id, code, name, version, product_id as productId, status, 
               created_at as createdAt, details, requirements, effective_date as effectiveDate, 
               expiry_date as expiryDate, description
        FROM standards
        WHERE id = ?
      `).get(standard1Id);

      // Get standard 2
      const standard2 = db.prepare(`
        SELECT id, code, name, version, product_id as productId, status, 
               created_at as createdAt, details, requirements, effective_date as effectiveDate, 
               expiry_date as expiryDate, description
        FROM standards
        WHERE id = ?
      `).get(standard2Id);

      if (!standard1 || !standard2) {
        return res.status(404).json({ 
          success: false, 
          message: 'Không tìm thấy một hoặc cả hai tiêu chuẩn đã chọn' 
        });
      }

      // Get associated documents
      const documents1 = db.prepare(`
        SELECT id, code, name, version, file_name as fileName, file_size as fileSize, 
               file_type as fileType, uploaded_at as uploadedAt
        FROM standard_documents
        WHERE code = ? AND version = ?
      `).all(standard1.code, standard1.version);

      const documents2 = db.prepare(`
        SELECT id, code, name, version, file_name as fileName, file_size as fileSize, 
               file_type as fileType, uploaded_at as uploadedAt
        FROM standard_documents
        WHERE code = ? AND version = ?
      `).all(standard2.code, standard2.version);

      // Add documents to the standards
      standard1.documents = documents1;
      standard2.documents = documents2;

      // Get product info
      let product = null;
      if (standard1.productId) {
        product = db.prepare(`
          SELECT * FROM products WHERE id = ?
        `).get(standard1.productId);
      }

      // Simple diff analysis (can be enhanced later)
      const comparisonResults = {
        requirementsChanged: standard1.requirements !== standard2.requirements,
        detailsChanged: standard1.details !== standard2.details,
        statusChanged: standard1.status !== standard2.status,
        effectiveDateChanged: standard1.effectiveDate !== standard2.effectiveDate,
        expiryDateChanged: standard1.expiryDate !== standard2.expiryDate,
        descriptionChanged: standard1.description !== standard2.description
      };

      res.json({
        success: true,
        product,
        standard1,
        standard2,
        comparisonResults
      });
    } catch (error: any) {
      console.error('Error comparing standards:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi so sánh tiêu chuẩn'
      });
    }
  });
  
  /**
   * Generate a report for standards comparison
   */
  app.get('/api/standards/comparison-report', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { standard1Id, standard2Id, format = 'html' } = req.query;
      
      if (!standard1Id || !standard2Id) {
        return res.status(400).json({ 
          success: false, 
          message: 'Phải cung cấp ID của hai tiêu chuẩn để tạo báo cáo so sánh' 
        });
      }

      // Get standard 1 & 2 (similar queries as above)
      const standard1 = db.prepare(`
        SELECT id, code, name, version, product_id as productId, status, 
               created_at as createdAt, details, requirements, effective_date as effectiveDate, 
               expiry_date as expiryDate, description
        FROM standards
        WHERE id = ?
      `).get(standard1Id);

      const standard2 = db.prepare(`
        SELECT id, code, name, version, product_id as productId, status, 
               created_at as createdAt, details, requirements, effective_date as effectiveDate, 
               expiry_date as expiryDate, description
        FROM standards
        WHERE id = ?
      `).get(standard2Id);

      if (!standard1 || !standard2) {
        return res.status(404).json({ 
          success: false, 
          message: 'Không tìm thấy một hoặc cả hai tiêu chuẩn đã chọn' 
        });
      }

      // Get product info
      let productName = 'Unknown';
      if (standard1.productId) {
        const product = db.prepare(`
          SELECT name FROM products WHERE id = ?
        `).get(standard1.productId);
        if (product) {
          productName = product.name;
        }
      }

      // Generate report based on format
      if (format === 'html') {
        // Generate HTML report
        const reportHtml = `
          <!DOCTYPE html>
          <html lang="vi">
          <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Báo Cáo So Sánh Tiêu Chuẩn - ${standard1.code}</title>
              <style>
                  body { font-family: Arial, sans-serif; margin: 0; padding: 20px; color: #333; }
                  .header { text-align: center; margin-bottom: 30px; }
                  .report-title { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
                  .report-subtitle { font-size: 16px; color: #666; }
                  .comparison-section { margin-bottom: 20px; }
                  .section-title { font-size: 18px; margin-bottom: 10px; border-bottom: 1px solid #eee; padding-bottom: 5px; }
                  .comparison-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                  .comparison-table th, .comparison-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                  .comparison-table th { background-color: #f5f5f5; }
                  .highlight-change { background-color: #fff9c4; }
                  .footer { margin-top: 40px; font-size: 12px; color: #666; text-align: center; }
              </style>
          </head>
          <body>
              <div class="header">
                  <div class="report-title">Báo Cáo So Sánh Tiêu Chuẩn</div>
                  <div class="report-subtitle">${productName} - ${standard1.code}</div>
                  <div class="report-subtitle">Ngày tạo báo cáo: ${new Date().toLocaleDateString('vi-VN')}</div>
              </div>
              
              <div class="comparison-section">
                  <h2 class="section-title">Thông tin cơ bản</h2>
                  <table class="comparison-table">
                      <tr>
                          <th style="width: 20%">Thuộc tính</th>
                          <th>Phiên bản ${standard1.version}</th>
                          <th>Phiên bản ${standard2.version}</th>
                      </tr>
                      <tr>
                          <td>Mã tiêu chuẩn</td>
                          <td>${standard1.code}</td>
                          <td>${standard2.code}</td>
                      </tr>
                      <tr>
                          <td>Tên tiêu chuẩn</td>
                          <td>${standard1.name}</td>
                          <td>${standard2.name}</td>
                      </tr>
                      <tr class="${standard1.status !== standard2.status ? 'highlight-change' : ''}">
                          <td>Trạng thái</td>
                          <td>${standard1.status}</td>
                          <td>${standard2.status}</td>
                      </tr>
                      <tr class="${standard1.effectiveDate !== standard2.effectiveDate ? 'highlight-change' : ''}">
                          <td>Ngày hiệu lực</td>
                          <td>${standard1.effectiveDate || 'N/A'}</td>
                          <td>${standard2.effectiveDate || 'N/A'}</td>
                      </tr>
                      <tr class="${standard1.expiryDate !== standard2.expiryDate ? 'highlight-change' : ''}">
                          <td>Ngày hết hạn</td>
                          <td>${standard1.expiryDate || 'N/A'}</td>
                          <td>${standard2.expiryDate || 'N/A'}</td>
                      </tr>
                      <tr>
                          <td>Ngày tạo</td>
                          <td>${new Date(standard1.createdAt).toLocaleDateString('vi-VN')}</td>
                          <td>${new Date(standard2.createdAt).toLocaleDateString('vi-VN')}</td>
                      </tr>
                  </table>
              </div>
              
              <div class="comparison-section">
                  <h2 class="section-title">Mô tả</h2>
                  <table class="comparison-table">
                      <tr>
                          <th>Phiên bản ${standard1.version}</th>
                          <th>Phiên bản ${standard2.version}</th>
                      </tr>
                      <tr class="${standard1.description !== standard2.description ? 'highlight-change' : ''}">
                          <td>${standard1.description || 'Không có mô tả'}</td>
                          <td>${standard2.description || 'Không có mô tả'}</td>
                      </tr>
                  </table>
              </div>
              
              <div class="comparison-section">
                  <h2 class="section-title">Chi tiết</h2>
                  <table class="comparison-table">
                      <tr>
                          <th>Phiên bản ${standard1.version}</th>
                          <th>Phiên bản ${standard2.version}</th>
                      </tr>
                      <tr class="${standard1.details !== standard2.details ? 'highlight-change' : ''}">
                          <td>${standard1.details || 'Không có chi tiết'}</td>
                          <td>${standard2.details || 'Không có chi tiết'}</td>
                      </tr>
                  </table>
              </div>
              
              <div class="comparison-section">
                  <h2 class="section-title">Yêu cầu</h2>
                  <table class="comparison-table">
                      <tr>
                          <th>Phiên bản ${standard1.version}</th>
                          <th>Phiên bản ${standard2.version}</th>
                      </tr>
                      <tr class="${standard1.requirements !== standard2.requirements ? 'highlight-change' : ''}">
                          <td>${standard1.requirements || 'Không có yêu cầu'}</td>
                          <td>${standard2.requirements || 'Không có yêu cầu'}</td>
                      </tr>
                  </table>
              </div>
              
              <div class="footer">
                  <p>Báo cáo này được tạo tự động bởi Hệ thống Quản lý Tiêu chuẩn.</p>
              </div>
          </body>
          </html>
        `;

        // Return HTML report
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Content-Disposition', `attachment; filename="comparison-report-${standard1.code}-${standard1.version}-${standard2.version}.html"`);
        return res.send(reportHtml);
      } else {
        // JSON format as default
        return res.json({
          success: true,
          report: {
            product: productName,
            standard1: {
              id: standard1.id,
              code: standard1.code,
              name: standard1.name,
              version: standard1.version,
              status: standard1.status,
              createdAt: standard1.createdAt,
              effectiveDate: standard1.effectiveDate,
              expiryDate: standard1.expiryDate,
              description: standard1.description,
              details: standard1.details,
              requirements: standard1.requirements
            },
            standard2: {
              id: standard2.id,
              code: standard2.code,
              name: standard2.name,
              version: standard2.version,
              status: standard2.status,
              createdAt: standard2.createdAt,
              effectiveDate: standard2.effectiveDate,
              expiryDate: standard2.expiryDate,
              description: standard2.description,
              details: standard2.details,
              requirements: standard2.requirements
            },
            changes: {
              requirementsChanged: standard1.requirements !== standard2.requirements,
              detailsChanged: standard1.details !== standard2.details,
              statusChanged: standard1.status !== standard2.status,
              effectiveDateChanged: standard1.effectiveDate !== standard2.effectiveDate,
              expiryDateChanged: standard1.expiryDate !== standard2.expiryDate,
              descriptionChanged: standard1.description !== standard2.description
            }
          }
        });
      }
    } catch (error: any) {
      console.error('Error generating standards comparison report:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi tạo báo cáo so sánh tiêu chuẩn'
      });
    }
  });
}
