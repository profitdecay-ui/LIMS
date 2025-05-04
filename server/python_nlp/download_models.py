"""
Download required NLP models
This script downloads the necessary NLP models for document analysis
"""

import os
import nltk
import spacy
import logging

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def download_models():
    """
    Download required NLP models and resources
    """
    # Download spaCy model
    try:
        logger.info("Checking spaCy model...")
        spacy.load("en_core_web_sm")
        logger.info("spaCy model already installed")
    except OSError:
        logger.info("Downloading spaCy model...")
        spacy.cli.download("en_core_web_sm")
        logger.info("spaCy model downloaded successfully")
    
    # Download NLTK resources
    try:
        logger.info("Checking NLTK resources...")
        nltk.data.find('tokenizers/punkt')
        nltk.data.find('corpora/stopwords')
        logger.info("NLTK resources already installed")
    except LookupError:
        logger.info("Downloading NLTK resources...")
        nltk.download('punkt')
        nltk.download('stopwords')
        logger.info("NLTK resources downloaded successfully")

if __name__ == "__main__":
    download_models()