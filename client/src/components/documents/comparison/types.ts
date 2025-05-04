// Document comparison interfaces

// Document metadata
export interface DocumentInfo {
  id: number;
  version: string;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
}

// Single difference part in diff result
export interface DiffPart {
  value: string;
  added: boolean;
  removed: boolean;
}

// Statistics for the comparison 
export interface DiffStats {
  added: number;
  removed: number;
  unchanged: number;
  total: number;
  addedPercentage: string | number;
  removedPercentage: string | number;
  unchangedPercentage: string | number;
}

// Summary of changes
export interface DiffSummary {
  addedLines: number;
  removedLines: number;
  totalChangedLines: number;
}

// Main comparison results interface
export interface DocumentComparison {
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
  summary: DiffSummary;
  status: string;
}

// API response for document comparison
export interface DocumentComparisonResponse {
  success: boolean;
  message: string;
  comparison: DocumentComparison;
}