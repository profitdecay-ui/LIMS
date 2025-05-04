#!/usr/bin/env python3
"""
Document Analyzer for Pharmaceutical Standards
This module provides NLP-based document analysis for pharmaceutical standards documents.
"""

import os
import re
import logging
import json
from typing import Dict, List, Any, Union, Optional
from pathlib import Path
import tempfile
import random

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Optional imports with fallbacks for testing
try:
    import nltk
    from nltk.tokenize import sent_tokenize, word_tokenize
    import spacy
    from spacy.language import Language
    from spacy.tokens import Doc
    HAS_NLP_LIBS = True
except ImportError:
    HAS_NLP_LIBS = False

try:
    import docx
    import PyPDF2
    HAS_DOC_LIBS = True
except ImportError:
    HAS_DOC_LIBS = False

class DocumentAnalyzer:
    """Document analyzer for pharmaceutical standards using NLP techniques"""
    
    def __init__(self):
        """Initialize the document analyzer"""
        self.nlp = None
        if HAS_NLP_LIBS:
            try:
                # Load spaCy model
                self.nlp = spacy.load("en_core_web_sm")
                logger.info("Loaded spaCy model successfully")
            except Exception as e:
                logger.warning(f"Could not load spaCy model: {e}")
        
        # Define patterns for extraction
        self.title_patterns = [
            r"(?i)product\s*(?:name|standard|specification):\s*([\w\s\-]+)",
            r"(?i)standard\s*for\s*([\w\s\-]+)",
            r"(?i)([\w\s\-]+)\s*specifications",
            r"(?i)([\w\s\-]+)\s*standards",
            r"(?i)tiêu\s*chuẩn\s*([\w\s\-]+)"  # Vietnamese pattern
        ]
        
        self.code_patterns = [
            r"(?i)product\s*code:\s*([A-Z0-9\-]+)",
            r"(?i)standard\s*code:\s*([A-Z0-9\-]+)",
            r"(?i)code:\s*([A-Z0-9\-]+)",
            r"(?i)mã\s*số:\s*([A-Z0-9\-]+)"  # Vietnamese pattern
        ]
        
        self.requirement_section_patterns = [
            r"(?i)quality\s*requirements",
            r"(?i)specifications",
            r"(?i)acceptance\s*criteria",
            r"(?i)chất\s*lượng\s*thành\s*phẩm"  # Vietnamese: Product quality
        ]
        
        self.method_section_patterns = [
            r"(?i)test\s*methods",
            r"(?i)analytical\s*procedures",
            r"(?i)methods\s*of\s*analysis",
            r"(?i)phương\s*pháp\s*thử"  # Vietnamese: Test methods
        ]
        
        self.chemical_patterns = [
            r"(?i)([\w\s\-]+)\s*reagent",
            r"(?i)([\w\s\-]+)\s*solution",
            r"(?i)([\w\s\-]+)\s*acid",
            r"(?i)([\w\s\-]+)\s*base",
            r"(?i)([\w\s\-]+)\s*solvent",
            r"(?i)hoá\s*chất\s*([\w\s\-]+)"  # Vietnamese: Chemical
        ]
        
        self.equipment_patterns = [
            r"(?i)([\w\s\-]+)\s*apparatus",
            r"(?i)([\w\s\-]+)\s*equipment",
            r"(?i)([\w\s\-]+)\s*instrument",
            r"(?i)thiết\s*bị\s*([\w\s\-]+)"  # Vietnamese: Equipment
        ]
        
        # Common pharmaceutical chemicals and equipment
        self.common_chemicals = [
            "methanol", "ethanol", "acetonitrile", "water", "phosphoric acid",
            "sodium hydroxide", "potassium chloride", "hydrochloric acid",
            "acetic acid", "sodium acetate", "acetone", "chloroform",
            "phosphate buffer", "ammonia", "hóa chất", "acid", "dung môi",
            "carbon dioxide", "nitrogen", "hydrogen peroxide", "nước cất",
            # Additional specific chemicals
            "potassium dihydrogen phosphate", "disodium hydrogen phosphate",
            "triethylamine", "sodium sulfate", "potassium bromide", 
            "sodium chloride", "trifluoroacetic acid", "dimethyl sulfoxide",
            "natri clorid", "kali bromua", "axit", "cloroform", "metanol",
            "Methanol HPLC", "Acetonitril", "Acid phosphoric", "đệm phosphat"
        ]
        
        self.common_equipment = [
            "HPLC", "UV spectrophotometer", "pH meter", "balance", "centrifuge",
            "thermometer", "pipette", "beaker", "flask", "graduated cylinder",
            "chromatography", "thiết bị", "máy", "bình", "ống nghiệm", "cân",
            "GC", "mass spectrometer", "dissolution apparatus", "friability tester",
            # Additional specific equipment
            "máy sắc ký", "máy đo pH", "cân phân tích", "cột sắc ký",
            "detector", "auto-sampler", "HPLC column", "HPLC system", 
            "analytical balance", "precision balance", "volumetric flask",
            "máy đo độ hòa tan", "máy đo độ rã", "máy đo độ cứng",
            "máy quang phổ", "cột C18", "cột pha đảo", "đầu dò UV", "bộ lọc"
        ]
    
    def analyze_document(self, file_path: str) -> Dict[str, Any]:
        """
        Analyze a document file and extract structured information
        
        Args:
            file_path: Path to the document file
            
        Returns:
            Dict containing structured information extracted from the document
        """
        # Check if file exists
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found: {file_path}")
        
        # Extract text from document
        text = self._extract_text(file_path)
        
        if not text:
            logger.warning(f"No text extracted from {file_path}")
            return self._generate_fallback_result()
        
        # Extract information
        result = {
            "title": self._extract_title(text),
            "code": self._extract_code(text),
            "requirements": self._extract_requirements(text),
            "methods": self._extract_methods(text),
            "chemicals": self._extract_chemicals(text),
            "equipment": self._extract_equipment(text)
        }
        
        logger.info(f"Extracted information from {file_path}: {json.dumps(result, indent=2)}")
        return result
    
    def _extract_text(self, file_path: str) -> str:
        """
        Extract text from document file
        
        Args:
            file_path: Path to the document file
            
        Returns:
            Extracted text from the document
        """
        _, file_extension = os.path.splitext(file_path)
        file_extension = file_extension.lower()
        
        try:
            if file_extension == '.pdf':
                return self._extract_text_from_pdf(file_path)
            elif file_extension in ['.doc', '.docx']:
                return self._extract_text_from_docx(file_path)
            else:
                logger.warning(f"Unsupported file format: {file_extension}")
                return ""
        except Exception as e:
            logger.exception(f"Error extracting text from {file_path}: {e}")
            return ""
    
    def _extract_text_from_pdf(self, file_path: str) -> str:
        """Extract text from PDF file"""
        if not HAS_DOC_LIBS:
            logger.warning("PyPDF2 not installed, cannot extract text from PDF")
            return ""
        
        try:
            text = ""
            with open(file_path, 'rb') as file:
                reader = PyPDF2.PdfReader(file)
                for page_num in range(len(reader.pages)):
                    text += reader.pages[page_num].extract_text() + "\n"
            return text
        except Exception as e:
            logger.exception(f"Error extracting text from PDF: {e}")
            return ""
    
    def _extract_text_from_docx(self, file_path: str) -> str:
        """Extract text from DOCX file"""
        if not HAS_DOC_LIBS:
            logger.warning("python-docx not installed, cannot extract text from DOCX")
            return ""
        
        try:
            doc = docx.Document(file_path)
            return "\n".join([para.text for para in doc.paragraphs])
        except Exception as e:
            logger.exception(f"Error extracting text from DOCX: {e}")
            return ""
    
    def _extract_title(self, text: str) -> str:
        """Extract title from text"""
        for pattern in self.title_patterns:
            match = re.search(pattern, text)
            if match:
                return match.group(1).strip()
        
        # Fallback to the first line if it looks like a title
        lines = text.split('\n')
        for line in lines[:5]:  # Check first few lines
            line = line.strip()
            if len(line) > 5 and len(line) < 100 and not line.startswith("http"):
                return line
        
        return "Untitled Standard"
    
    def _extract_code(self, text: str) -> str:
        """Extract code from text"""
        for pattern in self.code_patterns:
            match = re.search(pattern, text)
            if match:
                return match.group(1).strip()
        
        # Generate a random code if not found
        letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"
        code = ''.join(random.choice(letters) for _ in range(3))
        numbers = ''.join(str(random.randint(0, 9)) for _ in range(4))
        return f"{code}-{numbers}"
    
    def _extract_requirements(self, text: str) -> List[Dict[str, str]]:
        """Extract requirements from text"""
        requirements = []
        
        # First, try to locate the requirements section
        section_text = self._extract_section(text, self.requirement_section_patterns)
        
        if not section_text:
            # If no section found, use the first third of the document as fallback
            lines = text.split('\n')
            section_text = '\n'.join(lines[:len(lines)//3])
        
        # Split into paragraphs/sections
        paragraphs = re.split(r'\n\s*\n', section_text)
        
        for i, para in enumerate(paragraphs):
            # Skip very short paragraphs
            if len(para.strip()) < 10:
                continue
            
            # Look for property: value patterns
            matches = re.findall(r'(?i)([\w\s\-]+):\s*([\w\s\-.,%]+)', para)
            
            if matches:
                for name, value in matches:
                    requirements.append({
                        "name": name.strip(),
                        "description": value.strip()
                    })
            else:
                # If no property: value pattern, use the paragraph as a requirement
                # Only if it's not too long and looks like a requirement
                if len(para.strip()) < 500 and any(word in para.lower() for word in ["shall", "must", "should", "requirement", "yêu cầu", "tiêu chuẩn"]):
                    requirements.append({
                        "name": f"Requirement {i+1}",
                        "description": para.strip()
                    })
        
        # If we couldn't extract anything meaningful, add a placeholder
        if not requirements:
            requirements.append({
                "name": "General Requirements",
                "description": "The product must conform to all applicable quality requirements."
            })
        
        return requirements
    
    def _extract_methods(self, text: str) -> List[Dict[str, Any]]:
        """Extract test methods from text"""
        methods = []
        
        # First, try to locate the methods section
        section_text = self._extract_section(text, self.method_section_patterns)
        
        if not section_text:
            # If no section found, use the last two-thirds of the document as fallback
            lines = text.split('\n')
            section_text = '\n'.join(lines[len(lines)//3:])
        
        # Look for commonly used method headers/titles
        method_headers = [
            r'(?i)(\d+\.\d+\s+.{5,100})', # Numbered sections like "2.1 Assay Method"
            r'(?i)((?:determination|test|method|assay|analysis|procedure|examination)\s+(?:of|for)?\s+.{3,50})',
            r'(?i)((?:chromatographic|spectrophotometric|dissolution|identification)\s+.{3,50})',
            r'(?i)((?:HPLC|GC|TLC|UV|IR|NMR|MS)\s+(?:method|analysis|determination|test)\s+.{0,50})',
            r'(?i)((?:phương\s+pháp|cách\s+thức)\s+.{3,50})' # Vietnamese patterns
        ]
        
        # Identify potential method blocks
        potential_methods = []
        
        # Approach 1: Split by common method titles
        combined_pattern = '|'.join(f'({pattern})' for pattern in method_headers)
        method_blocks = re.split(combined_pattern, section_text)
        
        i = 1
        while i < len(method_blocks):
            potential_methods.append({
                "title": method_blocks[i].strip(),
                "content": method_blocks[i+1].strip()
            })
            i += 2
            
        # Approach 2: If we didn't find methods with headers, try paragraphs
        if not potential_methods:
            paragraphs = re.split(r'\n\s*\n', section_text)
            for i, para in enumerate(paragraphs):
                if len(para.strip()) < 20:
                    continue
                
                # Extract method name/title (usually at the beginning of a paragraph)
                method_name = f"Test Method {i+1}"
                first_line = para.strip().split('\n')[0]
                if len(first_line) < 100:  # If first line is reasonably short, use as method name
                    method_name = first_line
                
                potential_methods.append({
                    "title": method_name,
                    "content": para.strip()
                })
        
        # Process each potential method
        for i, method in enumerate(potential_methods):
            title = method["title"]
            content = method["content"]
            
            if len(content.strip()) < 20:
                continue
                
            # Look for references
            references = []
            ref_matches = re.findall(r'(?i)reference[s]?:\s*([\w\s\-.,%]+)', content)
            if ref_matches:
                references = [ref.strip() for ref in ref_matches]
            
            # Extract procedure steps
            procedure_steps = []
            step_matches = re.findall(r'(?i)(?:^|\n)\s*(\d+\.\s+.+?)(?=(?:\n\s*\d+\.\s+)|$)', content)
            if step_matches:
                procedure_steps = [step.strip() for step in step_matches]
            
            # Extract acceptance criteria/specifications
            acceptance_criteria = []
            criteria_patterns = [
                r'(?i)acceptance\s+criteria:\s*(.+?)(?=\n\n|\n\s*\n|$)',
                r'(?i)criteria:\s*(.+?)(?=\n\n|\n\s*\n|$)',
                r'(?i)specification[s]?:\s*(.+?)(?=\n\n|\n\s*\n|$)',
                r'(?i)limit[s]?:\s*(.+?)(?=\n\n|\n\s*\n|$)',
                r'(?i)(?:not\s+less\s+than|not\s+more\s+than|between)\s+(\d+\.?\d*\s*(?:%|percent|mg|g|ml|l))',
                r'(?i)tiêu\s+chuẩn\s+chấp\s+nhận:\s*(.+?)(?=\n\n|\n\s*\n|$)' # Vietnamese
            ]
            
            for pattern in criteria_patterns:
                matches = re.findall(pattern, content)
                if matches:
                    acceptance_criteria.extend([m.strip() for m in matches if len(m.strip()) > 3])
            
            # Extract chemicals and equipment mentioned in this method
            chemicals = self._extract_chemicals(content)
            equipment = self._extract_equipment(content)
            
            # Extract reference standards specifically mentioned
            reference_standards = self._extract_reference_standards(content)
            
            # Analyze method type
            method_type = self._determine_method_type(title, content)
            
            methods.append({
                "name": title,
                "description": content,
                "method_type": method_type,
                "procedure_steps": procedure_steps,
                "acceptance_criteria": acceptance_criteria,
                "references": references,
                "materials": {
                    "chemicals": chemicals,
                    "equipment": equipment,
                    "reference_standards": reference_standards
                }
            })
        
        # If we couldn't extract anything meaningful, add a placeholder
        if not methods:
            methods.append({
                "name": "General Test Method",
                "description": "Perform testing according to the standard laboratory procedures.",
                "method_type": "General",
                "procedure_steps": [],
                "acceptance_criteria": [],
                "references": [],
                "materials": {
                    "chemicals": [],
                    "equipment": [],
                    "reference_standards": []
                }
            })
        
        return methods
        
    def _determine_method_type(self, title: str, content: str) -> str:
        """Determine the type of analytical method"""
        combined_text = title.lower() + " " + content.lower()
        
        # Dictionary of method types and their related keywords
        method_types = {
            "HPLC": ["hplc", "high performance liquid chromatography", "high-performance liquid chromatography", "liquid chromatograph"],
            "GC": ["gc", "gas chromatography", "gas chromatograph"],
            "UV-Vis Spectroscopy": ["uv", "ultraviolet", "spectrophotometer", "spectrophotometric", "uv-vis", "absorbance"],
            "IR Spectroscopy": ["ir", "infrared", "ftir"],
            "TLC": ["tlc", "thin layer chromatography", "thin-layer chromatography"],
            "Dissolution": ["dissolution", "dissolve", "disintegration", "release test"],
            "Identification": ["identification", "identity", "identify"],
            "Assay": ["assay", "content", "potency"],
            "pH": ["ph", "acidity", "alkalinity"],
            "Karl Fischer": ["karl fischer", "water content", "moisture determination"],
            "Titration": ["titration", "titrate", "titrimetric"],
            "Impurity": ["impurity", "impurities", "related substances", "organic impurity", "inorganic impurity"],
            "Microbial": ["microbial", "microbiological", "sterility", "endotoxin", "bacterial", "microbio"]
        }
        
        for method_type, keywords in method_types.items():
            if any(keyword in combined_text for keyword in keywords):
                return method_type
                
        return "General"
        
    def _extract_reference_standards(self, text: str) -> List[str]:
        """Extract reference standards mentioned in text"""
        reference_standards = set()
        
        # Define patterns for reference standards
        patterns = [
            r'(?i)reference\s+standard[s]?:\s*([\w\s\-.,]+)',
            r'(?i)reference\s+substance[s]?:\s*([\w\s\-.,]+)',
            r'(?i)([\w\s\-]+)\s+reference\s+standard',
            r'(?i)([\w\s\-]+)\s+CRS', # Chemical Reference Substance
            r'(?i)([\w\s\-]+)\s+RS', # Reference Standard
            r'(?i)standards?\s+of\s+([\w\s\-]+)',
            r'(?i)chuẩn\s+đối\s+chiếu\s+([\w\s\-]+)' # Vietnamese reference standard
        ]
        
        for pattern in patterns:
            matches = re.findall(pattern, text)
            reference_standards.update(match.strip() for match in matches if len(match.strip()) > 2)
        
        # Look for specific keywords often used with reference standards
        crs_words = ["reference standard", "rs", "crs", "bpcrs", "epcrs", "uspcrs", "working standard"]
        
        # Find words or phrases before or after these keywords
        words = re.findall(r'\b(\w+(?:\s+\w+){0,3})\b', text)
        for i, word in enumerate(words):
            if i > 0 and any(crs in words[i].lower() for crs in crs_words):
                reference_standards.add(words[i-1])
            if i < len(words)-1 and any(crs in word.lower() for crs in crs_words):
                reference_standards.add(words[i+1])
        
        return list(reference_standards)
    
    def _extract_section(self, text: str, patterns: List[str]) -> str:
        """
        Extract a section from text based on section heading patterns
        
        Args:
            text: Full text to search in
            patterns: List of regex patterns for section headings
            
        Returns:
            Extracted section text
        """
        lines = text.split('\n')
        section_start = -1
        section_end = len(lines)
        
        # Find the start of the section
        for i, line in enumerate(lines):
            for pattern in patterns:
                if re.search(pattern, line):
                    section_start = i
                    break
            if section_start >= 0:
                break
        
        if section_start < 0:
            return ""
        
        # Find the end of the section (next major heading)
        for i in range(section_start + 1, len(lines)):
            # Look for potential next section heading
            if re.match(r'^[A-Z\d][A-Z\d\s\.]{0,20}$', lines[i].strip()) or \
               any(len(line) > 3 and line.isupper() for line in lines[i].strip().split()):
                section_end = i
                break
        
        # Extract the section
        return '\n'.join(lines[section_start:section_end])
    
    def _extract_chemicals(self, text: str) -> List[str]:
        """Extract chemicals mentioned in text"""
        chemicals = set()
        
        # Extract using patterns
        for pattern in self.chemical_patterns:
            matches = re.findall(pattern, text)
            chemicals.update(match.strip() for match in matches if len(match.strip()) > 2)
        
        # Look for common chemicals
        for chemical in self.common_chemicals:
            if re.search(r'\b' + re.escape(chemical) + r'\b', text.lower()):
                chemicals.add(chemical)
        
        return list(chemicals)
    
    def _extract_equipment(self, text: str) -> List[str]:
        """Extract equipment mentioned in text"""
        equipment = set()
        
        # Extract using patterns
        for pattern in self.equipment_patterns:
            matches = re.findall(pattern, text)
            equipment.update(match.strip() for match in matches if len(match.strip()) > 2)
        
        # Look for common equipment
        for item in self.common_equipment:
            if re.search(r'\b' + re.escape(item) + r'\b', text.lower()):
                equipment.add(item)
        
        return list(equipment)
    
    def _generate_fallback_result(self) -> Dict[str, Any]:
        """Generate fallback result when analysis fails"""
        # Generate a random code
        letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"
        code = ''.join(random.choice(letters) for _ in range(3))
        numbers = ''.join(str(random.randint(0, 9)) for _ in range(4))
        
        return {
            "title": "Imported Standard",
            "code": f"{code}-{numbers}",
            "requirements": [
                {
                    "name": "General Requirements",
                    "description": "The product must meet all applicable quality standards."
                }
            ],
            "methods": [
                {
                    "name": "General Test Method",
                    "description": "Perform testing according to the standard laboratory procedures.",
                    "references": [],
                    "materials": {
                        "chemicals": [],
                        "equipment": []
                    }
                }
            ],
            "chemicals": [],
            "equipment": []
        }