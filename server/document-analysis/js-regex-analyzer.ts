/**
 * JS-based document analysis with regex patterns
 * This module provides a flexible, regex-based approach for analyzing documents
 * without requiring complex NLP or AI solutions
 */

// Define the keyword dictionaries for different sections
const sectionKeywords = {
  yeuCauKyThuat: [
    /technical\s+requirements/i,
    /quality\s+indicators/i,
    /formula/i,
    /specifications/i,
    /yêu\s+cầu\s+kỹ\s+thuật/i,
    /chỉ\s+tiêu\s+chất\s+lượng/i,
    /physical\s+properties/i,
    /tiêu\s+chuẩn\s+chất\s+lượng/i,
    /quality\s+standard/i,
    /requirements/i
  ],
  phuongPhapThu: [
    /test\s+method/i,
    /qualitative/i,
    /quantitative/i,
    /analysis\s+method/i,
    /phương\s+pháp\s+thử/i,
    /phương\s+pháp\s+phân\s+tích/i,
    /procedure/i,
    /solubility/i,
    /analytical\s+procedures/i,
    /testing\s+procedures/i
  ],
  dongGoi: [
    /packaging/i,
    /labeling/i,
    /storage/i,
    /shelf\s+life/i,
    /đóng\s+gói/i,
    /bao\s+bì/i,
    /bảo\s+quản/i,
    /hạn\s+dùng/i,
    /expiry\s+date/i,
    /storage\s+conditions/i
  ],
  taiLieu: [
    /references/i,
    /tài\s+liệu\s+tham\s+khảo/i,
    /bibliography/i,
    /documents/i,
    /standards/i,
    /related\s+documents/i,
    /văn\s+bản\s+liên\s+quan/i,
    /supporting\s+documents/i,
    /reference\s+standards/i,
    /normative\s+documents/i
  ],
  thongTinChung: [
    /general\s+information/i,
    /introduction/i,
    /thông\s+tin\s+chung/i,
    /purpose/i,
    /scope/i,
    /history/i,
    /overview/i,
    /giới\s+thiệu/i,
    /phạm\s+vi\s+áp\s+dụng/i,
    /application\s+scope/i
  ],
  chemicals: [
    /chemicals\s+required/i,
    /reagents/i,
    /materials/i,
    /hóa\s+chất/i,
    /dung\s+môi/i,
    /chất\s+chuẩn/i,
    /reference\s+materials/i,
    /substances/i,
    /solutions/i,
    /solvents/i
  ],
  equipment: [
    /equipment/i,
    /apparatus/i,
    /instruments/i,
    /thiết\s+bị/i,
    /dụng\s+cụ/i,
    /machinery/i,
    /tools/i,
    /devices/i,
    /laboratory\s+equipment/i,
    /measuring\s+devices/i
  ]
};

/**
 * Detect which section a line of text belongs to
 * @param line The line of text to analyze
 * @returns The section key or null if no match
 */
function detectSection(line: string): string | null {
  for (const [section, patterns] of Object.entries(sectionKeywords)) {
    if (patterns.some(pattern => pattern.test(line))) {
      return section;
    }
  }
  return null;
}

/**
 * Extract sections from document text
 * @param text The full document text
 * @returns Object containing the extracted sections
 */
function extractSections(text: string) {
  const lines = text.split('\n');
  const sections: Record<string, string> = {
    yeuCauKyThuat: '',
    phuongPhapThu: '',
    dongGoi: '',
    taiLieu: '',
    thongTinChung: '',
    chemicals: '',
    equipment: ''
  };

  let currentSection: string | null = null;
  
  // First pass - try to find section headers and content
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Skip empty lines
    if (!line) continue;
    
    // Try to detect a section header
    const detectedSection = detectSection(line);
    
    if (detectedSection) {
      currentSection = detectedSection;
      // Add the current line to the section content (it's the header)
      sections[currentSection] += line + '\n';
    } else if (currentSection) {
      // If we're in a section, add content to it
      sections[currentSection] += line + '\n';
    } else {
      // If we haven't identified a section yet, assume it's general info
      sections.thongTinChung += line + '\n';
    }
  }
  
  return sections;
}

/**
 * Extract chemicals mentioned in the document text
 * @param text The document text to analyze
 * @returns Array of chemical names
 */
function extractChemicals(text: string): string[] {
  const chemicalPatterns = [
    /([A-Z][a-z]*(?:\s+[A-Z][a-z]*)*)\s+(?:reagent|solution|standard|chemical|substance)/gi,
    /(?:reagent|solution|standard|chemical|substance):\s*([A-Z][a-z]*(?:\s+[A-Z][a-z]*)*)/gi,
    /([A-Z][a-z]*(?:\s+[A-Z][a-z]*)*)\s+(?:\d+(?:\.\d+)?\s*%)/gi,
    /(?:use|using|require|prepare)\s+([A-Z][a-z]*(?:\s+[A-Z][a-z]*)*)\s+(?:solution|reagent)/gi
  ];
  
  const chemicals = new Set<string>();
  
  for (const pattern of chemicalPatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match[1] && match[1].length > 3) { // Only add if name is longer than 3 chars
        chemicals.add(match[1].trim());
      }
    }
  }
  
  return Array.from(chemicals);
}

/**
 * Extract equipment mentioned in the document text
 * @param text The document text to analyze
 * @returns Array of equipment names
 */
function extractEquipment(text: string): string[] {
  const equipmentPatterns = [
    /([A-Z][a-z]*(?:\s+[A-Z][a-z]*)*)\s+(?:apparatus|equipment|instrument|device)/gi,
    /(?:apparatus|equipment|instrument|device):\s*([A-Z][a-z]*(?:\s+[A-Z][a-z]*)*)/gi,
    /(?:use|using|require|utilize|employ)\s+(?:a|an|the)?\s+([A-Z][a-z]*(?:\s+[A-Z][a-z]*)*)\s+(?:to|for|in)/gi
  ];
  
  const equipment = new Set<string>();
  
  for (const pattern of equipmentPatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match[1] && match[1].length > 3) { // Only add if name is longer than 3 chars
        equipment.add(match[1].trim());
      }
    }
  }
  
  return Array.from(equipment);
}

/**
 * Analyze a document using regex-based pattern matching
 * @param text The document text to analyze
 * @returns Analysis results with extracted sections and entities
 */
export function analyzeDocument(text: string) {
  // Extract sections
  const sections = extractSections(text);
  
  // Extract chemicals from relevant sections
  const chemicals = extractChemicals(sections.chemicals || sections.phuongPhapThu || text);
  
  // Extract equipment from relevant sections
  const equipment = extractEquipment(sections.equipment || sections.phuongPhapThu || text);
  
  // Clean up results - remove empty sections
  const cleanedSections: Record<string, string> = {};
  for (const [key, value] of Object.entries(sections)) {
    if (value.trim()) {
      cleanedSections[key] = value.trim();
    }
  }
  
  return {
    sections: cleanedSections,
    entities: {
      chemicals,
      equipment
    }
  };
}

/**
 * Get the requirements content from a document
 * This is a more targeted version that focuses on the technical requirements section
 * @param text The document text
 * @returns The extracted requirements content
 */
export function extractRequirementsContent(text: string): string {
  const sections = extractSections(text);
  return sections.yeuCauKyThuat || '';
}

/**
 * Get the test methods content from a document
 * @param text The document text
 * @returns The extracted test methods content
 */
export function extractTestMethodsContent(text: string): string {
  const sections = extractSections(text);
  return sections.phuongPhapThu || '';
}

/**
 * Get the general details content from a document
 * @param text The document text
 * @returns The extracted general details content
 */
export function extractDetailsContent(text: string): string {
  const sections = extractSections(text);
  return sections.thongTinChung || '';
}