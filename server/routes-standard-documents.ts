/**
 * Routes for standard documents management
 * These endpoints handle uploading, retrieving, and managing standard documents
 */
import type { Express, Request, Response } from "express";
import { storage } from "./storage";
import multer from "multer";
import path from "path";
import fs from "fs";
import { isAuthenticated } from "./middleware";
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import axios from 'axios';
import { diffChars, diffWords, diffLines } from 'diff';
import * as textract from 'textract';
import mammoth from 'mammoth';

interface DocumentInfo {
  id: number;
  version: string;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
}

interface DiffPart {
  value: string;
  added?: boolean;
  removed?: boolean;
}

interface DiffStats {
  added: number;
  removed: number;
  unchanged: number;
  total: number;
  addedPercentage: string | number;
  removedPercentage: string | number;
  unchangedPercentage: string | number;
}

interface DocumentComparison {
  document1: DocumentInfo;
  document2: DocumentInfo;
  charDiff: DiffPart[];
  wordDiff: DiffPart[];
  lineDiff: DiffPart[];
  stats: {
    characters: DiffStats;
    words: DiffStats;
    lines: DiffStats;
  };
  summary: {
    addedLines: number;
    removedLines: number;
    totalChangedLines: number;
  };
  status: string;
}

// Fix for __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Import enhanced regex-based document analyzer
import { analyzeDocument as enhancedAnalyzeDocument } from './routes-document-analysis';

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', 'uploads', 'standards');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

/**
 * Helper function to analyze a document using enhanced regex-based analysis
 * @param filePath Path to the document file
 * @returns Analysis result
 */
async function analyzeDocument(filePath: string) {
  try {
    console.log(`Analyzing document using enhanced regex patterns: ${filePath}`);
    
    // Use the enhanced document analysis with regex patterns
    const documentType = 'standard'; // Default type for standards
    const analysisResult = await enhancedAnalyzeDocument(filePath, documentType);
    
    if (analysisResult) {
      console.log('Document analysis successful with JavaScript regex');
      return analysisResult;
    } else {
      console.error('Document analysis failed: No results returned');
      return null;
    }
  } catch (error) {
    console.error('Error analyzing document:', error);
    return null;
  }
}

/**
 * Helper function to extract text content from a document file
 * @param filePath Path to the document file
 * @returns Extracted text content as a string
 */
async function extractTextFromDocument(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      console.log(`Extracting text from document: ${filePath}`);
      const fileExtension = path.extname(filePath).toLowerCase();
      
      // For Word documents, use mammoth
      if (fileExtension === '.docx' || fileExtension === '.doc') {
        console.log('Using mammoth for Word document');
        mammoth.extractRawText({ path: filePath })
          .then((result) => {
            resolve(result.value);
          })
          .catch((error) => {
            console.error('Error extracting text with mammoth:', error);
            // Fallback to textract if mammoth fails
            textract.fromFileWithPath(filePath, (error: Error, text: string) => {
              if (error) {
                console.error('Error extracting text with textract:', error);
                reject(error);
              } else {
                resolve(text);
              }
            });
          });
      } 
      // For other document types, use textract
      else {
        console.log('Using textract for document');
        textract.fromFileWithPath(filePath, (error: Error, text: string) => {
          if (error) {
            console.error('Error extracting text with textract:', error);
            reject(error);
          } else {
            resolve(text);
          }
        });
      }
    } catch (error) {
      console.error('Error in extractTextFromDocument:', error);
      reject(error);
    }
  });
}

// Configure multer for document uploads
const storage_config = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    // Create a unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const fileExt = path.extname(file.originalname);
    cb(null, 'std-' + uniqueSuffix + fileExt);
  }
});

// Configure file filter to only accept PDF and DOC/DOCX files
const fileFilter = function (req: Express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback) {
  // Accept PDF and DOC/DOCX files
  if (
    file.mimetype === 'application/pdf' || 
    file.mimetype === 'application/msword' || 
    file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận file PDF, DOC hoặc DOCX'));
  }
};

const upload = multer({ 
  storage: storage_config, 
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
});

// Create a standard document schema in the database if it doesn't exist
async function ensureStandardDocumentsTable() {
  try {
    const db = await storage.getDB();
    
    // Use db.exec to run DDL statements since prepare is for SQLite statements
    const tableExists = db.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name='standard_documents'
    `).get();

    if (!tableExists) {
      db.prepare(`
        CREATE TABLE standard_documents (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code TEXT NOT NULL,
          name TEXT NOT NULL,
          version TEXT NOT NULL,
          product_id INTEGER,
          file_path TEXT NOT NULL,
          file_name TEXT NOT NULL,
          file_type TEXT NOT NULL,
          file_size INTEGER NOT NULL,
          description TEXT,
          status TEXT DEFAULT 'draft',
          uploaded_by INTEGER NOT NULL,
          uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (product_id) REFERENCES products(id),
          FOREIGN KEY (uploaded_by) REFERENCES users(id)
        )
      `).run();
      
      console.log('Created standard_documents table');
      
      // Create index for faster lookups
      db.prepare(`
        CREATE INDEX idx_standard_documents_product_id 
        ON standard_documents(product_id)
      `).run();
      
      // Create versions table for tracking document versions
      db.prepare(`
        CREATE TABLE standard_document_versions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          standard_id INTEGER NOT NULL,
          version TEXT NOT NULL,
          file_path TEXT NOT NULL,
          file_name TEXT NOT NULL,
          file_size INTEGER NOT NULL,
          change_notes TEXT,
          uploaded_by INTEGER NOT NULL,
          uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (standard_id) REFERENCES standard_documents(id),
          FOREIGN KEY (uploaded_by) REFERENCES users(id)
        )
      `).run();
      
      console.log('Created standard_document_versions table');
    }
  } catch (error) {
    console.error('Error ensuring standard documents tables:', error);
  }
}

export function registerStandardDocumentRoutes(app: Express) {
  
  /**
   * Trang web xem tài liệu tiêu chuẩn
   */
  app.get('/view-standard', async (req: Request, res: Response) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'standard-view.html'));
  });
  
  /**
   * Trang web upload tài liệu tiêu chuẩn
   */
  app.get('/upload-standard', async (req: Request, res: Response) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'upload-standard.html'));
  });
  
  /**
   * Trang web hiển thị các liên kết đến tài liệu
   */
  app.get('/links', async (req: Request, res: Response) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'links.html'));
  });
  // Ensure the database tables exist
  ensureStandardDocumentsTable();
  
  /**
   * Get all standard documents
   */
  app.get('/api/standards/documents', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const db = await storage.getDB();
      const documents = db.prepare(`
        SELECT * FROM standard_documents
        ORDER BY uploaded_at DESC
      `).all();
      
      res.status(200).json({
        success: true,
        documents
      });
    } catch (error: any) {
      console.error('Error fetching standard documents:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch standard documents'
      });
    }
  });
  
  /**
   * Get standard document by ID
   */
  app.get('/api/standards/documents/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      if (isNaN(documentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid document ID'
        });
      }
      
      const db = await storage.getDB();
      const document = db.prepare(`
        SELECT * FROM standard_documents
        WHERE id = ?
      `).get(documentId);
      
      if (!document) {
        return res.status(404).json({
          success: false,
          message: 'Document not found'
        });
      }
      
      // Get all versions of this document
      const versions = db.prepare(`
        SELECT * FROM standard_document_versions
        WHERE standard_id = ?
        ORDER BY uploaded_at DESC
      `).all(documentId);
      
      res.status(200).json({
        success: true,
        document,
        versions
      });
    } catch (error: any) {
      console.error('Error fetching standard document:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch standard document'
      });
    }
  });
  
  /**
   * Create a new standard document
   */
  app.post('/api/standards/documents', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const {
        code,
        name,
        version,
        productId,
        filePath,
        fileName,
        fileType,
        fileSize,
        description,
        status = 'draft'
      } = req.body;
      
      // Validate required fields
      if (!code || !name || !version || !filePath || !fileName || !fileType) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields'
        });
      }
      
      const db = await storage.getDB();
      
      // Check if a document with the same code already exists
      const existingDocuments = db.prepare(`
        SELECT id, version FROM standard_documents
        WHERE code = ?
        ORDER BY uploaded_at DESC
      `).all(code);
      
      let previousVersionId = null;
      let isNewVersion = false;
      
      if (existingDocuments && existingDocuments.length > 0) {
        // This is a new version of an existing standard
        isNewVersion = true;
        previousVersionId = existingDocuments[0].id;
        
        // Check if this exact version already exists
        const exactVersionExists = existingDocuments.some(doc => doc.version === version);
        if (exactVersionExists) {
          return res.status(400).json({
            success: false,
            message: `Version ${version} already exists for standard code ${code}`
          });
        }
      }
      
      // Extract content from file if available
      let contentText = req.body.contentText || '';
      if (filePath && fs.existsSync(filePath)) {
        try {
          contentText = await extractTextFromDocument(filePath);
          console.log(`Extracted ${contentText.length} characters from ${fileName}`);
        } catch (error) {
          console.error(`Error extracting text from ${fileName}:`, error);
          // Continue even if extraction fails
        }
      }
      
      // Make sure the content_text column exists
      try {
        const columnExists = db.prepare(`
          PRAGMA table_info(standard_documents)
        `).all().some(col => col.name === 'content_text');
        
        if (!columnExists) {
          db.prepare(`
            ALTER TABLE standard_documents
            ADD COLUMN content_text TEXT
          `).run();
          console.log('Added content_text column to standard_documents table');
        }
      } catch (error) {
        console.error('Error checking/adding content_text column:', error);
      }

      // Insert the new document with content text
      const result = db.prepare(`
        INSERT INTO standard_documents (
          code, name, version, product_id, file_path, file_name, file_type, file_size,
          description, status, uploaded_by, content_text
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        code,
        name,
        version,
        productId || null,
        filePath,
        fileName,
        fileType,
        fileSize,
        description || null,
        status,
        req.user!.id,
        contentText
      );
      
      const newDocumentId = result.lastInsertRowid;
      
      // Log the activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'CREATE',
        entityType: 'standard_document',
        details: {
          documentId: newDocumentId as number,
          code,
          name,
          version,
          fileName,
          isNewVersion
        }
      });
      
      // If this is a new version of an existing standard document, include comparison info
      if (isNewVersion && previousVersionId) {
        res.status(201).json({
          success: true,
          message: 'New standard version created successfully',
          documentId: newDocumentId,
          isNewVersion: true,
          previousVersionId,
          comparisonUrl: `/standards/document-comparison?doc1=${previousVersionId}&doc2=${newDocumentId}`,
          comparisonAvailable: true
        });
      } else {
        res.status(201).json({
          success: true,
          message: 'Standard document created successfully',
          documentId: newDocumentId,
          isNewVersion: false
        });
      }
    } catch (error: any) {
      console.error('Error creating standard document:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to create standard document'
      });
    }
  });
  
  /**
   * Update a standard document
   */
  app.put('/api/standards/documents/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      if (isNaN(documentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid document ID'
        });
      }
      
      const {
        name,
        productId,
        description,
        status
      } = req.body;
      
      const db = await storage.getDB();
      
      // Check if the document exists
      const document = db.prepare(`
        SELECT * FROM standard_documents
        WHERE id = ?
      `).get(documentId);
      
      if (!document) {
        return res.status(404).json({
          success: false,
          message: 'Document not found'
        });
      }
      
      // Update the document
      db.prepare(`
        UPDATE standard_documents
        SET 
          name = COALESCE(?, name),
          product_id = COALESCE(?, product_id),
          description = COALESCE(?, description),
          status = COALESCE(?, status)
        WHERE id = ?
      `).run(
        name || null,
        productId || null,
        description !== undefined ? description : null,
        status || null,
        documentId
      );
      
      // Log the activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'UPDATE',
        entityType: 'standard_document',
        details: {
          documentId, 
          name,
          productId,
          description,
          status
        }
      });
      
      res.status(200).json({
        success: true,
        message: 'Standard document updated successfully'
      });
    } catch (error: any) {
      console.error('Error updating standard document:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to update standard document'
      });
    }
  });
  
  /**
   * Upload a new version of a standard document
   */
  app.post('/api/standards/documents/:id/versions', isAuthenticated, upload.single('document'), async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      if (isNaN(documentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid document ID'
        });
      }
      
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }
      
      const { version, changeNotes } = req.body;
      
      if (!version) {
        return res.status(400).json({
          success: false,
          message: 'Version is required'
        });
      }
      
      const db = await storage.getDB();
      
      // Check if the document exists
      const document = db.prepare(`
        SELECT * FROM standard_documents
        WHERE id = ?
      `).get(documentId);
      
      if (!document) {
        return res.status(404).json({
          success: false,
          message: 'Document not found'
        });
      }
      
      // Extract text content from the document
      let extractedContent = '';
      try {
        extractedContent = await extractTextFromDocument(req.file.path);
        console.log(`Extracted ${extractedContent.length} characters from ${req.file.originalname}`);
      } catch (error) {
        console.error(`Error extracting text from ${req.file.originalname}:`, error);
        // Continue even if extraction fails - we'll just have empty content
      }
      
      // Create a content_text column if it doesn't exist in standard_document_versions
      try {
        const columnExists = db.prepare(`
          PRAGMA table_info(standard_document_versions)
        `).all().some(col => col.name === 'content_text');
        
        if (!columnExists) {
          db.prepare(`
            ALTER TABLE standard_document_versions
            ADD COLUMN content_text TEXT
          `).run();
          console.log('Added content_text column to standard_document_versions table');
        }
      } catch (error) {
        console.error('Error checking/adding content_text column:', error);
      }
      
      // Create a content_text column if it doesn't exist in standard_documents
      try {
        const columnExists = db.prepare(`
          PRAGMA table_info(standard_documents)
        `).all().some(col => col.name === 'content_text');
        
        if (!columnExists) {
          db.prepare(`
            ALTER TABLE standard_documents
            ADD COLUMN content_text TEXT
          `).run();
          console.log('Added content_text column to standard_documents table');
        }
      } catch (error) {
        console.error('Error checking/adding content_text column:', error);
      }
      
      // Insert the new version including text content
      const result = db.prepare(`
        INSERT INTO standard_document_versions (
          standard_id, version, file_path, file_name, file_size, change_notes, uploaded_by, content_text
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        documentId,
        version,
        req.file.path,
        req.file.originalname,
        req.file.size,
        changeNotes || null,
        req.user!.id,
        extractedContent
      );
      
      // Update the document with the new version info including text content
      db.prepare(`
        UPDATE standard_documents
        SET 
          version = ?,
          file_path = ?,
          file_name = ?,
          file_type = ?,
          file_size = ?,
          content_text = ?
        WHERE id = ?
      `).run(
        version,
        req.file.path,
        req.file.originalname,
        req.file.mimetype,
        req.file.size,
        extractedContent,
        documentId
      );
      
      // Log the activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'VERSION',
        entityType: 'standard_document',
        details: {
          documentId,
          version,
          fileName: req.file.originalname,
          changeNotes,
          contentLength: extractedContent.length
        }
      });
      
      res.status(201).json({
        success: true,
        message: 'Document version uploaded successfully',
        versionId: result.lastInsertRowid
      });
    } catch (error: any) {
      console.error('Error uploading document version:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to upload document version'
      });
    }
  });
  
  /**
   * Get content of a standard document for viewing
   */
  app.get('/api/documents/content/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      if (isNaN(documentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid document ID'
        });
      }
      
      const db = await storage.getDB();
      const document = db.prepare(`
        SELECT * FROM standard_documents
        WHERE id = ?
      `).get(documentId);
      
      if (!document) {
        return res.status(404).json({
          success: false,
          message: 'Document not found'
        });
      }
      
      // Đảm bảo document có đầy đủ thuộc tính
      if (!document.file_path) {
        return res.status(400).json({
          success: false,
          message: 'Document file path is missing'
        });
      }
      
      // Check if the file exists
      if (!fs.existsSync(document.file_path)) {
        return res.status(404).json({
          success: false,
          message: 'File not found on server'
        });
      }
      
      // Try to read file content with appropriate library based on file type
      let fileContent = "";
      try {
        // For PDF files
        if (document.file_type && document.file_type.includes('pdf')) {
          // Dynamically import pdf-parse
          try {
            const pdfParse = require('pdf-parse');
            const dataBuffer = fs.readFileSync(document.file_path);
            const data = await pdfParse(dataBuffer);
            fileContent = data.text;
          } catch (importError) {
            console.error('Error importing pdf-parse:', importError);
            fileContent = "Không thể đọc file PDF. Thư viện pdf-parse không khả dụng.";
          }
        } 
        // For DOCX and other document formats
        else {
          // Dynamically import textract
          try {
            const textract = require('textract');
            fileContent = await new Promise((resolve, reject) => {
              textract.fromFileWithPath(document.file_path, (error: Error, text: string) => {
                if (error) reject(error);
                else resolve(text);
              });
            });
          } catch (importError) {
            console.error('Error importing textract:', importError);
            fileContent = "Không thể đọc file DOC/DOCX. Thư viện textract không khả dụng.";
          }
        }
      } catch (error) {
        console.error('Error extracting text:', error);
        fileContent = "Không thể đọc nội dung tệp tin. Vui lòng tải xuống để xem.";
      }
      
      // Log the view activity if user exists
      if (req.user) {
        try {
          await storage.createActivityLog({
            userId: req.user.id,
            action: 'VIEW',
            entityType: 'standard_document',
            details: {
              documentId,
              fileName: document.file_name || 'unknown'
            }
          });
        } catch (logError) {
          console.error('Error logging activity:', logError);
          // Continue even if logging fails
        }
      }
      
      res.status(200).json({
        success: true,
        document,
        fileContent
      });
    } catch (error: any) {
      console.error('Error getting document content:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to retrieve document content'
      });
    }
  });

  /**
   * View a document file directly (without downloading) via standard documents
   * Không yêu cầu xác thực để dễ dàng xem trước
   */
  app.get('/api/standard-documents/view/:id', async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      if (isNaN(documentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid document ID'
        });
      }
      
      const db = await storage.getDB();
      const document = db.prepare(`
        SELECT * FROM standard_documents
        WHERE id = ?
      `).get(documentId);
      
      if (!document) {
        // Thử tìm thông tin tiêu chuẩn trong bảng standards để lấy ID
        const standard = db.prepare(`SELECT * FROM standards WHERE id = ?`).get(documentId);
        
        if (standard) {
          // Tìm tài liệu liên kết với tiêu chuẩn này
          const linkedDocument = db.prepare(`
            SELECT * FROM standard_documents 
            WHERE code = ? OR name LIKE ? 
            ORDER BY uploaded_at DESC LIMIT 1
          `).get(standard.code, `%${standard.name}%`);
          
          if (linkedDocument) {
            // Sử dụng tài liệu liên kết nếu tìm thấy
            return res.redirect(`/api/standard-documents/view/${linkedDocument.id}`);
          }
        }
        
        return res.status(404).json({
          success: false,
          message: 'Document not found'
        });
      }
      
      // Đảm bảo document có đầy đủ thuộc tính
      if (!document.file_path) {
        return res.status(400).json({
          success: false,
          message: 'Document file path is missing'
        });
      }
      
      // Check if the file exists
      if (!fs.existsSync(document.file_path)) {
        return res.status(404).json({
          success: false,
          message: 'File not found on server'
        });
      }
      
      // Set appropriate headers for viewing (not downloading)
      if (document.file_type) {
        res.setHeader('Content-Type', document.file_type);
      }
      
      // Stream the file to the response
      const fileStream = fs.createReadStream(document.file_path);
      fileStream.pipe(res);
      
      // Log the view activity if user exists
      if (req.user) {
        try {
          await storage.createActivityLog({
            userId: req.user.id,
            action: 'VIEW',
            entityType: 'standard_document',
            details: {
              documentId,
              fileName: document.file_name || 'unknown'
            }
          });
        } catch (logError) {
          console.error('Error logging view activity:', logError);
          // Continue even if logging fails
        }
      }
    } catch (error: any) {
      console.error('Error viewing document:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to view document'
      });
    }
  });

  /**
   * Download a standard document
   */
  app.get('/api/documents/download/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      if (isNaN(documentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid document ID'
        });
      }
      
      const db = await storage.getDB();
      const document = db.prepare(`
        SELECT * FROM standard_documents
        WHERE id = ?
      `).get(documentId);
      
      if (!document) {
        return res.status(404).json({
          success: false,
          message: 'Document not found'
        });
      }
      
      // Đảm bảo document có đầy đủ thuộc tính
      if (!document.file_path) {
        return res.status(400).json({
          success: false,
          message: 'Document file path is missing'
        });
      }
      
      // Check if the file exists
      if (!fs.existsSync(document.file_path)) {
        return res.status(404).json({
          success: false,
          message: 'File not found on server'
        });
      }
      
      // Set appropriate headers for download
      if (document.file_type) {
        res.setHeader('Content-Type', document.file_type);
      }
      res.setHeader('Content-Disposition', `attachment; filename="${document.file_name || 'document.pdf'}"`);
      
      // Stream the file to the response
      const fileStream = fs.createReadStream(document.file_path);
      fileStream.pipe(res);
      
      // Log the download activity if user exists
      if (req.user) {
        try {
          await storage.createActivityLog({
            userId: req.user.id,
            action: 'DOWNLOAD',
            entityType: 'standard_document',
            details: {
              documentId,
              fileName: document.file_name || 'unknown'
            }
          });
        } catch (logError) {
          console.error('Error logging download activity:', logError);
          // Continue even if logging fails
        }
      }
    } catch (error: any) {
      console.error('Error downloading document:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to download document'
      });
    }
  });
  
  /**
   * Upload a document file
   */
  app.post('/api/documents/upload', isAuthenticated, upload.single('document'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }
      
      // Extract raw text content from the document
      let extractedContent = '';
      try {
        extractedContent = await extractTextFromDocument(req.file.path);
        console.log(`Extracted ${extractedContent.length} characters from ${req.file.originalname}`);
      } catch (error) {
        console.error(`Error extracting text from ${req.file.originalname}:`, error);
        // Continue even if extraction fails - we'll just have empty content
      }
      
      // Analyze the document to extract structured content
      const analysisResult = await analyzeDocument(req.file.path);
      
      // Create a file info object with the extracted content preview
      const fileInfo = {
        ...req.file,
        extractedContentLength: extractedContent.length,
        extractedContentPreview: extractedContent.substring(0, 500) + (extractedContent.length > 500 ? '...' : '') // Preview of content
      };
      
      // Log the activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'UPLOAD_ANALYZE',
        entityType: 'document',
        details: {
          fileName: req.file.originalname,
          fileSize: req.file.size,
          fileType: req.file.mimetype,
          contentLength: extractedContent.length,
          analysisSuccess: !!analysisResult
        }
      });
      
      // Return the file information and analysis results
      res.status(200).json({
        success: true,
        message: 'File uploaded and analyzed successfully',
        file: fileInfo,
        analysis: analysisResult,
        extractedContent: {
          length: extractedContent.length,
          preview: extractedContent.substring(0, 500) + (extractedContent.length > 500 ? '...' : '')
        }
      });
    } catch (error: any) {
      console.error('Error uploading or analyzing file:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to upload or analyze file'
      });
    }
  });
  
  /**
   * Analyze an existing document to extract content
   */
  app.post('/api/documents/analyze/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      if (isNaN(documentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid document ID'
        });
      }
      
      const db = await storage.getDB();
      const document = db.prepare(`
        SELECT * FROM standard_documents
        WHERE id = ?
      `).get(documentId);
      
      if (!document || !document.file_path) {
        return res.status(404).json({
          success: false,
          message: 'Document not found or file path missing'
        });
      }
      
      if (!fs.existsSync(document.file_path)) {
        return res.status(404).json({
          success: false,
          message: 'Document file not found on server'
        });
      }
      
      // Extract raw text content from the document
      let extractedContent = '';
      try {
        extractedContent = await extractTextFromDocument(document.file_path);
        console.log(`Extracted ${extractedContent.length} characters from ${document.file_name}`);
      } catch (error) {
        console.error(`Error extracting text from ${document.file_name}:`, error);
        // Continue even if extraction fails - we'll just have empty content
      }
      
      // Analyze the document to extract structured content
      const analysisResult = await analyzeDocument(document.file_path);
      
      // Create a content_text column if it doesn't exist in standard_documents
      try {
        const columnExists = db.prepare(`
          PRAGMA table_info(standard_documents)
        `).all().some(col => col.name === 'content_text');
        
        if (!columnExists) {
          db.prepare(`
            ALTER TABLE standard_documents
            ADD COLUMN content_text TEXT
          `).run();
          console.log('Added content_text column to standard_documents table');
        }
      } catch (error) {
        console.error('Error checking/adding content_text column:', error);
      }
      
      // Update the document with the extracted content
      if (extractedContent) {
        try {
          db.prepare(`
            UPDATE standard_documents
            SET content_text = ?
            WHERE id = ?
          `).run(extractedContent, documentId);
          console.log(`Updated document ${documentId} with extracted content (${extractedContent.length} characters)`);
        } catch (error) {
          console.error('Error updating document with extracted content:', error);
        }
      }
      
      // Log the activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'ANALYZE',
        entityType: 'standard_document',
        details: {
          documentId,
          fileName: document.file_name || 'unknown',
          extractedContentLength: extractedContent.length,
          analysisSuccess: !!analysisResult
        }
      });
      
      res.status(200).json({
        success: true,
        message: 'Document analyzed successfully',
        documentId,
        contentLength: extractedContent.length,
        contentPreview: extractedContent.substring(0, 500) + (extractedContent.length > 500 ? '...' : ''),
        analysis: analysisResult
      });
    } catch (error: any) {
      console.error('Error analyzing document:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to analyze document'
      });
    }
  });

  /**
   * Compare two versions of a standard document
   * This is a placeholder for future implementation
   */
  /**
   * Helper function to calculate diff statistics
   */
  function calculateDiffStats(diff: DiffPart[]): DiffStats {
    let added = 0;
    let removed = 0;
    let unchanged = 0;
    
    for (const part of diff) {
      const length = part.value.length;
      if (part.added) {
        added += length;
      } else if (part.removed) {
        removed += length;
      } else {
        unchanged += length;
      }
    }
    
    const total = added + removed + unchanged;
    
    // Calculate percentages with one decimal place
    const addedPercentage = total > 0 ? Math.round((added / total) * 1000) / 10 : 0;
    const removedPercentage = total > 0 ? Math.round((removed / total) * 1000) / 10 : 0;
    const unchangedPercentage = total > 0 ? Math.round((unchanged / total) * 1000) / 10 : 0;
    
    return {
      added,
      removed,
      unchanged,
      total,
      addedPercentage,
      removedPercentage,
      unchangedPercentage
    };
  }

  app.post('/api/standards/documents/compare', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { document1Id, document2Id } = req.body;
      
      if (!document1Id || !document2Id) {
        return res.status(400).json({
          success: false,
          message: 'Two document IDs are required for comparison'
        });
      }
      
      const db = await storage.getDB();
      
      // Get document 1
      const doc1 = db.prepare(`
        SELECT * FROM standard_documents
        WHERE id = ?
      `).get(document1Id);
      
      // Get document 2
      const doc2 = db.prepare(`
        SELECT * FROM standard_documents
        WHERE id = ?
      `).get(document2Id);
      
      if (!doc1 || !doc2) {
        return res.status(404).json({
          success: false,
          message: 'One or both documents not found'
        });
      }
      
      // Ensure we have content_text for comparison
      let content1: string = doc1.content_text || '';
      let content2: string = doc2.content_text || '';
      
      // If content_text is missing but we have files, extract from files
      if ((!content1 || !content2) && (doc1.file_path && doc2.file_path)) {
        console.log('Content text missing, extracting from files...');
        
        try {
          // Extract and save content1 if needed
          if (!content1 && fs.existsSync(doc1.file_path)) {
            content1 = await extractTextFromDocument(doc1.file_path);
            
            // Save the extracted content to the database
            db.prepare(`
              UPDATE standard_documents
              SET content_text = ?
              WHERE id = ?
            `).run(content1, doc1.id);
            
            console.log(`Extracted and saved ${content1.length} characters for document 1`);
          }
          
          // Extract and save content2 if needed
          if (!content2 && fs.existsSync(doc2.file_path)) {
            content2 = await extractTextFromDocument(doc2.file_path);
            
            // Save the extracted content to the database
            db.prepare(`
              UPDATE standard_documents
              SET content_text = ?
              WHERE id = ?
            `).run(content2, doc2.id);
            
            console.log(`Extracted and saved ${content2.length} characters for document 2`);
          }
        } catch (error) {
          console.error('Error extracting text from documents:', error);
          return res.status(500).json({
            success: false,
            message: 'Failed to extract text from documents'
          });
        }
      }
      
      // Check if we have content to compare
      if (!content1 || !content2) {
        return res.status(400).json({
          success: false,
          message: 'Document content is missing and could not be extracted'
        });
      }
      
      // Perform comparisons at different levels
      const charDiff = diffChars(content1, content2);
      const wordDiff = diffWords(content1, content2);
      const lineDiff = diffLines(content1, content2);
      
      // Format the differences for display
      const formatDiff = (diff: any[]) => {
        return diff.map(part => ({
          value: part.value,
          added: part.added || false,
          removed: part.removed || false
        }));
      };
      
      // Calculate statistics
      const calculateStats = (diff: any[]) => {
        let added = 0, removed = 0, unchanged = 0;
        
        diff.forEach(part => {
          const count = part.value.length;
          if (part.added) added += count;
          else if (part.removed) removed += count;
          else unchanged += count;
        });
        
        const total = added + removed + unchanged;
        return {
          added,
          removed,
          unchanged,
          total,
          addedPercentage: total > 0 ? (added / total * 100).toFixed(2) : 0,
          removedPercentage: total > 0 ? (removed / total * 100).toFixed(2) : 0,
          unchangedPercentage: total > 0 ? (unchanged / total * 100).toFixed(2) : 0
        };
      };
      
      // Create a summary of changes
      const charStats = calculateStats(charDiff);
      const wordStats = calculateStats(wordDiff);
      const lineStats = calculateStats(lineDiff);
      
      // Identify sections with the most changes
      const lineChanges = lineDiff.filter(part => part.added || part.removed);
      
      // Get document metadata
      const doc1Info = {
        id: doc1.id,
        version: doc1.version,
        fileName: doc1.file_name,
        fileSize: doc1.file_size,
        uploadedAt: doc1.uploaded_at
      };
      
      const doc2Info = {
        id: doc2.id,
        version: doc2.version,
        fileName: doc2.file_name,
        fileSize: doc2.file_size,
        uploadedAt: doc2.uploaded_at
      };
      
      // Return comparison results
      res.status(200).json({
        success: true,
        message: 'Documents compared successfully',
        comparison: {
          document1: doc1Info,
          document2: doc2Info,
          charDiff: formatDiff(charDiff),
          wordDiff: formatDiff(wordDiff),
          lineDiff: formatDiff(lineDiff),
          stats: {
            characters: charStats,
            words: wordStats,
            lines: lineStats
          },
          summary: {
            addedLines: lineChanges.filter(part => part.added).length,
            removedLines: lineChanges.filter(part => part.removed).length,
            totalChangedLines: lineChanges.length
          },
          status: 'completed'
        }
      });
    } catch (error: any) {
      console.error('Error comparing document versions:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to compare document versions'
      });
    }
  });
}