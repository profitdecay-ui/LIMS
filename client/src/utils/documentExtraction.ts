/**
 * Utility functions for extracting information from documents using regex patterns
 */

// Types for extracted information
export interface ExtractedChemical {
  name: string;
  context?: string;
  type?: string;
}

export interface ExtractedStandard {
  code: string;
  context?: string;
}

export interface ExtractedRequirement {
  text: string;
  context?: string;
}

export interface ExtractedTestMethod {
  name: string;
  context?: string;
}

export interface ExtractedInfo {
  chemicals: ExtractedChemical[];
  standards: ExtractedStandard[];
  requirements: ExtractedRequirement[];
  testMethods: ExtractedTestMethod[];
  textContent?: string;
}

/**
 * Extract chemicals from text content based on regex patterns and known chemical lists
 */
export function extractChemicals(text: string): ExtractedChemical[] {
  if (!text) return [];
  
  const chemicals: ExtractedChemical[] = [];
  const processedNames = new Set<string>();

  // Common chemicals dictionary - can be expanded
  const COMMON_CHEMICALS = [
    "Acetonitrile", "Methanol", "Ethanol", "Propanol",
    "Paracetamol", "Sertraline", "Amoxicillin",
    "Phosphate buffer", "HCl", "NaOH", "Acetic acid"
  ];

  // First search for common chemicals by name
  COMMON_CHEMICALS.forEach(chemical => {
    const regex = new RegExp(`\\b${chemical}\\b`, 'gi');
    let match;
    
    while ((match = regex.exec(text)) !== null) {
      const chemicalName = match[0];
      if (!processedNames.has(chemicalName.toLowerCase())) {
        processedNames.add(chemicalName.toLowerCase());
        chemicals.push({
          name: chemicalName,
          type: 'common',
          context: getContext(text, match.index, 60)
        });
      }
    }
  });

  // Search by chemical references
  const chemicalPatterns = [
    /(?:Chemical|Substance|Reagent)(?:\s+(?:reaction|reference))?[\s:]*([A-Za-z0-9\s\(\)\-,]+)(?:[\.,]|\s+\d)/g,
    /(?:Hóa\s+chất|Thuốc\s+thử)[\s:]*([A-Za-z0-9\s\(\)\-,]+)(?:[\.,]|\s+\d)/g
  ];

  chemicalPatterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const chemicalName = match[1].trim();
      if (chemicalName && !processedNames.has(chemicalName.toLowerCase())) {
        processedNames.add(chemicalName.toLowerCase());
        chemicals.push({
          name: chemicalName,
          type: 'reference',
          context: getContext(text, match.index, 60)
        });
      }
    }
  });

  // Search by structure
  const structurePatterns = [
    /(\d+(?:[\.,]\d+)?\s*(?:mg|g|ml|l|µl|kg))\s+(?:of\s+)?([A-Za-z0-9\s\(\)\-,]+)/gi
  ];

  structurePatterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const chemicalName = match[2].trim();
      if (chemicalName && !processedNames.has(chemicalName.toLowerCase())) {
        processedNames.add(chemicalName.toLowerCase());
        chemicals.push({
          name: chemicalName,
          type: 'structure',
          context: getContext(text, match.index, 60)
        });
      }
    }
  });

  return chemicals;
}

/**
 * Extract standards from text content based on regex patterns
 */
export function extractStandards(text: string): ExtractedStandard[] {
  if (!text) return [];
  
  const standards: ExtractedStandard[] = [];
  const processedCodes = new Set<string>();

  const standardPatterns = [
    /(?:Standard|Standard)[\s:]*([A-Z0-9\-\.]+)/gi,
    /(?:Tiêu\s+chuẩn|TC|TCCS)[\s:]*([A-Z0-9\-\.]+)/gi,
    /(?:USP|BP|EP|JP)[\s\-]*(\d+)/gi,
    /(?:ISO|ASTM|ICH)[\s\-]*([A-Z0-9\-\.]+)/gi
  ];

  standardPatterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const standardCode = (match[1] || match[0]).trim();
      if (standardCode && !processedCodes.has(standardCode.toLowerCase())) {
        processedCodes.add(standardCode.toLowerCase());
        standards.push({
          code: standardCode,
          context: getContext(text, match.index, 60)
        });
      }
    }
  });

  return standards;
}

/**
 * Extract requirements from text content based on regex patterns
 */
export function extractRequirements(text: string): ExtractedRequirement[] {
  if (!text) return [];
  
  const requirements: ExtractedRequirement[] = [];
  const processedTexts = new Set<string>();

  const requirementPatterns = [
    /(?:Requirement|Specification|Required)[\s:]*([^\.]+)/gi,
    /(?:Yêu\s+cầu|Quy\s+định|Tiêu\s+chuẩn\s+chất\s+lượng)[\s:]*([^\.]+)/gi,
    /(?:Not less than|Not more than|Not less than|Not more than|Not under|Not above)[\s:]*([\d\.\,]+\s*%?)/gi,
    /(?:Không\s+ít\s+hơn|Không\s+nhiều\s+hơn|Không\s+dưới|Không\s+quá)[\s:]*([\d\.\,]+\s*%?)/gi,
    /(?:[\d\.\,]+\s*-\s*[\d\.\,]+\s*%)/g
  ];

  requirementPatterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const reqText = (match[1] || match[0]).trim();
      if (reqText && !processedTexts.has(reqText.toLowerCase())) {
        processedTexts.add(reqText.toLowerCase());
        requirements.push({
          text: reqText,
          context: getContext(text, match.index, 60)
        });
      }
    }
  });

  return requirements;
}

/**
 * Extract test methods from text content based on regex patterns
 */
export function extractTestMethods(text: string): ExtractedTestMethod[] {
  if (!text) return [];
  
  const methods: ExtractedTestMethod[] = [];
  const processedNames = new Set<string>();

  // Common test method types
  const methodTypes = [
    'HPLC', 'UV-VIS', 'Chromatography', 'Photometry', 
    'Electrophoresis', 'Titration', 'Spectrophotometry',
    'FTIR', 'NMR', 'Mass Spectrometry', 'TLC', 'GC'
  ];

  // Search for method types
  methodTypes.forEach(methodType => {
    const regex = new RegExp(`\\b${methodType}\\b`, 'gi');
    let match;
    
    while ((match = regex.exec(text)) !== null) {
      const methodName = match[0];
      if (!processedNames.has(methodName.toLowerCase())) {
        processedNames.add(methodName.toLowerCase());
        methods.push({
          name: methodName,
          context: getContext(text, match.index, 60)
        });
      }
    }
  });

  // Search by method references
  const methodPatterns = [
    /(?:Method|Test method|Analytical method)[\s:]*([^\.]+)/gi,
    /(?:Phương\s+pháp|PP|Phép\s+thử)[\s:]*([^\.]+)/gi
  ];

  methodPatterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const methodName = match[1].trim();
      if (methodName && !processedNames.has(methodName.toLowerCase())) {
        processedNames.add(methodName.toLowerCase());
        methods.push({
          name: methodName,
          context: getContext(text, match.index, 60)
        });
      }
    }
  });

  return methods;
}

/**
 * Helper function to get context around a match
 */
function getContext(text: string, index: number, length: number): string {
  const start = Math.max(0, index - length / 2);
  const end = Math.min(text.length, index + length / 2);
  return text.substring(start, end).replace(/\s+/g, ' ').trim();
}

/**
 * Main function to extract all information from a document text
 */
export function extractAllInformation(text: string): ExtractedInfo {
  return {
    chemicals: extractChemicals(text),
    standards: extractStandards(text),
    requirements: extractRequirements(text),
    testMethods: extractTestMethods(text),
    textContent: text
  };
}