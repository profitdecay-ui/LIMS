import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Upload, FileText, CheckCircle, XCircle, X } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

// Types for extracted information
interface ExtractedChemical {
  name: string;
  context?: string;
  type?: string;
}

interface ExtractedStandard {
  code: string;
  context?: string;
}

interface ExtractedRequirement {
  text: string;
  context?: string;
}

interface ExtractedTestMethod {
  name: string;
  context?: string;
}

interface ExtractedInfo {
  chemicals: ExtractedChemical[];
  standards: ExtractedStandard[];
  requirements: ExtractedRequirement[];
  testMethods: ExtractedTestMethod[];
  textContent?: string;
}

interface DocumentProcessorProps {
  onExtractedData?: (data: ExtractedInfo) => void;
  onClose?: () => void;
}

const DocumentProcessor: React.FC<DocumentProcessorProps> = ({ 
  onExtractedData,
  onClose 
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [extractedInfo, setExtractedInfo] = useState<ExtractedInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    setError(null);
    
    if (selectedFile) {
      // Validate file type
      const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
      if (!validTypes.includes(selectedFile.type)) {
        setError('Unsupported file type. Please upload PDF, DOCX, or TXT files.');
        return;
      }
      
      setFile(selectedFile);
    }
  };

  const processDocument = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      // First upload the file
      const formData = new FormData();
      formData.append('document', file);

      const uploadResponse = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData,
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload document');
      }

      const uploadResult = await uploadResponse.json();
      
      // Then analyze the uploaded document
      const analyzeResponse = await fetch('/api/documents/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filePath: uploadResult.filePath,
          documentType: 'standard'
        }),
      });

      if (!analyzeResponse.ok) {
        throw new Error('Failed to analyze document');
      }

      const analysisResult = await analyzeResponse.json();
      
      // Structure the results
      const extractedData: ExtractedInfo = {
        chemicals: analysisResult.chemicals || [],
        standards: analysisResult.standards || [],
        requirements: analysisResult.requirements || [],
        testMethods: analysisResult.testMethods || [],
        textContent: analysisResult.text || analysisResult.extractedText || '',
      };

      setExtractedInfo(extractedData);
      
      // Call the callback if provided
      if (onExtractedData) {
        onExtractedData(extractedData);
      }
    } catch (err: any) {
      console.error('Error processing document:', err);
      setError(err.message || 'An error occurred while processing the document');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApplyToForm = () => {
    if (extractedInfo && onExtractedData) {
      onExtractedData(extractedInfo);
    }
    if (onClose) {
      onClose();
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-xl font-semibold">Document Processing</CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <XCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">
            Upload Document (PDF, DOCX)
          </label>
          <div className="flex items-center">
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={handleFileChange}
              className="block w-full text-sm text-foreground
                file:mr-4 file:py-2 file:px-4
                file:rounded-md file:border-0
                file:text-sm file:font-medium
                file:bg-primary file:text-primary-foreground
                hover:file:bg-primary/90"
            />
            <Button 
              variant="secondary" 
              size="sm" 
              onClick={processDocument}
              disabled={!file || isProcessing}
              className="ml-2"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing
                </>
              ) : (
                <>
                  <FileText className="mr-2 h-4 w-4" />
                  Process
                </>
              )}
            </Button>
          </div>
          {file && (
            <p className="mt-2 text-sm text-muted-foreground">
              Selected file: {file.name} ({Math.round(file.size / 1024)} KB)
            </p>
          )}
        </div>

        {extractedInfo && (
          <div className="space-y-4 border rounded-md p-4">
            <h3 className="font-semibold text-lg mb-2">Extracted Information</h3>
            
            {/* Chemicals */}
            <div className="mb-4">
              <h4 className="font-medium mb-2">
                Chemicals & Reference Materials 
                <Badge variant="outline" className="ml-2">
                  {extractedInfo.chemicals.length}
                </Badge>
              </h4>
              {extractedInfo.chemicals.length > 0 ? (
                <ul className="space-y-1 list-disc pl-5">
                  {extractedInfo.chemicals.map((item, index) => (
                    <li key={index} className="text-sm">
                      {item.name}
                      {item.type && <span className="text-xs text-muted-foreground ml-1">({item.type})</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No chemicals found</p>
              )}
            </div>
            
            {/* Standards */}
            <div className="mb-4">
              <h4 className="font-medium mb-2">
                Standards 
                <Badge variant="outline" className="ml-2">
                  {extractedInfo.standards.length}
                </Badge>
              </h4>
              {extractedInfo.standards.length > 0 ? (
                <ul className="space-y-1 list-disc pl-5">
                  {extractedInfo.standards.map((item, index) => (
                    <li key={index} className="text-sm">{item.code}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No standards found</p>
              )}
            </div>
            
            {/* Requirements */}
            <div className="mb-4">
              <h4 className="font-medium mb-2">
                Technical Requirements 
                <Badge variant="outline" className="ml-2">
                  {extractedInfo.requirements.length}
                </Badge>
              </h4>
              {extractedInfo.requirements.length > 0 ? (
                <ul className="space-y-1 list-disc pl-5">
                  {extractedInfo.requirements.map((item, index) => (
                    <li key={index} className="text-sm">{item.text}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No requirements found</p>
              )}
            </div>
            
            {/* Test Methods */}
            <div className="mb-4">
              <h4 className="font-medium mb-2">
                Test Methods 
                <Badge variant="outline" className="ml-2">
                  {extractedInfo.testMethods.length}
                </Badge>
              </h4>
              {extractedInfo.testMethods.length > 0 ? (
                <ul className="space-y-1 list-disc pl-5">
                  {extractedInfo.testMethods.map((item, index) => (
                    <li key={index} className="text-sm">{item.name}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No test methods found</p>
              )}
            </div>
            
            <div className="mt-4 pt-4 border-t flex justify-end space-x-2">
              <Button variant="outline" onClick={() => {
                if (onClose) onClose();
              }}>
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              
              <Button onClick={handleApplyToForm}>
                <CheckCircle className="mr-2 h-4 w-4" />
                Apply to Form
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DocumentProcessor;