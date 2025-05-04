/**
 * Enhanced Document Analysis Routes
 * This file replaces the Python NLP API with JavaScript regex-based document analysis
 */

import type { Express, Request, Response } from "express";
import path from 'path';
import fs from 'fs';
// Import required interfaces from schema file
import { type ActivityLog, type InsertActivityLog } from "@shared/schema";
import { storage } from "./storage";

// Import the analyzeDocument function from routes-document-analysis
import { analyzeDocument } from './routes-document-analysis';

/**
 * Dummy function to maintain API compatibility
 * This is kept to avoid breaking any imports elsewhere in the codebase
 */
export function startPythonNlpApi() {
  console.log('JavaScript document analysis is ready (replaced Python NLP)');
  return;
}

/**
 * Helper function to extract/generate document code
 */
function extractDocumentCode(data: any) {
  if (data && data.code) {
    return data.code;
  }
  
  // Generate a fallback code if needed
  return generateFallbackCode();
}

/**
 * Generate a fallback code when extraction fails
 */
function generateFallbackCode(code = null) {
  if (code) return code;
  
  // Generate a random code
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const randomLetters = Array(3).fill(0).map(() => 
    letters.charAt(Math.floor(Math.random() * letters.length))
  ).join('');
  
  const randomNumber = Math.floor(1000 + Math.random() * 9000);
  return `${randomLetters}-${randomNumber}`;
}

/**
 * Register routes for enhanced document analysis
 * This replaces the previous Python NLP analysis with JavaScript regex-based analysis
 */
export function registerPythonNlpRoutes(app: Express) {
  /**
   * Analyze document with advanced regex patterns
   * Uses enhanced JavaScript regex for structural document analysis
   */
  app.post('/api/documents/analyze-nlp', async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    
    try {
      const { filePath } = req.body;
      const documentType = req.body.documentType || 'standard';
      
      if (!filePath) {
        return res.status(400).json({ 
          success: false, 
          message: 'File path is required' 
        });
      }
      
      // Check if the file exists
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ 
          success: false, 
          message: 'File not found' 
        });
      }
      
      // Process the document using enhanced JavaScript regex analysis
      console.log('Analyzing document with enhanced JavaScript regex patterns');
      const analysisResult = await analyzeDocument(filePath, documentType);
      
      if (!analysisResult) {
        throw new Error('Analysis failed - no results returned');
      }
      
      // Log the activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'ANALYZE_DOCUMENT_ADVANCED',
        entityType: 'document',
        details: {
          filePath,
          documentTitle: analysisResult.title || path.basename(filePath),
          code: extractDocumentCode(analysisResult)
        }
      });
      
      // Return the analysis results
      return res.json({
        success: true,
        analysis: analysisResult
      });
      
    } catch (error) {
      console.error('Error during document analysis:', error);
      
      return res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'An error occurred during document analysis'
      });
    }
  });
}