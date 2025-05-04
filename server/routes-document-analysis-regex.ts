/**
 * Routes for document analysis functionality using pure JavaScript with regex patterns
 * These endpoints handle uploading documents and extracting information using pattern matching
 */

import { Express, Request, Response } from 'express';
import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';
import { isAuthenticated, allowPublicAccess } from './middleware';
import { analyzeDocument, extractRequirementsContent, extractTestMethodsContent, extractDetailsContent } from './document-analysis/js-regex-analyzer';

// Text extraction libraries
// Import these modules dynamically to handle ESM compatibility
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

let pdfParse: any;
try {
  pdfParse = require('pdf-parse');
  console.log('pdf-parse module loaded successfully');
} catch (error) {
  console.error('Error loading pdf-parse module:', error);
}

let textract: any;
try {
  textract = require('textract');
  console.log('textract module loaded successfully');
} catch (error) {
  console.error('Error loading textract module:', error);
}

let mammoth: any;
try {
  mammoth = require('mammoth');
  console.log('mammoth module loaded successfully');
} catch (error) {
  console.error('Error loading mammoth module:', error);
}

// Configure upload settings for document files
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Replace spaces with underscores and add timestamp to ensure uniqueness
    const timestamp = Date.now();
    const safeFileName = file.originalname.replace(/\s+/g, '_');
    cb(null, `${timestamp}_${safeFileName}`);
  }
});

// Define file filter to allow only specific document types
const fileFilter = (req: Express.Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.oasis.opendocument.text',
    'text/plain'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, DOC, DOCX, ODT, and TXT files are allowed.'));
  }
};

// Set up multer upload with configuration
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB limit
  }
});

/**
 * Extract text content from a document file
 * Supports PDF, DOC, DOCX, ODT, and TXT files
 * @param filePath Path to the document file
 * @returns Extracted text content
 */
async function extractTextFromDocument(filePath: string): Promise<string> {
  const fileExt = path.extname(filePath).toLowerCase();
  let content = '';

  try {
    if (fileExt === '.pdf' && pdfParse) {
      // Extract text from PDF using pdf-parse
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      content = data.text || '';
      console.log(`Extracted ${content.length} characters from PDF`);
    } else if (fileExt === '.docx' && mammoth) {
      // Extract text from DOCX using mammoth
      const result = await mammoth.extractRawText({ path: filePath });
      content = result.value || '';
      console.log(`Extracted ${content.length} characters from DOCX`);
    } else if (fileExt === '.txt') {
      // Read text file directly
      content = fs.readFileSync(filePath, 'utf8');
      console.log(`Read ${content.length} characters from TXT file`);
    } else if (textract) {
      // Use textract for other formats
      content = await new Promise<string>((resolve, reject) => {
        textract.fromFileWithPath(filePath, (error: Error, text: string) => {
          if (error) {
            reject(error);
          } else {
            resolve(text || '');
          }
        });
      });
      console.log(`Extracted ${content.length} characters using textract`);
    } else {
      throw new Error('No suitable text extraction library available for this file type');
    }

    return content;
  } catch (error) {
    console.error('Error extracting text from document:', error);
    throw error;
  }
}

/**
 * Strip HTML tags from a string
 * @param html HTML string to clean
 * @returns Plain text without HTML tags
 */
function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]*>/g, '');
}

export function registerDocumentAnalysisRoutes(app: Express) {
  /**
   * Upload document endpoint
   * Handles document uploads and returns basic file information
   */
  app.post('/api/documents/upload', isAuthenticated, upload.single('document'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
      }

      // Return file information
      return res.json({
        success: true,
        message: 'File uploaded successfully',
        file: {
          filename: req.file.filename,
          originalname: req.file.originalname,
          size: req.file.size,
          mimetype: req.file.mimetype,
          path: req.file.path
        }
      });
    } catch (error) {
      console.error('Error uploading document:', error);
      return res.status(500).json({ success: false, message: 'Failed to upload document' });
    }
  });

  /**
   * Analyze document endpoint
   * Extracts information from a document using regex pattern analysis
   */
  app.post('/api/documents/analyze', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { filePath, documentType } = req.body;

      if (!filePath) {
        return res.status(400).json({ success: false, message: 'File path is required' });
      }

      // Validate that the file exists
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, message: 'File not found' });
      }

      // Extract text content from the document
      const textContent = await extractTextFromDocument(filePath);
      
      // Analyze the document text using our regex patterns
      const result = analyzeDocument(textContent);
      
      console.log(`JavaScript document analysis: Found ${result.entities.chemicals.length} chemicals and ${result.entities.equipment.length} equipment`);

      // Determine the document type based on content if not specified
      // This implements an automatic if-else approach to identify the document type
      let detectedType = documentType;
      if (!detectedType) {
        const lowerText = textContent.toLowerCase();
        
        if (lowerText.includes('chemical') || 
            lowerText.includes('reagent') || 
            lowerText.includes('hóa chất') ||
            lowerText.includes('solvent') ||
            lowerText.includes('dung môi') ||
            lowerText.includes('acid') ||
            lowerText.includes('axit')) {
          detectedType = 'chemical';
        } 
        else if (lowerText.includes('reference standard') || 
                lowerText.includes('chất chuẩn') || 
                lowerText.includes('chuẩn đối chiếu') ||
                lowerText.includes('reference substance') ||
                lowerText.includes('usp standard') ||
                lowerText.includes('bp standard') ||
                lowerText.includes('ep standard')) {
          detectedType = 'standard';
        }
        else if (lowerText.includes('equipment') || 
                lowerText.includes('instrument') || 
                lowerText.includes('thiết bị') ||
                lowerText.includes('máy móc') ||
                lowerText.includes('apparatus')) {
          detectedType = 'equipment';
        }
      }

      return res.json({
        success: true,
        message: 'Document analyzed successfully',
        data: {
          ...result,
          detectedType
        }
      });
    } catch (error) {
      console.error('Error analyzing document:', error);
      return res.status(500).json({ success: false, message: 'Failed to analyze document' });
    }
  });

  /**
   * Extract content from document endpoint
   * Extracts and returns the text content from a document
   */
  app.post('/api/document-analysis/extract', isAuthenticated, upload.single('document'), async (req: Request, res: Response) => {
    try {
      // Get the file path either from uploaded file or from request body
      const filePath = req.file ? req.file.path : req.body.filePath;
      
      if (!filePath) {
        return res.status(400).json({ success: false, message: 'No file provided' });
      }

      console.log('File info captured for', path.basename(filePath));
      
      // Extract text content from document
      const content = await extractTextFromDocument(filePath);
      console.log(`Starting document content extraction from file with ${content.length} characters`);
      
      // Extract specific sections using regex patterns
      console.log('Attempting to extract requirements content');
      const requirementsContent = extractRequirementsContent(content);
      
      console.log('Attempting to extract test methods content');
      const testMethodsContent = extractTestMethodsContent(content);
      
      console.log('Attempting to extract procedure details content');
      const detailsContent = extractDetailsContent(content);
      
      // Document analysis results
      const analysis = analyzeDocument(content);
      
      // Detect document type using the same logic
      const lowerText = content.toLowerCase();
      let detectedType = '';
      
      if (lowerText.includes('chemical') || 
          lowerText.includes('reagent') || 
          lowerText.includes('hóa chất') ||
          lowerText.includes('solvent') ||
          lowerText.includes('dung môi') ||
          lowerText.includes('acid') ||
          lowerText.includes('axit')) {
        detectedType = 'chemical';
      } 
      else if (lowerText.includes('reference standard') || 
              lowerText.includes('chất chuẩn') || 
              lowerText.includes('chuẩn đối chiếu') ||
              lowerText.includes('reference substance') ||
              lowerText.includes('usp standard') ||
              lowerText.includes('bp standard') ||
              lowerText.includes('ep standard')) {
        detectedType = 'standard';
      }
      else if (lowerText.includes('equipment') || 
              lowerText.includes('instrument') || 
              lowerText.includes('thiết bị') ||
              lowerText.includes('máy móc') ||
              lowerText.includes('apparatus')) {
        detectedType = 'equipment';
      }
      
      console.log(`Document type detection: detected as "${detectedType}" type`);
      
      // Return all extracted content
      return res.json({
        success: true,
        message: 'Content extracted successfully',
        data: {
          fullContent: stripHtmlTags(content),
          requirements: stripHtmlTags(requirementsContent),
          testMethods: stripHtmlTags(testMethodsContent),
          details: stripHtmlTags(detailsContent),
          analysis,
          detectedType
        }
      });
    } catch (error) {
      console.error('Error extracting content:', error);
      return res.status(500).json({ success: false, message: 'Failed to extract document content' });
    }
  });

  /**
   * Delete uploaded document endpoint
   */
  app.delete('/api/documents/:filename', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { filename } = req.params;
      const filePath = path.join(process.cwd(), 'uploads', filename);

      // Check if file exists
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, message: 'File not found' });
      }

      // Delete the file
      fs.unlinkSync(filePath);

      return res.json({
        success: true,
        message: 'File deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting document:', error);
      return res.status(500).json({ success: false, message: 'Failed to delete document' });
    }
  });

  console.log('JavaScript document analysis routes registered');
}