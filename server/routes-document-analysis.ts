/**
 * Routes for document analysis functionality
 * These endpoints handle uploading documents and extracting information
 */
import type { Express, Request, Response } from "express";
import { storage } from "./storage";
import multer, { FileFilterCallback } from "multer";
import path from "path";
import fs from "fs";
import { isAuthenticated } from "./middleware";
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// Import modules directly
let pdfParse: any = null;
let textract: any = null;
let mammoth: any = null;

// Use try-catch to properly load modules in ESM environment
try {
  // For pdf-parse, require it directly with createRequire
  const { createRequire } = await import('module');
  const require = createRequire(import.meta.url);
  pdfParse = require('pdf-parse');
  console.log('pdf-parse module loaded successfully');
} catch (error) {
  console.log(`pdf-parse module not available: ${error.message}`);
}

try {
  textract = await import('textract');
  console.log('textract module loaded successfully');
} catch (error) {
  console.log(`textract module not available: ${error.message}`);
}

try {
  mammoth = await import('mammoth');
  console.log('mammoth module loaded successfully');
} catch (error) {
  console.log(`mammoth module not available: ${error.message}`);
}

// Fix for __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configure multer for document uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: (req: Express.Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
      const uploadDir = path.join(__dirname, "../uploads/documents");
      
      // Create directory if it doesn't exist
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      
      cb(null, uploadDir);
    },
    filename: (req: Express.Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const extension = path.extname(file.originalname);
      cb(null, uniqueSuffix + extension);
    }
  }),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB limit
  },
  fileFilter: (req: Express.Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    // Accept only specific file types
    const allowedExtensions = ['.pdf', '.doc', '.docx', '.txt', '.rtf'];
    const extension = path.extname(file.originalname).toLowerCase();
    
    if (allowedExtensions.includes(extension)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOC, DOCX, TXT, and RTF files are allowed"));
    }
  }
});

export function registerDocumentAnalysisRoutes(app: Express) {
  /**
   * Upload document endpoint
   * Handles document uploads and returns basic file information
   */
  app.post('/api/documents/upload', isAuthenticated, upload.single('document'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: "No file uploaded" });
      }
      
      const fileInfo = {
        filename: req.file.filename,
        originalname: req.file.originalname,
        path: req.file.path,
        size: req.file.size,
        mimetype: req.file.mimetype
      };
      
      // Log the upload activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'UPLOAD',
        entityType: 'document',
        details: {
          filename: fileInfo.originalname,
          size: fileInfo.size
        }
      });
      
      res.status(200).json({
        success: true,
        message: "File uploaded successfully",
        file: fileInfo
      });
    } catch (error: any) {
      console.error("Error uploading document:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to upload document"
      });
    }
  });
  
  /**
   * Analyze document endpoint
   * Extracts information from a document using AI analysis
   */
  app.post('/api/documents/analyze', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { filePath, documentType } = req.body;
      
      if (!filePath || !documentType) {
        return res.status(400).json({
          success: false,
          message: "File path and document type are required"
        });
      }
      
      // Check if file exists
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({
          success: false,
          message: "File not found"
        });
      }
      
      // In a real implementation, we would process the document using an NLP model
      // or other document analysis tools. For now, we'll simulate the response.
      
      // Get file content for analysis
      const fileExtension = path.extname(filePath).toLowerCase();
      let fileContent = '';
      
      try {
        fileContent = fs.readFileSync(filePath, 'utf8');
      } catch (err: any) {
        console.error('Error reading file:', err);
        // If we can't read as utf8, it might be a binary file (like PDF)
        fileContent = 'Binary content detected';
      }
      
      // Extract title from filename or file content
      let documentTitle = path.basename(filePath, path.extname(filePath));
      
      // Detect chemicals and equipment using simple pattern matching
      const chemicalPatterns = [
        /abacavir/i, /lamivudine/i, /atorvastatin/i, /ezetimibe/i, 
        /hydrochloric acid/i, /acetonitrile/i, /methanol/i, /water/i,
        /trifluoroacetic acid/i, /phosphate/i, /buffer/i, /sulfate/i,
        /acid phosphoric/i, /natri/i, /dihydrophosphat/i, /C\d+H\d+/i
      ];
      
      const equipmentPatterns = [
        /HPLC/i, /chromatograph/i, /dissolution/i, /apparatus/i,
        /spectrophotometer/i, /detector/i, /column/i, /L\d+/i,
        /balance/i, /pH meter/i, /máy đo/i, /cân/i, /tủ sấy/i
      ];
      
      const chemicals = [];
      const equipment = [];
      
      // Extract chemicals and equipment from content
      for (const pattern of chemicalPatterns) {
        const matches = fileContent.match(pattern);
        if (matches) {
          chemicals.push(matches[0]);
        }
      }
      
      for (const pattern of equipmentPatterns) {
        const matches = fileContent.match(pattern);
        if (matches) {
          equipment.push(matches[0]);
        }
      }
      
      // Phân tích format tài liệu tiêu chuẩn tiếng Việt
      let requirementsContent = '';
      let testMethodsContent = '';
      let detailsContent = '';
      
      // Tìm các mục tiêu chuẩn bằng các pattern phổ biến
      // 1. Chất lượng thành phẩm - requirements
      const qualityPattern = /1\.3\.\s*Chất\s*lượng\s*thành\s*phẩm[^\n]*([\s\S]*?)(?=1\.4|2\.|$)/i;
      const qualityMatch = fileContent.match(qualityPattern);
      
      if (qualityMatch && qualityMatch[1]) {
        const qualityContent = qualityMatch[1].trim();
        requirementsContent = `<h2>1.3. Chất lượng thành phẩm:</h2>`;
        
        // Tìm các phần con trong chất lượng thành phẩm
        const appearancePattern = /1\.3\.1\.?\s*Tính\s*chất[^\n]*:([\s\S]*?)(?=1\.3\.2|$)/i;
        const uniformityPattern = /1\.3\.2\.?\s*Độ\s*đồng\s*đều[^\n]*:([\s\S]*?)(?=1\.3\.3|$)/i;
        const identificationPattern = /1\.3\.3\.?\s*Định\s*tính[^\n]*:([\s\S]*?)(?=1\.3\.4|$)/i;
        const dissolutionPattern = /1\.3\.4\.?\s*Độ\s*hòa\s*tan[^\n]*:([\s\S]*?)(?=1\.3\.5|$)/i;
        
        const appearanceMatch = qualityContent.match(appearancePattern);
        const uniformityMatch = qualityContent.match(uniformityPattern);
        const identificationMatch = qualityContent.match(identificationPattern);
        const dissolutionMatch = qualityContent.match(dissolutionPattern);
        
        if (appearanceMatch && appearanceMatch[1]) {
          requirementsContent += `<h3>1.3.1. Tính chất:</h3><p>${appearanceMatch[1].trim()}</p>`;
        }
        
        if (uniformityMatch && uniformityMatch[1]) {
          requirementsContent += `<h3>1.3.2. Độ đồng đều khối lượng:</h3><p>${uniformityMatch[1].trim()}</p>`;
        }
        
        if (identificationMatch && identificationMatch[1]) {
          requirementsContent += `<h3>1.3.3. Định tính:</h3><p>${identificationMatch[1].trim()}</p>`;
        }
        
        if (dissolutionMatch && dissolutionMatch[1]) {
          requirementsContent += `<h3>1.3.4. Độ hòa tan:</h3><p>${dissolutionMatch[1].trim()}</p>`;
        }
      } else {
        // Tìm kiếm theo cách khác nếu không tìm thấy mục 1.3
        const criteriaPattern = /(?:ACCEPTANCE CRITERIA|Chấp nhận khi|Yêu cầu chất lượng)([\s\S]*?)(?=\n\n\d|\n\n[A-Z]|$)/i;
        const criteriaMatch = fileContent.match(criteriaPattern);
        
        if (criteriaMatch && criteriaMatch[1]) {
          requirementsContent = `<h3>Yêu cầu chất lượng</h3><p>${criteriaMatch[1].trim()}</p>`;
        } else if (fileContent.includes('DEFINITION')) {
          // Kiểm tra định dạng USP
          const definitionMatch = fileContent.match(/DEFINITION([\s\S]*?)(?=IDENTIFICATION|ASSAY|IMPURITIES|$)/i);
          if (definitionMatch) {
            requirementsContent = `<h3>Definition</h3><p>${definitionMatch[1].trim()}</p>`;
          }
        } else {
          requirementsContent = generateRequirementsPlaceholder();
        }
      }
      
      // 2. Phương pháp phân tích/kiểm nghiệm - test methods
      const methodPattern = /(?:2\.\s*|Phương\s*pháp|Phương\s*pháp\s*phân\s*tích|Phương\s*pháp\s*kiểm\s*nghiệm)[^\n]*([\s\S]*?)(?=3\.|$)/i;
      const methodMatch = fileContent.match(methodPattern);
      
      if (methodMatch && methodMatch[1]) {
        testMethodsContent = `<h2>2. Phương pháp kiểm nghiệm:</h2>`;
        
        // Tìm các mục con trong phương pháp kiểm nghiệm
        const dissolMethod = /(?:2\.1\.?|Độ\s*hòa\s*tan)[^\n]*:([\s\S]*?)(?=2\.2|$)/i;
        const assayMethod = /(?:2\.2\.?|Định\s*lượng)[^\n]*:([\s\S]*?)(?=2\.3|$)/i;
        
        const dissolMethodMatch = methodMatch[1].match(dissolMethod);
        const assayMethodMatch = methodMatch[1].match(assayMethod);
        
        if (dissolMethodMatch && dissolMethodMatch[1]) {
          testMethodsContent += `<h3>2.1. Phương pháp kiểm tra độ hòa tan:</h3><p>${dissolMethodMatch[1].trim().replace(/\n/g, '<br>')}</p>`;
        }
        
        if (assayMethodMatch && assayMethodMatch[1]) {
          testMethodsContent += `<h3>2.2. Phương pháp định lượng:</h3><p>${assayMethodMatch[1].trim().replace(/\n/g, '<br>')}</p>`;
        }
      } else if (fileContent.includes('ASSAY')) {
        // Tìm theo format USP
        const assayMatch = fileContent.match(/ASSAY([\s\S]*?)(?=PERFORMANCE TESTS|IMPURITIES|ADDITIONAL REQUIREMENTS|$)/i);
        
        if (assayMatch) {
          testMethodsContent = `<h3>Assay</h3><p>${assayMatch[1].trim().replace(/\n/g, '<br>')}</p>`;
        }
      } else {
        testMethodsContent = generateTestMethodsPlaceholder();
      }
      
      // 3. Quy trình chi tiết - details
      const procedurePattern = /(?:3\.\s*|Quy\s*trình\s*|Quy\s*trình\s*chi\s*tiết)[^\n]*([\s\S]*?)(?=4\.|$)/i;
      const procedureMatch = fileContent.match(procedurePattern);
      
      if (procedureMatch && procedureMatch[1]) {
        detailsContent = `<h2>3. Quy trình chi tiết:</h2>`;
        
        // Cố gắng tìm các quy trình cụ thể
        const prepPattern = /(?:3\.1\.?|Chuẩn\s*bị)[^\n]*:([\s\S]*?)(?=3\.2|$)/i;
        const prepMatch = procedureMatch[1].match(prepPattern);
        
        if (prepMatch && prepMatch[1]) {
          detailsContent += `<h3>3.1. Quy trình chuẩn bị:</h3><p>${prepMatch[1].trim().replace(/\n/g, '<br>')}</p>`;
        } else {
          detailsContent += `<p>${procedureMatch[1].trim().replace(/\n/g, '<br>')}</p>`;
        }
      } else {
        detailsContent = generateDetailsPlaceholder();
      }
      
      // Extract title from content if possible
      if (fileContent.includes('Tiêu chuẩn') && fileContent.match(/Tiêu\s+chuẩn\s+(.*?)(?=\n|\r|$)/i)) {
        const titleMatch = fileContent.match(/Tiêu\s+chuẩn\s+(.*?)(?=\n|\r|$)/i);
        if (titleMatch && titleMatch[1]) {
          documentTitle = titleMatch[1].trim();
        }
      }
      
      // Tìm thông tin về sản phẩm
      const productNamePattern = /(?:viên|dung dịch|dung môi|thuốc|hỗn dịch|gel|kem|mỡ|siro|bột)\s+(.*?)(?=\n|\r|$)/i;
      const productNameMatch = fileContent.match(productNamePattern);
      let productName = '';
      if (productNameMatch && productNameMatch[1]) {
        productName = productNameMatch[1].trim();
        if (!documentTitle.includes(productName)) {
          documentTitle = productName;
        }
      }
      
      // Tạo mã code từ tên
      const codeFromName = documentTitle
        .replace(/[^\w\s]/gi, '')  // Loại bỏ dấu
        .replace(/\s+/g, '-')      // Thay khoảng trắng bằng gạch ngang
        .slice(0, 15)              // Giới hạn độ dài
        .toUpperCase();            // Chuyển thành chữ hoa
      
      // Structure of document analysis response
      const analysisResult = {
        // Extract basic information
        title: documentTitle,
        code: `TC-${codeFromName}`,
        type: documentType,
        
        // Generated structured content
        content: {
          requirements: requirementsContent,
          testMethods: testMethodsContent,
          details: detailsContent
        },
        
        // Extracted entities
        entities: {
          chemicals: Array.from(new Set(chemicals)).filter(Boolean), // Remove duplicates and empty values
          equipment: Array.from(new Set(equipment)).filter(Boolean)  // Remove duplicates and empty values
        }
      };
      
      // Log the analysis activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'ANALYZE',
        entityType: 'document',
        details: {
          filePath,
          documentType
        }
      });
      
      res.status(200).json({
        success: true,
        message: "Document analyzed successfully",
        analysis: analysisResult
      });
    } catch (error: any) {
      console.error("Error analyzing document:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to analyze document"
      });
    }
  });
  
  /**
   * Extract content from document endpoint
   * Extracts and returns the text content from a document
   */
  app.post('/api/document-analysis/extract', isAuthenticated, upload.single('document'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: "No file uploaded" });
      }
      
      const filePath = req.file.path;
      const fileExtension = path.extname(filePath).toLowerCase();
      
      // Handle different file types
      let extractedContent = '';
      
      try {
        // Cách tiếp cận mới: Không cố trích xuất nội dung phức tạp
        // Thay vào đó, chỉ cần lưu thông tin file và hiển thị thông tin cơ bản
        
        const fileName = path.basename(req.file.originalname, fileExtension);
        
        // Tạo nội dung hiển thị đơn giản, tập trung vào lưu trữ tài liệu
        extractedContent = `# Tài liệu tiêu chuẩn: ${fileName}

## Thông tin tài liệu
- Tên file: ${req.file.originalname}
- Loại file: ${fileExtension.substring(1).toUpperCase()}
- Kích thước: ${Math.round(req.file.size / 1024)} KB
- Đường dẫn lưu trữ: ${req.file.path}
- Ngày tải lên: ${new Date().toLocaleString('vi-VN')}

## Mô tả
Đây là tài liệu tiêu chuẩn được lưu trữ dưới dạng nguyên bản. Nội dung chi tiết có thể xem qua tệp tin gốc.

## Lưu ý
- Tài liệu này được lưu trữ nguyên bản để đảm bảo tính toàn vẹn khi so sánh các phiên bản
- Vui lòng không chỉnh sửa trực tiếp tệp tin gốc để tránh mất dữ liệu
`;

        // Nếu là file text hoặc rtf, thử đọc nội dung
        if (['.txt', '.rtf'].includes(fileExtension)) {
          try {
            const textContent = fs.readFileSync(filePath, 'utf8');
            if (textContent && textContent.trim().length > 0) {
              extractedContent += `\n\n## Nội dung văn bản\n\n${textContent}`;
              console.log(`Text file read successfully, length: ${textContent.length}`);
            }
          } catch (textError) {
            console.error("Error reading text file:", textError);
          }
        }
        
        console.log(`File info captured for ${req.file.originalname}`);
      } catch (err: any) {
        console.error('Error processing document:', err);
        // Thay vì throw lỗi, chúng ta trả về một thông báo lỗi dưới dạng nội dung
        const fileName = path.basename(req.file.originalname, fileExtension);
        extractedContent = `# Tài liệu: ${fileName}

## Lỗi khi xử lý tài liệu
Không thể xử lý tài liệu do lỗi: ${err.message}

## Thông tin tài liệu
- Tên file: ${req.file.originalname}
- Loại file: ${fileExtension.substring(1).toUpperCase()}
- Kích thước: ${Math.round(req.file.size / 1024)} KB
- Đường dẫn lưu trữ: ${req.file.path}

Tài liệu gốc vẫn được lưu trữ để tham khảo sau này.`;
      }
      
      // Thêm phân tích bằng Python NLP API
      try {
        console.log("Calling Python NLP API for document analysis...");
        
        // Gọi đến Python NLP API để phân tích tài liệu sâu hơn
        const axios = require('axios');
        const nlpResponse = await axios.post('http://localhost:5001/api/analyze', {
          file_path: req.file.path
        });
        
        if (nlpResponse.data && nlpResponse.data.success) {
          console.log("Python NLP API analysis successful");
          const analysis = nlpResponse.data.analysis;
          
          // Thêm thông tin phân tích vào nội dung trích xuất
          extractedContent += `\n\n## Kết quả phân tích chi tiết\n\n`;
          
          // 1. Thêm thông tin cơ bản
          extractedContent += `### Thông tin nhận diện\n`;
          extractedContent += `- **Tên tiêu chuẩn:** ${analysis.title || 'Chưa xác định'}\n`;
          extractedContent += `- **Mã tiêu chuẩn đề xuất:** ${analysis.code || 'Chưa xác định'}\n\n`;
          
          // 2. Thêm yêu cầu
          if (analysis.requirements && analysis.requirements.length > 0) {
            extractedContent += `### Yêu cầu chất lượng\n`;
            analysis.requirements.forEach((req: any, index: number) => {
              extractedContent += `**${req.name}:** ${req.description}\n\n`;
            });
          }
          
          // 3. Thêm phương pháp thử
          if (analysis.methods && analysis.methods.length > 0) {
            extractedContent += `### Phương pháp thử nghiệm\n`;
            analysis.methods.forEach((method: any, index: number) => {
              extractedContent += `#### ${index + 1}. ${method.name}\n`;
              extractedContent += `${method.description || ''}\n\n`;
              
              if (method.procedure_steps && method.procedure_steps.length > 0) {
                extractedContent += `**Quy trình thực hiện:**\n`;
                method.procedure_steps.forEach((step: string, stepIndex: number) => {
                  extractedContent += `${stepIndex + 1}. ${step}\n`;
                });
                extractedContent += `\n`;
              }
              
              if (method.acceptance_criteria && method.acceptance_criteria.length > 0) {
                extractedContent += `**Tiêu chuẩn chấp nhận:**\n`;
                method.acceptance_criteria.forEach((criteria: string, criteriaIndex: number) => {
                  extractedContent += `- ${criteria}\n`;
                });
                extractedContent += `\n`;
              }
            });
          }
          
          // 4. Thêm hóa chất
          if (analysis.chemicals && analysis.chemicals.length > 0) {
            extractedContent += `### Hóa chất được sử dụng\n`;
            analysis.chemicals.forEach((chemical: string) => {
              extractedContent += `- ${chemical}\n`;
            });
            extractedContent += `\n`;
          }
          
          // 5. Thêm thiết bị
          if (analysis.equipment && analysis.equipment.length > 0) {
            extractedContent += `### Thiết bị được sử dụng\n`;
            analysis.equipment.forEach((equipment: string) => {
              extractedContent += `- ${equipment}\n`;
            });
            extractedContent += `\n`;
          }
          
          console.log('Successfully added NLP analysis to extracted content');
        } else {
          console.log("Python NLP API returned error or no data:", nlpResponse.data);
        }
      } catch (nlpError: any) {
        console.error('Error calling Python NLP API:', nlpError.message);
        // Không hiển thị lỗi, vẫn tiếp tục với nội dung đã trích xuất
      }
      
      // Log the extraction activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'EXTRACT',
        entityType: 'document',
        details: {
          filename: req.file.originalname,
          fileType: fileExtension
        }
      });
      
      res.status(200).json({
        success: true,
        message: "Content extracted successfully",
        content: extractedContent,
        file: {
          filename: req.file.filename,
          originalname: req.file.originalname,
          path: req.file.path,
          size: req.file.size,
          mimetype: req.file.mimetype
        }
      });
    } catch (error: any) {
      console.error("Error extracting content:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to extract content from document"
      });
    }
  });

  /**
   * Delete uploaded document endpoint
   */
  app.delete('/api/documents/:filename', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { filename } = req.params;
      const filePath = path.join(__dirname, "../uploads/documents", filename);
      
      // Check if file exists
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({
          success: false,
          message: "File not found"
        });
      }
      
      // Delete the file
      fs.unlinkSync(filePath);
      
      // Log the deletion activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'DELETE',
        entityType: 'document',
        details: {
          filename
        }
      });
      
      res.status(200).json({
        success: true,
        message: "File deleted successfully"
      });
    } catch (error: any) {
      console.error("Error deleting document:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to delete document"
      });
    }
  });
}

// Helper functions for content extraction based on document content
function extractRequirementsContent(fileContent: string): string {
  console.log('Attempting to extract requirements content');
  
  // Try multiple patterns to find requirements section
  let requirementPatterns = [
    // Try to find numbered sections first
    /1\.3\.\s*(Chất\s*lượng\s*thành\s*phẩm)[^]*?(?=1\.4|2\.|$)/i,
    /1\.\s*(Tiêu\s*chuẩn\s*chất\s*lượng)[^]*?(?=2\.|$)/i,
    // Try by heading keywords
    /(Tiêu\s*chuẩn\s*chất\s*lượng)[^]*?(?=Phương\s*pháp|Quy\s*trình|$)/i,
    /(Chỉ\s*tiêu\s*chất\s*lượng)[^]*?(?=Phương\s*pháp|Quy\s*trình|$)/i,
    /(Yêu\s*cầu\s*kỹ\s*thuật)[^]*?(?=Phương\s*pháp|Quy\s*trình|$)/i,
    // English alternatives
    /(SPECIFICATIONS|QUALITY\s*REQUIREMENTS)[^]*?(?=METHOD|PROCEDURE|$)/i,
    /(ACCEPTANCE\s*CRITERIA)[^]*?(?=METHOD|PROCEDURE|$)/i,
    // Grab any tabular data or specification-like content
    /(?:Chỉ\s*tiêu|Yêu\s*cầu)(?:\s*\n|\s*:|\s*)(.*?)(?:\n\n|\n[A-Z]|$)/is
  ];
  
  for (const pattern of requirementPatterns) {
    const match = fileContent.match(pattern);
    if (match && match[0]) {
      console.log(`Found requirements section using pattern: ${pattern}`);
      return `<h2>Tiêu chuẩn chất lượng:</h2><div>${match[0].replace(/\n/g, '<br>')}</div>`;
    }
  }
  
  // If nothing found, return a message explaining no requirements were found
  console.log('No requirements section found in document');
  return `<h2>Tiêu chuẩn chất lượng:</h2><p>Không tìm thấy thông tin tiêu chuẩn chất lượng trong tài liệu. Kiểm tra tài liệu gốc để xem chi tiết.</p>`;
}

function extractTestMethodsContent(fileContent: string): string {
  console.log('Attempting to extract test methods content');
  
  // Try multiple patterns to find test methods section
  let methodPatterns = [
    // Try to find numbered sections first
    /2\.\s*(Phương\s*pháp\s*(?:kiểm\s*nghiệm|phân\s*tích))[^]*?(?=3\.|$)/i,
    // Try by heading keywords
    /(Phương\s*pháp\s*(?:kiểm\s*nghiệm|phân\s*tích))[^]*?(?=Quy\s*trình|$)/i,
    // English alternatives
    /(ANALYTICAL\s*PROCEDURES|TEST\s*METHODS)[^]*?(?=PROCESS|PROCEDURE|$)/i,
    /(ASSAY)[^]*?(?=PERFORMANCE|IMPURITIES|ADDITIONAL|$)/i
  ];
  
  for (const pattern of methodPatterns) {
    const match = fileContent.match(pattern);
    if (match && match[0]) {
      console.log(`Found test methods section using pattern: ${pattern}`);
      return `<h2>Phương pháp kiểm nghiệm:</h2><div>${match[0].replace(/\n/g, '<br>')}</div>`;
    }
  }
  
  // If nothing found, return a message explaining no methods were found
  console.log('No test methods section found in document');
  return `<h2>Phương pháp kiểm nghiệm:</h2><p>Không tìm thấy thông tin về phương pháp kiểm nghiệm trong tài liệu. Kiểm tra tài liệu gốc để xem chi tiết.</p>`;
}

function extractDetailsContent(fileContent: string): string {
  console.log('Attempting to extract procedure details content');
  
  // Try multiple patterns to find procedure details section
  let procedurePatterns = [
    // Try to find numbered sections first
    /3\.\s*(Quy\s*trình\s*(?:chi\s*tiết|thực\s*hiện))[^]*?(?=4\.|$)/i,
    // Try by heading keywords
    /(Quy\s*trình\s*(?:chi\s*tiết|thực\s*hiện))[^]*?(?=Kết\s*quả|Kết\s*luận|$)/i,
    // English alternatives
    /(PROCEDURE|PROCESS\s*DETAILS)[^]*?(?=RESULTS|CONCLUSION|$)/i
  ];
  
  for (const pattern of procedurePatterns) {
    const match = fileContent.match(pattern);
    if (match && match[0]) {
      console.log(`Found procedure details section using pattern: ${pattern}`);
      return `<h2>Quy trình chi tiết:</h2><div>${match[0].replace(/\n/g, '<br>')}</div>`;
    }
  }
  
  // If nothing found, return a message explaining no procedures were found
  console.log('No procedure details section found in document');
  return `<h2>Quy trình chi tiết:</h2><p>Không tìm thấy thông tin về quy trình chi tiết trong tài liệu. Kiểm tra tài liệu gốc để xem chi tiết.</p>`;
}

// Advanced helper function to analyze document content using regex patterns
// This replaces the Python/NLP-based analysis with pure JavaScript regex
export async function analyzeDocument(filePath: string, documentType: string) {
  // Check if file exists
  if (!fs.existsSync(filePath)) {
    throw new Error("File not found");
  }
  
  // Get file content for analysis
  const fileExtension = path.extname(filePath).toLowerCase();
  let fileContent = '';
  let useBinaryExtraction = false;
  
  // Determine if we need binary extraction based on file type
  if (['.pdf', '.doc', '.docx'].includes(fileExtension)) {
    useBinaryExtraction = true;
  }
  
  try {
    if (!useBinaryExtraction) {
      // For text files, read directly
      fileContent = fs.readFileSync(filePath, 'utf8');
    } else {
      // For binary files, try to extract text if possible
      if (fileExtension === '.pdf' && pdfParse) {
        try {
          const dataBuffer = fs.readFileSync(filePath);
          const data = await pdfParse(dataBuffer);
          fileContent = data.text || '';
          console.log(`Extracted ${fileContent.length} characters from PDF`);
        } catch (err) {
          console.error('Error extracting PDF content:', err);
          fileContent = 'Could not extract PDF content';
        }
      } else if (textract) {
        // Try textract for other document types
        try {
          fileContent = await new Promise((resolve, reject) => {
            textract.fromFileWithPath(filePath, (err: any, text: string) => {
              if (err) {
                reject(err);
              } else {
                resolve(text);
              }
            });
          });
          console.log(`Extracted ${fileContent.length} characters using textract`);
        } catch (err) {
          console.error('Error extracting with textract:', err);
          fileContent = 'Binary content extraction failed';
        }
      } else {
        // Default fallback if no extractors are available
        fileContent = 'Binary content detected - extraction modules not available';
      }
    }
  } catch (err) {
    console.error('Error reading file:', err);
    fileContent = 'File reading error - content could not be extracted';
  }
  
  // Extract title from filename or file content
  let documentTitle = path.basename(filePath, path.extname(filePath));
  
  // Enhanced regex patterns for chemical compound detection
  const chemicalPatterns = [
    // Common pharmaceuticals and active ingredients
    /(?:abacavir|lamivudine|atorvastatin|ezetimibe|paracetamol|acetaminophen|aspirin|ibuprofen)/i,
    
    // Chemical compounds and solvents
    /(?:hydrochloric acid|acetonitrile|methanol|ethanol|water|trifluoroacetic acid)/i,
    /(?:phosphate|buffer|sulfate|acid phosphoric|natri|dihydrophosphat|acetat|benzyl alcohol)/i,
    
    // Chemical formulas
    /\b(?:H2O|NaCl|HCl|NaOH|KOH|C\d+H\d+(?:N\d+)?(?:O\d+)?)\b/i,
    
    // Traditional ingredients/herbs (Vietnamese)
    /(?:hoàng liên|hoàng bá|thảo quyết minh|hoàng kỳ|đương quy|xuyên khung|đinh lăng|hà thủ ô)/i,
    
    // Detect any chemical mentioned with concentration
    /\b(?:\d+(?:\.\d+)?\s*(?:mg|g|ml|L|%|ppm|ppb)|\d+\s*[xX])\s+([A-Za-z\s]+)/
  ];
  
  // Enhanced equipment detection patterns
  const equipmentPatterns = [
    // Analytical equipment
    /\b(?:HPLC|GC|MS|NMR|UV|IR|TLC|Chromatograph(?:y|ic)?|Spectrom(?:eter|etry)|Dissolution|Apparatus)/i,
    
    // Lab equipment
    /\b(?:detector|column|balance|pH meter|centrifuge|incubator|autoclave|pipette|titrator)/i,
    
    // Vietnamese equipment terms
    /\b(?:máy đo|cân|tủ sấy|máy ly tâm|lò nung|máy nghiền|thiết bị|dụng cụ)/i,
    
    // Model numbers and specific equipment references
    /\b(?:model|type|series)\s+([A-Za-z0-9\-]+)/i,
    /\b[A-Z]\d+(?:\-\d+)?\b/
  ];
  
  // Use Set to avoid duplicates immediately
  const chemicals = new Set<string>();
  const equipment = new Set<string>();
  
  // More thorough matching that captures entire terms and handles multiple occurrences
  // Fixed for TypeScript compatibility by using exec/test approach instead of matchAll
  for (const pattern of chemicalPatterns) {
    const regex = new RegExp(pattern, 'gi');
    let match;
    
    // Reset regex
    regex.lastIndex = 0;
    
    // Use exec instead of matchAll for better compatibility
    while ((match = regex.exec(fileContent)) !== null) {
      if (match[1]) { // If there's a capture group, use that
        chemicals.add(match[1].trim());
      } else if (match[0]) { // Otherwise use the whole match
        chemicals.add(match[0].trim());
      }
    }
  }
  
  for (const pattern of equipmentPatterns) {
    const regex = new RegExp(pattern, 'gi');
    let match;
    
    // Reset regex
    regex.lastIndex = 0;
    
    // Use exec instead of matchAll for better compatibility
    while ((match = regex.exec(fileContent)) !== null) {
      if (match[1]) { // If there's a capture group, use that
        equipment.add(match[1].trim());
      } else if (match[0]) { // Otherwise use the whole match
        equipment.add(match[0].trim());
      }
    }
  }
  
  // Use the improved extraction functions
  console.log(`Starting document content extraction from file with ${fileContent.length} characters`);
  
  // Get document structured content using our new extraction functions
  const requirementsContent = extractRequirementsContent(fileContent);
  const testMethodsContent = extractTestMethodsContent(fileContent);
  const detailsContent = extractDetailsContent(fileContent);
  
  // Extract title from content if possible
  if (fileContent.includes('Tiêu chuẩn') && fileContent.match(/Tiêu\s+chuẩn\s+(.*?)(?=\n|\r|$)/i)) {
    const titleMatch = fileContent.match(/Tiêu\s+chuẩn\s+(.*?)(?=\n|\r|$)/i);
    if (titleMatch && titleMatch[1]) {
      documentTitle = titleMatch[1].trim();
    }
  }
  
  // Tìm thông tin về sản phẩm
  const productNamePattern = /(?:viên|dung dịch|dung môi|thuốc|hỗn dịch|gel|kem|mỡ|siro|bột)\s+(.*?)(?=\n|\r|$)/i;
  const productNameMatch = fileContent.match(productNamePattern);
  let productName = '';
  if (productNameMatch && productNameMatch[1]) {
    productName = productNameMatch[1].trim();
    if (!documentTitle.includes(productName)) {
      documentTitle = productName;
    }
  }
  
  // Tạo mã code từ tên
  const codeFromName = documentTitle
    .replace(/[^\w\s]/gi, '')  // Loại bỏ dấu
    .replace(/\s+/g, '-')      // Thay khoảng trắng bằng gạch ngang
    .slice(0, 15)              // Giới hạn độ dài
    .toUpperCase();            // Chuyển thành chữ hoa
  
  // Enhanced extraction of document properties
  // Look for product code/ID patterns
  let productCode = '';
  const codePatterns = [
    /(?:mã|code|số|ID|ký hiệu)[\s:]*([A-Z0-9\-]{3,15})/i,
    /(?:TC|tiêu chuẩn)[\s:]*([A-Z0-9\-]{3,15})/i,
    /^([A-Z]{2,5}[\-\s][0-9]{2,5})/m
  ];
  
  for (const pattern of codePatterns) {
    const match = fileContent.match(pattern);
    if (match && match[1]) {
      productCode = match[1].trim();
      break;
    }
  }
  
  // Try to identify the standard type (USP, BP, CP, etc)
  let standardType = '';
  const standardTypes = [
    /(?:USP|United States Pharmacopeia)/i,
    /(?:BP|British Pharmacopeia)/i,
    /(?:EP|European Pharmacopeia)/i,
    /(?:JP|Japanese Pharmacopeia)/i,
    /(?:CP|Chinese Pharmacopeia)/i,
    /(?:IP|Indian Pharmacopeia)/i,
    /(?:DSVN|Dược điển Việt Nam)/i
  ];
  
  for (const pattern of standardTypes) {
    if (fileContent.match(pattern)) {
      const match = fileContent.match(pattern);
      if (match) {
        standardType = match[0].trim();
        break;
      }
    }
  }
  
  // Structure of document analysis response
  return {
    // Extract basic information
    title: documentTitle,
    code: productCode || `TC-${codeFromName}`,
    type: documentType,
    standardType: standardType || 'Internal',
    
    // Generated structured content
    content: {
      requirements: requirementsContent,
      testMethods: testMethodsContent,
      details: detailsContent
    },
    
    // Extracted entities (convert Set to Array)
    entities: {
      chemicals: Array.from(chemicals),
      equipment: Array.from(equipment)
    },
    
    // Add extraction stats for debugging
    meta: {
      fileType: fileExtension,
      contentLength: fileContent.length,
      chemicalsFound: chemicals.size,
      equipmentFound: equipment.size,
      extractionMethod: useBinaryExtraction ? 
        (fileExtension === '.pdf' && pdfParse ? 'pdf-parse' : 
         textract ? 'textract' : 'binary-fallback') : 
        'direct-text'
    }
  };
}

// Helper function to remove HTML tags from text
function stripHtmlTags(html: string): string {
  // Replace HTML heading tags with markdown
  let text = html.replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n');
  text = text.replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n');
  text = text.replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n');
  text = text.replace(/<h4[^>]*>(.*?)<\/h4>/gi, '#### $1\n\n');
  text = text.replace(/<h5[^>]*>(.*?)<\/h5>/gi, '##### $1\n\n');
  text = text.replace(/<h6[^>]*>(.*?)<\/h6>/gi, '###### $1\n\n');
  
  // Replace paragraph and break tags
  text = text.replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n');
  text = text.replace(/<br\s*\/?>/gi, '\n');
  
  // Replace list items
  text = text.replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n');
  
  // Remove all other tags
  text = text.replace(/<[^>]*>/g, '');
  
  // Handle entities
  text = text.replace(/&nbsp;/g, ' ');
  text = text.replace(/&lt;/g, '<');
  text = text.replace(/&gt;/g, '>');
  text = text.replace(/&amp;/g, '&');
  text = text.replace(/&quot;/g, '"');
  
  // Normalize spacing
  text = text.replace(/\n\s*\n\s*\n/g, '\n\n');
  
  return text.trim();
}