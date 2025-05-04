#!/usr/bin/env python3
"""
Python NLP API Server
This script provides a Flask API server for document analysis with NLP.
"""

import os
import sys
import json
import logging
import tempfile
from pathlib import Path

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Set up Flask
from flask import Flask, request, jsonify
from flask_cors import CORS

# Import document analyzer
from document_analyzer import DocumentAnalyzer

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Create document analyzer instance
analyzer = DocumentAnalyzer()

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint to verify the API is running"""
    return jsonify({
        'status': 'ok',
        'message': 'Document analysis API is running'
    })

@app.route('/api/analyze', methods=['POST'])
def analyze_document():
    """Analyze a document file using NLP techniques"""
    try:
        data = request.json
        
        if not data or 'file_path' not in data:
            return jsonify({
                'success': False,
                'error': 'File path is required'
            }), 400
        
        file_path = data['file_path']
        
        # Verify file exists
        if not os.path.exists(file_path):
            return jsonify({
                'success': False,
                'error': f'File not found at path: {file_path}'
            }), 404
        
        # Get file type
        _, file_extension = os.path.splitext(file_path)
        file_extension = file_extension.lower()
        
        # Check if supported file type
        if file_extension not in ['.pdf', '.doc', '.docx']:
            return jsonify({
                'success': False,
                'error': f'Unsupported file type: {file_extension}'
            }), 400
        
        logger.info(f"Analyzing document: {file_path}")
        
        # Process document
        analysis_result = analyzer.analyze_document(file_path)
        
        logger.info(f"Analysis completed for: {file_path}")
        
        return jsonify({
            'success': True,
            'analysis': analysis_result
        })
        
    except Exception as e:
        logger.exception("Error analyzing document")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    # Get port from command line or use default
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5001
    
    logger.info(f"Starting document analysis API on port {port}")
    app.run(host='0.0.0.0', port=port, debug=True)