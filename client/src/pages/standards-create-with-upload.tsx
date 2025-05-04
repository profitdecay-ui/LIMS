import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Helmet } from 'react-helmet';
import { useQuery } from '@tanstack/react-query';
import { MainLayout } from '@/components/layout';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { 
  CalendarIcon, 
  ArrowLeft, 
  ArrowRight, 
  Search, 
  Upload, 
  FileText, 
  Loader2, 
  CheckCircle, 
  AlertCircle, 
  FileUp
} from 'lucide-react';
import { MainLayout } from '@/components/layout';
import EnhancedQuillEditor from '@/components/EnhancedQuillEditor';
import { useToast } from '@/hooks/use-toast';

// Interfaces for data types
interface Product {
  id: number;
  code: string;
  name: string;
  description: string;
}

interface Formulation {
  id: number;
  code: string;
  description: string;
  status: string;
}

export function StandardsCreateWithUpload() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Wizard steps state
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedFormulations, setSelectedFormulations] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [testMethodType, setTestMethodType] = useState('dissolution');
  const [documentCode, setDocumentCode] = useState('');
  const [standardVersion, setStandardVersion] = useState('1.0');
  const [standardStatus, setStandardStatus] = useState('draft');
  const [effectiveDate, setEffectiveDate] = useState<Date | undefined>(undefined);
  const [expiryDate, setExpiryDate] = useState<Date | undefined>(undefined);
  const [standardName, setStandardName] = useState('');
  
  // Document upload state
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedContent, setUploadedContent] = useState<string | null>(null);
  const [uploadedFileInfo, setUploadedFileInfo] = useState<any>(null);
  const [extractionError, setExtractionError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzedData, setAnalyzedData] = useState<any>(null);
  
  // Creation method tabs: 'manual' or 'upload'
  const [creationMethod, setCreationMethod] = useState('manual');
  
  // Manual creation state
  const [requirements, setRequirements] = useState('');
  const [details, setDetails] = useState('');
  
  // Auto-generate document code based on selected product
  useEffect(() => {
    if (selectedProduct) {
      // Format: STD-{product_code}-{test_method_type}-v{version}
      const methodCode = testMethodType.substring(0, 3).toUpperCase();
      setDocumentCode(`STD-${selectedProduct.code}-${methodCode}-v${standardVersion}`);
      setStandardName(`${testMethodType} Standard for ${selectedProduct.name}`);
    }
  }, [selectedProduct, testMethodType, standardVersion]);
  
  // Fetch products
  const { data: products, isLoading: isLoadingProducts } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await fetch('/api/products');
      if (!response.ok) throw new Error('Failed to fetch products');
      return response.json();
    },
  });
  
  // Fetch formulations based on selected product
  const { data: formulations, isLoading: isLoadingFormulations } = useQuery<Formulation[]>({
    queryKey: ['formulations', selectedProduct?.id],
    queryFn: async () => {
      if (!selectedProduct) return [];
      const response = await fetch(`/api/products/${selectedProduct.id}/formulations`);
      if (!response.ok) throw new Error('Failed to fetch formulations');
      return response.json();
    },
    enabled: !!selectedProduct?.id,
  });
  
  // Filter products by search term
  const filteredProducts = products?.filter(product => 
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    product.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.description.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  // Format date for API
  const formatDate = (date: Date) => {
    return date.toISOString().split('T')[0];
  };
  
  // Handle product selection
  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product);
    setSelectedFormulations([]); // Reset formulation selection
  };
  
  // Handle formulation selection
  const handleFormulationSelect = (formulationId: number, checked: boolean) => {
    if (checked) {
      setSelectedFormulations(prev => [...prev, formulationId]);
    } else {
      setSelectedFormulations(prev => prev.filter(id => id !== formulationId));
    }
  };
  
  // File upload handlers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] || null;
    setFile(selectedFile);
    
    // Reset states when a new file is selected
    setUploadedContent(null);
    setUploadedFileInfo(null);
    setExtractionError(null);
    setAnalyzedData(null);
  };
  
  const handleUpload = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (!file) {
      toast({
        title: "Error",
        description: "Please select a file to upload",
        variant: "destructive",
      });
      return;
    }
    
    // Check file extension
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    const allowedExtensions = ['doc', 'docx', 'pdf', 'txt', 'rtf'];
    
    if (!fileExtension || !allowedExtensions.includes(fileExtension)) {
      toast({
        title: "Unsupported Format",
        description: "Please select a DOCX, PDF, TXT, or RTF file",
        variant: "destructive",
      });
      return;
    }
    
    setIsUploading(true);
    setExtractionError(null);
    
    try {
      // Create form data
      const formData = new FormData();
      formData.append('document', file);
      
      // Upload file to extract content
      const response = await fetch('/api/document-analysis/extract', {
        method: 'POST',
        body: formData,
      });
      
      const result = await response.json();
      
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not extract content from document');
      }
      
      // Success - Update state with extracted content
      setUploadedContent(result.content);
      setUploadedFileInfo(result.file);
      
      // Auto-analyze the document
      analyzeDocument(result.file.path);
      
      toast({
        title: "Extraction Successful",
        description: "Content has been extracted from your document",
      });
    } catch (error: any) {
      console.error('Error uploading document:', error);
      setExtractionError(error.message || 'An error occurred during content extraction');
      
      toast({
        title: "Extraction Error",
        description: error.message || 'An error occurred during content extraction',
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };
  
  // Analyze document content to extract structured data
  const analyzeDocument = async (filePath?: string) => {
    if (!uploadedContent && !filePath) return;
    
    setIsAnalyzing(true);
    
    try {
      // Send request to analyze document
      const response = await fetch('/api/documents/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filePath: filePath || uploadedFileInfo?.path,
          documentType: 'standard',
        }),
      });
      
      if (!response.ok) {
        throw new Error('Could not analyze document');
      }
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Document analysis failed');
      }
      
      // Set analyzed data
      setAnalyzedData(result.analysis);
      
      // Update the requirements and details from the analysis
      if (result.analysis?.content?.requirements) {
        setRequirements(result.analysis.content.requirements);
      }
      
      if (result.analysis?.content?.details) {
        setDetails(result.analysis.content.details);
      }
      
      toast({
        title: "Analysis Successful",
        description: "Information extracted from the standard document",
      });
    } catch (error: any) {
      console.error('Error analyzing document:', error);
      toast({
        title: "Analysis Error",
        description: error.message || 'An error occurred during document analysis',
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  // Navigate between steps
  const goToNextStep = () => {
    // Validate before proceeding to next step
    if (currentStep === 1 && !selectedProduct) {
      toast({
        title: "Error",
        description: "Please select a product to continue",
        variant: "destructive",
      });
      return;
    }
    
    if (currentStep === 2 && selectedFormulations.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one formulation to continue",
        variant: "destructive",
      });
      return;
    }
    
    if (currentStep === 3 && creationMethod === 'upload' && !uploadedContent) {
      toast({
        title: "Error",
        description: "Please upload and extract a document first",
        variant: "destructive",
      });
      return;
    }
    
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };
  
  const goToPreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  // Submit the standard
  const handleSubmit = async () => {
    try {
      // Prepare data from either manual entry or document upload
      const standardData = {
        code: documentCode,
        name: standardName,
        version: standardVersion,
        productId: selectedProduct?.id,
        formulation_ids: selectedFormulations,
        effective_date: effectiveDate ? formatDate(effectiveDate) : undefined,
        expiry_date: expiryDate ? formatDate(expiryDate) : undefined,
        status: standardStatus,
        details: details,
        requirements: requirements,
        file_path: uploadedFileInfo?.path,
        file_name: uploadedFileInfo?.originalname,
        file_type: uploadedFileInfo?.mimetype,
        file_size: uploadedFileInfo?.size,
        content_text: uploadedContent
      };
      
      // Send data to API
      const response = await fetch('/api/standards/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(standardData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'An error occurred');
      }
      
      const result = await response.json();
      
      toast({
        title: "Standard Created Successfully",
        description: `Standard ${result.code || documentCode} has been created.`,
      });
      
      // Navigate to standards list
      setLocation('/standards');
    } catch (error) {
      console.error('Error submitting standard:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : 'Could not create standard',
        variant: "destructive",
      });
    }
  };
  
  return (
    <MainLayout>
      <Helmet>
        <title>Create New Standard | Pharma LIMS</title>
      </Helmet>
      
      <div className="container mx-auto py-6">
        <div className="flex items-center mb-6">
          <Button
            variant="outline"
            size="sm"
            className="mr-4"
            onClick={() => setLocation('/standards')}
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
          <h1 className="text-2xl font-bold">Create New Standard</h1>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Create Standard Test Method</CardTitle>
            <CardDescription>Follow the steps to create a new standard</CardDescription>
          </CardHeader>
          
          <CardContent>
            {/* Progress steps bar */}
            <div className="grid grid-cols-4 gap-2 mb-6">
              <div 
                className={`p-3 text-center rounded-l-md relative ${
                  currentStep === 1 ? 'bg-primary text-white' : 'bg-muted'
                }`}
              >
                <div className="font-medium">1. Select Product</div>
                {currentStep === 1 && <div className="absolute bottom-0 left-0 right-0 h-1 bg-white"></div>}
              </div>
              <div 
                className={`p-3 text-center relative ${
                  currentStep === 2 ? 'bg-primary text-white' : 'bg-muted'
                }`}
              >
                <div className="font-medium">2. Select Formulations</div>
                {currentStep === 2 && <div className="absolute bottom-0 left-0 right-0 h-1 bg-white"></div>}
              </div>
              <div 
                className={`p-3 text-center relative ${
                  currentStep === 3 ? 'bg-primary text-white' : 'bg-muted'
                }`}
              >
                <div className="font-medium">3. Standard Details</div>
                {currentStep === 3 && <div className="absolute bottom-0 left-0 right-0 h-1 bg-white"></div>}
              </div>
              <div 
                className={`p-3 text-center rounded-r-md relative ${
                  currentStep === 4 ? 'bg-primary text-white' : 'bg-muted'
                }`}
              >
                <div className="font-medium">4. Review & Save</div>
                {currentStep === 4 && <div className="absolute bottom-0 left-0 right-0 h-1 bg-white"></div>}
              </div>
            </div>
            
            {/* Step 1: Select Product */}
            {currentStep === 1 && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Select Product</h3>
                
                <div className="mb-4">
                  <div className="relative w-full">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                    <Input
                      placeholder="Search products by name, code..."
                      className="pl-10"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
                
                <div className="border rounded-md overflow-hidden mb-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[60px]"></TableHead>
                        <TableHead className="w-[120px]">Product Code</TableHead>
                        <TableHead>Product Name</TableHead>
                        <TableHead>Description</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoadingProducts ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4">Loading products...</TableCell>
                        </TableRow>
                      ) : filteredProducts && filteredProducts.length > 0 ? (
                        filteredProducts.map((product) => (
                          <TableRow 
                            key={product.id}
                            className={selectedProduct?.id === product.id ? 'bg-muted' : ''}
                            onClick={() => handleProductSelect(product)}
                          >
                            <TableCell>
                              <input 
                                type="radio" 
                                name="product" 
                                checked={selectedProduct?.id === product.id}
                                onChange={() => handleProductSelect(product)}
                                className="h-4 w-4"
                              />
                            </TableCell>
                            <TableCell className="font-medium">{product.code}</TableCell>
                            <TableCell>{product.name}</TableCell>
                            <TableCell>{product.description}</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4">
                            {searchTerm ? 'No matching products found' : 'No products available'}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                
                <div className="grid grid-cols-2 gap-6 mb-4">
                  <div>
                    <label className="block font-medium mb-2">Test Method Type:</label>
                    <Select value={testMethodType} onValueChange={setTestMethodType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select test method type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="dissolution">Dissolution Test</SelectItem>
                        <SelectItem value="assay">Assay</SelectItem>
                        <SelectItem value="identification">Identification</SelectItem>
                        <SelectItem value="uniformity">Uniformity of Dosage Units</SelectItem>
                        <SelectItem value="microbial">Microbial Limits</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <label className="block font-medium mb-2">Standard Code:</label>
                    <Input 
                      placeholder="Standard code will be auto-generated"
                      value={documentCode}
                      onChange={(e) => setDocumentCode(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}
            
            {/* Step 2: Select Formulations */}
            {currentStep === 2 && (
              <div>
                <h3 className="text-lg font-semibold mb-4">
                  Select Formulations for {selectedProduct?.name}
                </h3>
                <p className="mb-4">Select the formulations that this standard will apply to:</p>
                
                <div className="border rounded-md overflow-hidden mb-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[60px]"></TableHead>
                        <TableHead className="w-[120px]">Formulation Code</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead className="w-[100px]">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoadingFormulations ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4">Loading formulations...</TableCell>
                        </TableRow>
                      ) : formulations && formulations.length > 0 ? (
                        formulations.map((formulation) => (
                          <TableRow key={formulation.id}>
                            <TableCell>
                              <Checkbox
                                checked={selectedFormulations.includes(formulation.id)}
                                onCheckedChange={(checked) => 
                                  handleFormulationSelect(formulation.id, checked as boolean)
                                }
                              />
                            </TableCell>
                            <TableCell className="font-medium">{formulation.code}</TableCell>
                            <TableCell>{formulation.description}</TableCell>
                            <TableCell>
                              <Badge variant={formulation.status === 'active' ? 'default' : 'secondary'}>
                                {formulation.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4">
                            No formulations available for this product
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
            
            {/* Step 3: Standard Details */}
            {currentStep === 3 && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Standard Details</h3>
                
                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block font-medium mb-2">Standard Name:</label>
                    <Input 
                      placeholder="Standard name"
                      value={standardName}
                      onChange={(e) => setStandardName(e.target.value)}
                    />
                  </div>
                  
                  <div>
                    <label className="block font-medium mb-2">Version:</label>
                    <Input 
                      placeholder="Version number"
                      value={standardVersion}
                      onChange={(e) => setStandardVersion(e.target.value)}
                    />
                  </div>
                  
                  <div>
                    <label className="block font-medium mb-2">Status:</label>
                    <Select value={standardStatus} onValueChange={setStandardStatus}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="retired">Retired</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <label className="block font-medium mb-2">Effective Date:</label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className="w-full justify-start text-left font-normal"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {effectiveDate ? formatDate(effectiveDate) : "Select date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={effectiveDate}
                          onSelect={setEffectiveDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
                
                <Tabs 
                  value={creationMethod} 
                  onValueChange={setCreationMethod}
                  className="mb-6"
                >
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="manual">Manual Entry</TabsTrigger>
                    <TabsTrigger value="upload">Upload Document</TabsTrigger>
                  </TabsList>
                  
                  {/* Manual Entry Content */}
                  <TabsContent value="manual" className="space-y-4">
                    <div>
                      <label className="block font-medium mb-2">Requirements:</label>
                      <Textarea 
                        placeholder="Enter requirements"
                        value={requirements}
                        onChange={(e) => setRequirements(e.target.value)}
                        className="min-h-[150px]"
                      />
                    </div>
                    
                    <div>
                      <label className="block font-medium mb-2">Details:</label>
                      <Textarea 
                        placeholder="Enter detailed description"
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        className="min-h-[200px]"
                      />
                    </div>
                  </TabsContent>
                  
                  {/* Document Upload Content */}
                  <TabsContent value="upload" className="space-y-4">
                    <div className="grid w-full items-center gap-1.5">
                      <Label htmlFor="document">Select document</Label>
                      <div 
                        className="border-2 border-dashed rounded-md p-6 flex flex-col items-center justify-center bg-muted/20 cursor-pointer"
                        onClick={() => document.getElementById('document')?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          e.currentTarget.classList.add('border-primary');
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          e.currentTarget.classList.remove('border-primary');
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          e.currentTarget.classList.remove('border-primary');
                          
                          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                            const droppedFile = e.dataTransfer.files[0];
                            const fileExtension = droppedFile.name.split('.').pop()?.toLowerCase();
                            const allowedExtensions = ['doc', 'docx', 'pdf', 'txt', 'rtf'];
                            
                            if (fileExtension && allowedExtensions.includes(fileExtension)) {
                              setFile(droppedFile);
                              setUploadedContent(null);
                              setUploadedFileInfo(null);
                              setExtractionError(null);
                            } else {
                              toast({
                                title: "Unsupported Format",
                                description: "Please select a DOCX, PDF, TXT, or RTF file",
                                variant: "destructive",
                              });
                            }
                          }
                        }}
                      >
                        {file ? (
                          <div className="flex flex-col items-center gap-2">
                            <FileText className="h-10 w-10 text-blue-500" />
                            <p className="text-sm font-medium">{file.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {Math.round(file.size / 1024)} KB
                            </p>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-2">
                            <Upload className="h-10 w-10 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                              Drag and drop document here or click to browse
                            </p>
                          </div>
                        )}
                        <Input
                          id="document"
                          type="file"
                          className="hidden"
                          onChange={handleFileChange}
                          accept=".doc,.docx,.pdf,.txt,.rtf"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        The system will store and display the document content for version comparison
                      </p>
                    </div>
                    
                    <div className="flex justify-center">
                      <Button 
                        onClick={() => handleUpload()} 
                        className="w-full" 
                        disabled={!file || isUploading}
                      >
                        {isUploading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload className="mr-2 h-4 w-4" />
                            Upload Document
                          </>
                        )}
                      </Button>
                    </div>
                    
                    {extractionError && (
                      <Alert variant="destructive" className="mt-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{extractionError}</AlertDescription>
                      </Alert>
                    )}
                    
                    {uploadedContent && (
                      <div className="border rounded-md p-4">
                        <h4 className="font-medium mb-2">Extracted Content Preview:</h4>
                        <div className="bg-muted p-4 rounded-md overflow-auto max-h-[200px]">
                          <pre className="whitespace-pre-wrap text-sm">{uploadedContent.substring(0, 500)}...</pre>
                        </div>
                      </div>
                    )}
                    
                    {/* Show analyzed data if available */}
                    {analyzedData && (
                      <Alert>
                        <CheckCircle className="h-4 w-4" />
                        <AlertTitle>Document Analyzed</AlertTitle>
                        <AlertDescription>
                          Content extracted and analyzed successfully
                        </AlertDescription>
                      </Alert>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            )}
            
            {/* Step 4: Review & Save */}
            {currentStep === 4 && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Review Standard</h3>
                
                <div className="grid grid-cols-2 gap-6 mb-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Product & Formulation Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div>
                        <span className="font-medium">Product:</span> {selectedProduct?.name} ({selectedProduct?.code})
                      </div>
                      <div>
                        <span className="font-medium">Formulations:</span>
                        <ul className="list-disc list-inside ml-2">
                          {formulations?.filter(f => selectedFormulations.includes(f.id))
                            .map(f => (
                              <li key={f.id}>{f.code} - {f.description}</li>
                            ))}
                        </ul>
                      </div>
                      <div>
                        <span className="font-medium">Test Method Type:</span> {testMethodType}
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Standard Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div>
                        <span className="font-medium">Code:</span> {documentCode}
                      </div>
                      <div>
                        <span className="font-medium">Name:</span> {standardName}
                      </div>
                      <div>
                        <span className="font-medium">Version:</span> {standardVersion}
                      </div>
                      <div>
                        <span className="font-medium">Status:</span> {standardStatus}
                      </div>
                      <div>
                        <span className="font-medium">Effective Date:</span> {effectiveDate ? formatDate(effectiveDate) : 'Not set'}
                      </div>
                      <div>
                        <span className="font-medium">Creation Method:</span> {creationMethod === 'manual' ? 'Manual Entry' : 'Document Upload'}
                      </div>
                      {uploadedFileInfo && (
                        <div>
                          <span className="font-medium">Document:</span> {uploadedFileInfo.originalname} ({Math.round(uploadedFileInfo.size / 1024)} KB)
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Content Preview</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Tabs defaultValue="requirements">
                      <TabsList>
                        <TabsTrigger value="requirements">Requirements</TabsTrigger>
                        <TabsTrigger value="details">Details</TabsTrigger>
                      </TabsList>
                      <TabsContent value="requirements" className="mt-2">
                        <div className="border rounded-md p-4 whitespace-pre-wrap">
                          {requirements || 'No requirements specified'}
                        </div>
                      </TabsContent>
                      <TabsContent value="details" className="mt-2">
                        <div className="border rounded-md p-4 whitespace-pre-wrap">
                          {details || 'No details specified'}
                        </div>
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </div>
            )}
          </CardContent>
          
          <CardFooter className="flex justify-between">
            <Button
              variant="outline"
              onClick={goToPreviousStep}
              disabled={currentStep === 1}
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Previous
            </Button>
            
            {currentStep < 4 ? (
              <Button onClick={goToNextStep}>
                Next <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit}>
                <CheckCircle className="mr-2 h-4 w-4" /> Create Standard
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>
    </MainLayout>
  );
}

export default StandardsCreateWithUpload;