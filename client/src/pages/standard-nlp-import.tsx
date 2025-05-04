import React, { useState } from 'react';
import { useLocation, useRoute } from 'wouter';
import axios from 'axios';
// UI Components
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs';
import { FileText, CheckCircle, AlertCircle, ArrowRight, Upload, Beaker } from 'lucide-react';
import { Progress } from '../components/ui/progress';
import { Spinner } from '../components/ui/spinner';

// Toast imports
import { useToast } from '../hooks/use-toast';

// API Client
import { apiClient } from '../lib/api-client';

const StandardNlpImport: React.FC = () => {
  const [fileSelected, setFileSelected] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('upload');
  const [error, setError] = useState<string | null>(null);
  const [, navigate] = useLocation();
  
  const { toast } = useToast();
  
  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setFileSelected(file);
      setError(null);
    }
  };
  
  // Handle file upload
  const handleUpload = async () => {
    if (!fileSelected) {
      setError('Please select a file to upload');
      return;
    }
    
    setUploading(true);
    setUploadProgress(0);
    setError(null);
    
    try {
      // Create form data
      const formData = new FormData();
      formData.append('document', fileSelected);
      
      // Upload the file
      const response = await axios.post('/api/documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        }
      });
      
      if (response.data.success) {
        toast({
          title: 'Upload Successful',
          description: 'Document uploaded successfully. Starting analysis...',
          variant: 'default',
        });
        
        // Start analysis
        await analyzeDocument(response.data.filePath);
      } else {
        setError(response.data.message || 'Upload failed');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error uploading file');
      toast({
        title: 'Upload Failed',
        description: err.response?.data?.message || 'Error uploading file',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };
  
  // Analyze the document with NLP
  const analyzeDocument = async (filePath: string) => {
    setAnalyzing(true);
    setActiveTab('analyzing');
    
    try {
      // First try the Python NLP API for more advanced analysis
      let response;
      
      try {
        console.log('Analyzing document with Python NLP API:', filePath);
        response = await axios.post('/api/documents/analyze-nlp', { filePath });
        console.log('NLP API response:', response.data);
      } catch (nlpError) {
        console.error('NLP API error:', nlpError);
        // If NLP API fails, fall back to regular analysis
        console.log('Falling back to regular document analysis');
        response = await axios.post('/api/documents/analyze', { 
          filePath, 
          documentType: 'standard' 
        });
        console.log('Regular analysis response:', response.data);
      }
      
      if (response && (response.data.success || response.data.analysis)) {
        const analysisData = response.data.analysis;
        console.log('Setting analysis result:', analysisData);
        
        // Transform analysis data if needed
        const transformedData = {
          ...analysisData,
          // Extract requirements from content if not already present
          requirements: analysisData.requirements || extractRequirementsFromContent(analysisData),
          // Extract methods from content if not already present
          methods: analysisData.methods || extractMethodsFromContent(analysisData),
          // Make sure chemicals and equipment are accessible
          chemicals: analysisData.chemicals || 
                    (analysisData.entities && analysisData.entities.chemicals) || [],
          equipment: analysisData.equipment || 
                    (analysisData.entities && analysisData.entities.equipment) || []
        };
        
        setAnalysisResult(transformedData);
        toast({
          title: 'Analysis Complete',
          description: 'Document analysis completed successfully',
          variant: 'default',
        });
        setActiveTab('results');
      } else {
        const errorMsg = response?.data?.message || 'Analysis failed';
        console.error('Analysis error:', errorMsg);
        setError(errorMsg);
        toast({
          title: 'Analysis Failed',
          description: errorMsg,
          variant: 'destructive',
        });
        setActiveTab('upload');
      }
    } catch (err: any) {
      console.error('Document analysis error:', err);
      const errorMsg = err.response?.data?.message || 'Error analyzing document';
      setError(errorMsg);
      toast({
        title: 'Analysis Error',
        description: errorMsg,
        variant: 'destructive',
      });
      setActiveTab('upload');
    } finally {
      setAnalyzing(false);
    }
  };
  
  // Helper function to extract requirements from content
  const extractRequirementsFromContent = (analysisData: any) => {
    if (!analysisData.content || !analysisData.content.requirements) {
      return [];
    }
    
    // Simple extraction from HTML content
    const requirementsHTML = analysisData.content.requirements;
    const requirements = [];
    
    // Extract h3 titles and following paragraphs
    const h3Matches = requirementsHTML.match(/<h3>(.*?)<\/h3>\s*<p>(.*?)<\/p>/g);
    if (h3Matches) {
      h3Matches.forEach(match => {
        const titleMatch = match.match(/<h3>(.*?)<\/h3>/);
        const contentMatch = match.match(/<p>(.*?)<\/p>/);
        
        if (titleMatch && contentMatch) {
          requirements.push({
            name: titleMatch[1].trim(),
            description: contentMatch[1].trim()
          });
        }
      });
    }
    
    return requirements.length > 0 ? requirements : [
      { 
        name: 'Quality Requirements', 
        description: 'Extracted from document. Please review for accuracy.' 
      }
    ];
  };
  
  // Helper function to extract methods from content
  const extractMethodsFromContent = (analysisData: any) => {
    if (!analysisData.content || !analysisData.content.testMethods) {
      return [];
    }
    
    // Simple extraction from HTML content
    const methodsHTML = analysisData.content.testMethods;
    const methods = [];
    
    // Extract h3 titles and following paragraphs
    const h3Matches = methodsHTML.match(/<h3>(.*?)<\/h3>\s*<p>(.*?)(?:<\/p>|<p>)/g);
    if (h3Matches) {
      h3Matches.forEach(match => {
        const titleMatch = match.match(/<h3>(.*?)<\/h3>/);
        let content = '';
        
        if (match.match(/<p>(.*?)<\/p>/g)) {
          const paragraphs = match.match(/<p>(.*?)<\/p>/g);
          content = paragraphs.map(p => p.replace(/<\/?p>/g, '')).join(' ');
        }
        
        if (titleMatch) {
          methods.push({
            name: titleMatch[1].trim(),
            description: content,
            references: [],
            materials: {
              chemicals: analysisData.entities?.chemicals || [],
              equipment: analysisData.entities?.equipment || []
            }
          });
        }
      });
    }
    
    return methods.length > 0 ? methods : [
      { 
        name: 'Test Method', 
        description: 'Extracted from document. Please review for accuracy.',
        references: [],
        materials: {
          chemicals: analysisData.entities?.chemicals || [],
          equipment: analysisData.entities?.equipment || []
        }
      }
    ];
  };
  
  // Handle apply results
  const handleApplyResults = async () => {
    if (!analysisResult) return;
    
    try {
      // Create a new standard with the extracted data
      const response = await apiClient.post('/api/standards', {
        name: analysisResult.title || 'Imported Standard',
        code: analysisResult.code || generateTemporaryCode(),
        version: '1.0',
        status: 'draft',
        requirementsText: formatRequirements(analysisResult.requirements),
        detailsText: formatMethods(analysisResult.methods),
        lastUpdated: new Date().toISOString(),
        productId: null, // Can be selected later
      });
      
      if (response.data) {
        // Log chemicals and equipment
        // Could be used to associate with the standard or create inventory items
        console.log('Extracted chemicals:', analysisResult.chemicals);
        console.log('Extracted equipment:', analysisResult.equipment);
        
        toast({
          title: 'Standard Created',
          description: 'Standard created successfully from document analysis',
          variant: 'default',
        });
        
        // Navigate to the new standard
        navigate(`/standards/${response.data.id}`);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error creating standard');
      toast({
        title: 'Creation Failed',
        description: err.response?.data?.message || 'Error creating standard',
        variant: 'destructive',
      });
    }
  };
  
  // Helper function to generate a temporary code
  const generateTemporaryCode = () => {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const randomLetters = Array(3).fill(0).map(() => 
      letters.charAt(Math.floor(Math.random() * letters.length))
    ).join('');
    
    const randomNumber = Math.floor(1000 + Math.random() * 9000);
    return `${randomLetters}-${randomNumber}`;
  };
  
  // Format extracted requirements
  const formatRequirements = (requirements: any[]) => {
    if (!requirements || requirements.length === 0) {
      return '<p>No requirements detected</p>';
    }
    
    return `<h3>Quality Requirements</h3>
      ${requirements.map(req => 
        `<h4>${req.name}</h4>
         <p>${req.description}</p>`
      ).join('')}`;
  };
  
  // Format extracted test methods
  const formatMethods = (methods: any[]) => {
    if (!methods || methods.length === 0) {
      return '<p>No test methods detected</p>';
    }
    
    return `<h3>Test Methods</h3>
      ${methods.map(method => 
        `<h4>${method.name}</h4>
         <p>${method.description}</p>
         ${method.references.length > 0 ? 
           `<p><strong>References:</strong> ${method.references.join(', ')}</p>` : ''}
         ${method.materials.chemicals.length > 0 ? 
           `<p><strong>Chemicals:</strong> ${method.materials.chemicals.join(', ')}</p>` : ''}
         ${method.materials.equipment.length > 0 ? 
           `<p><strong>Equipment:</strong> ${method.materials.equipment.join(', ')}</p>` : ''}`
      ).join('')}`;
  };
  
  return (
    <div className="container max-w-4xl mx-auto py-8">
      <h1 className="text-2xl font-bold mb-6">Import Standard with NLP</h1>
      
      <Card>
        <CardHeader>
          <CardTitle>Document Analysis</CardTitle>
          <CardDescription>
            Upload a document to automatically extract standard information using NLP
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid grid-cols-3 mb-6">
              <TabsTrigger value="upload" disabled={analyzing}>
                Upload
              </TabsTrigger>
              <TabsTrigger value="analyzing" disabled={!analyzing}>
                Analyzing
              </TabsTrigger>
              <TabsTrigger value="results" disabled={!analysisResult}>
                Results
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="upload">
              <div className="space-y-4">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-10 text-center">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p className="mb-4">Upload document (.pdf, .docx, .doc)</p>
                  
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload">
                    <Button type="button" className="mr-2">
                      <Upload className="h-4 w-4 mr-2" />
                      Select File
                    </Button>
                  </label>
                  
                  {fileSelected && (
                    <div className="mt-4 text-sm">
                      <p>Selected: {fileSelected.name}</p>
                      <p className="text-gray-500">
                        {(fileSelected.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  )}
                </div>
                
                {error && (
                  <div className="bg-red-50 p-4 rounded-md text-red-500 flex items-center">
                    <AlertCircle className="h-4 w-4 mr-2" />
                    {error}
                  </div>
                )}
                
                {uploading && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Uploading...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <Progress value={uploadProgress} />
                  </div>
                )}
                
                <div className="flex justify-end">
                  <Button 
                    onClick={handleUpload} 
                    disabled={!fileSelected || uploading}
                  >
                    {uploading ? 'Uploading...' : 'Upload and Analyze'}
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="analyzing">
              <div className="py-10 text-center">
                <div className="flex flex-col items-center justify-center space-y-4">
                  <Spinner className="h-12 w-12" />
                  <h3 className="text-lg font-medium">Analyzing Document</h3>
                  <p className="text-gray-500">
                    Using advanced NLP to extract standard information...
                  </p>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="results">
              {analysisResult && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium">Analysis Results</h3>
                    <div className="flex items-center text-sm text-green-600">
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Analysis Complete
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Title</p>
                      <p className="p-2 bg-gray-50 rounded">{analysisResult.title || 'Not detected'}</p>
                    </div>
                    
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Code</p>
                      <p className="p-2 bg-gray-50 rounded">{analysisResult.code || 'Not detected'}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Requirements</p>
                    <div className="p-3 bg-gray-50 rounded max-h-60 overflow-y-auto">
                      {analysisResult.requirements && analysisResult.requirements.length > 0 ? (
                        <ul className="list-disc list-inside">
                          {analysisResult.requirements.map((req: any, i: number) => (
                            <li key={i} className="mb-2">
                              <strong>{req.name}</strong>: {req.description}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-gray-500">No requirements detected</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Test Methods</p>
                    <div className="p-3 bg-gray-50 rounded max-h-60 overflow-y-auto">
                      {analysisResult.methods && analysisResult.methods.length > 0 ? (
                        <ul className="list-disc list-inside">
                          {analysisResult.methods.map((method: any, i: number) => (
                            <li key={i} className="mb-2">
                              <strong>{method.name}</strong>
                              {method.references && method.references.length > 0 && (
                                <div className="ml-5 text-sm">
                                  <strong>References:</strong> {method.references.join(', ')}
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-gray-500">No test methods detected</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Chemicals</p>
                      <div className="p-3 bg-gray-50 rounded max-h-40 overflow-y-auto">
                        {analysisResult.chemicals && analysisResult.chemicals.length > 0 ? (
                          <ul className="list-disc list-inside">
                            {analysisResult.chemicals.map((chemical: string, i: number) => (
                              <li key={i} className="text-sm">{chemical}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-gray-500">No chemicals detected</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Equipment</p>
                      <div className="p-3 bg-gray-50 rounded max-h-40 overflow-y-auto">
                        {analysisResult.equipment && analysisResult.equipment.length > 0 ? (
                          <ul className="list-disc list-inside">
                            {analysisResult.equipment.map((equipment: string, i: number) => (
                              <li key={i} className="text-sm">{equipment}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-gray-500">No equipment detected</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
        
        <CardFooter className="flex justify-between">
          <Button 
            variant="outline" 
            onClick={() => navigate('/standards')}
          >
            Cancel
          </Button>
          
          <Button 
            onClick={handleApplyResults}
            disabled={!analysisResult}
          >
            <Beaker className="h-4 w-4 mr-2" />
            Create Standard
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default StandardNlpImport;