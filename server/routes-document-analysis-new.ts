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

// Import modules directly - type declarations
let pdfParse: any = null;
let textract: any = null;
let mammoth: any = null;

// Use try-catch to properly load modules in ESM environment
try {
  // For pdf-parse, require it directly with createRequire
  const moduleImport = await import('module');
  if (moduleImport && 'createRequire' in moduleImport) {
    const { createRequire } = moduleImport;
    const require = createRequire(import.meta.url);
    pdfParse = require('pdf-parse');
    console.log('pdf-parse module loaded successfully');
  }
} catch (error: any) {
  console.log(`pdf-parse module not available: ${error.message}`);
}

try {
  textract = await import('textract');
  console.log('textract module loaded successfully');
} catch (error: any) {
  console.log(`textract module not available: ${error.message}`);
}

try {
  mammoth = await import('mammoth');
  console.log('mammoth module loaded successfully');
} catch (error: any) {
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
    /(?:Chỉ\s*tiêu|Yêu\s*cầu)(?:\s*\n|\s*:|\s*)(.*?)(?:\n\n|\n[A-Z]|$)/i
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

// Advanced helper function to analyze document content using regex patterns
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
      
      res.status(200).json({
        success: true,
        message: "Document uploaded successfully",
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
      
      if (!filePath) {
        return res.status(400).json({ 
          success: false, 
          message: "File path is required" 
        });
      }
      
      // Expand relative paths if needed
      const absoluteFilePath = filePath.startsWith('/') 
        ? filePath 
        : path.join(__dirname, '..', filePath);
      
      // Check if the file exists
      if (!fs.existsSync(absoluteFilePath)) {
        return res.status(404).json({ 
          success: false, 
          message: "File not found" 
        });
      }
      
      // Perform document analysis
      const analysisResult = await analyzeDocument(
        absoluteFilePath, 
        documentType || 'standard'
      );
      
      // Log basic info about what was extracted
      console.log(`Document analyzed: ${absoluteFilePath}`);
      console.log(`Content length: ${analysisResult.meta.contentLength} characters`);
      console.log(`Chemicals found: ${analysisResult.entities.chemicals.length}`);
      console.log(`Equipment found: ${analysisResult.entities.equipment.length}`);
      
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
        // Approach: Focus on storing file info rather than complex content extraction
        const fileName = path.basename(req.file.originalname, fileExtension);
        
        // Create simple display content focused on document storage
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

        // If it's a text file, try to read content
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
        // Return error as content instead of throwing
        const fileName = path.basename(req.file.originalname, fileExtension);
        extractedContent = `# Tài liệu: ${fileName}

## Lỗi khi xử lý tài liệu
Không thể xử lý tài liệu do lỗi: ${err.message}

## Thông tin tài liệu
- Tên file: ${req.file.originalname}
- Loại file: ${fileExtension.substring(1).toUpperCase()}
- Kích thước: ${Math.round(req.file.size / 1024)} KB
- Đường dẫn lưu trữ: ${req.file.path}
- Ngày tải lên: ${new Date().toLocaleString('vi-VN')}
`;
      }
      
      // Try to analyze the document as well
      let documentInfo = {
        title: path.basename(req.file.originalname, fileExtension),
        type: 'standard',
        content: '',
        entities: { chemicals: [], equipment: [] }
      };
      
      try {
        // Only perform analysis if file exists and is not too large
        if (fs.existsSync(req.file.path) && req.file.size < 5 * 1024 * 1024) {
          const analysisResult = await analyzeDocument(req.file.path, 'standard');
          documentInfo = {
            title: analysisResult.title,
            type: analysisResult.type,
            content: stripHtmlTags(
              Object.values(analysisResult.content).join('\n\n')
            ),
            entities: analysisResult.entities
          };
        }
      } catch (analysisError) {
        console.error('Error analyzing document:', analysisError);
      }
      
      // Return extracted content and analysis results
      res.status(200).json({
        success: true,
        message: "Content extracted successfully",
        content: extractedContent,
        path: req.file.path,
        documentInfo,
        fileInfo: {
          filename: req.file.filename,
          originalname: req.file.originalname,
          size: req.file.size,
          mimetype: req.file.mimetype,
          path: req.file.path
        }
      });
    } catch (error: any) {
      console.error("Error extracting content:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to extract content"
      });
    }
  });
  
  /**
   * Delete uploaded document endpoint
   */
  app.delete('/api/documents/:filename', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const filename = req.params.filename;
      const filePath = path.join(__dirname, "../uploads/documents", filename);
      
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({
          success: false,
          message: "File not found"
        });
      }
      
      fs.unlinkSync(filePath);
      
      res.status(200).json({
        success: true,
        message: "Document deleted successfully"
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