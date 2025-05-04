import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MainLayout } from '@/components/layout';
import StandardsComparisonView from '@/components/standards/StandardsComparisonView';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import DocumentProcessor from '@/components/documents/DocumentProcessor';
import { ExternalLink, FileUp, FileText, Layers, PanelLeftOpen } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogTrigger } from '@/components/ui/dialog';
import { ExtractedInfo } from '@/utils/documentExtraction';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface Standard {
  id: number;
  code: string;
  name: string;
  version: string;
  productId?: number;
  status: string;
  createdAt: string;
  details?: string;
  requirements?: string;
  effectiveDate?: string;
  expiryDate?: string;
  description?: string;
}

const EnhancedStandardsComparisonPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('comparison');
  const [documentDialogOpen, setDocumentDialogOpen] = useState<boolean>(false);
  const [extractedInfo, setExtractedInfo] = useState<ExtractedInfo | null>(null);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);
  
  // Fetch standards data (replace with your actual API endpoint)
  const { data: standards, isLoading, error } = useQuery({
    queryKey: ['/api/standards'],
    queryFn: async () => {
      const response = await fetch('/api/standards');
      if (!response.ok) throw new Error('Failed to fetch standards');
      return response.json();
    }
  });

  const handleExtractedData = (data: ExtractedInfo) => {
    setExtractedInfo(data);
    setDocumentDialogOpen(false);
  };

  const exportToPdf = async () => {
    setExportingPdf(true);
    try {
      const element = document.getElementById('standards-comparison');
      if (!element) throw new Error('Comparison element not found');
      
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      const imgWidth = 210; // A4 width in mm
      const imgHeight = canvas.height * imgWidth / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save('standards-comparison.pdf');
    } catch (err) {
      console.error('Error exporting to PDF:', err);
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <MainLayout>
      <div className="container px-4 py-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Enhanced Standards Comparison</h1>
            <p className="text-muted-foreground">
              Compare multiple versions of product quality standards with advanced features
            </p>
          </div>
          
          <div className="flex space-x-2 mt-4 md:mt-0">
            <Dialog open={documentDialogOpen} onOpenChange={setDocumentDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <FileUp className="mr-2 h-4 w-4" />
                  Import from Document
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl">
                <DialogHeader>
                  <DialogTitle>Import from Document</DialogTitle>
                  <DialogDescription>
                    Upload a PDF or Word document to automatically extract standards information
                  </DialogDescription>
                </DialogHeader>
                <DocumentProcessor onExtractedData={handleExtractedData} onClose={() => setDocumentDialogOpen(false)} />
              </DialogContent>
            </Dialog>
            
            <Button onClick={exportToPdf} disabled={exportingPdf}>
              <FileText className="mr-2 h-4 w-4" />
              {exportingPdf ? 'Exporting...' : 'Export to PDF'}
            </Button>
          </div>
        </div>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <div className="flex justify-between items-center">
            <TabsList>
              <TabsTrigger value="comparison">
                <Layers className="h-4 w-4 mr-2" />
                Comparison
              </TabsTrigger>
              <TabsTrigger value="extracted">
                <PanelLeftOpen className="h-4 w-4 mr-2" />
                Extracted Data
              </TabsTrigger>
            </TabsList>
          </div>
          
          <TabsContent value="comparison" className="space-y-4">
            <div id="standards-comparison">
              {isLoading ? (
                <Card>
                  <CardContent className="py-10">
                    <div className="flex justify-center">
                      <div className="animate-pulse flex space-x-4">
                        <div className="rounded-full bg-muted h-10 w-10"></div>
                        <div className="flex-1 space-y-6 py-1">
                          <div className="h-2 bg-muted rounded"></div>
                          <div className="space-y-3">
                            <div className="grid grid-cols-3 gap-4">
                              <div className="h-2 bg-muted rounded col-span-2"></div>
                              <div className="h-2 bg-muted rounded col-span-1"></div>
                            </div>
                            <div className="h-2 bg-muted rounded"></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : error ? (
                <Alert variant="destructive">
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>
                    Failed to load standards data. Please try again later.
                  </AlertDescription>
                </Alert>
              ) : standards && standards.length > 0 ? (
                <StandardsComparisonView standards={standards} />
              ) : (
                <Card>
                  <CardContent className="py-10">
                    <div className="text-center">
                      <div className="rounded-full bg-muted p-3 w-12 h-12 flex items-center justify-center mx-auto mb-4">
                        <FileText className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <h3 className="text-lg font-medium mb-2">No Standards Available</h3>
                      <p className="text-muted-foreground mb-4">
                        There are no standards available for comparison. Try uploading a document first.
                      </p>
                      <Button onClick={() => setDocumentDialogOpen(true)}>
                        Upload Document
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="extracted" className="space-y-4">
            {extractedInfo ? (
              <Card>
                <CardHeader>
                  <CardTitle>Extracted Information</CardTitle>
                  <CardDescription>
                    Information automatically extracted from document
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Chemicals */}
                  <div>
                    <h3 className="text-lg font-medium mb-2">Chemicals & Reference Materials</h3>
                    {extractedInfo.chemicals.length > 0 ? (
                      <div className="border rounded-md p-4">
                        <ul className="space-y-2">
                          {extractedInfo.chemicals.map((chem, index) => (
                            <li key={index} className="flex items-start">
                              <div className="flex-1">
                                <span className="font-medium">{chem.name}</span>
                                {chem.type && (
                                  <span className="text-xs bg-muted text-muted-foreground rounded px-2 py-1 ml-2">
                                    {chem.type}
                                  </span>
                                )}
                                {chem.context && (
                                  <p className="text-sm text-muted-foreground mt-1">
                                    Context: "{chem.context}"
                                  </p>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No chemicals found in the document</p>
                    )}
                  </div>
                  
                  <Separator />
                  
                  {/* Standards */}
                  <div>
                    <h3 className="text-lg font-medium mb-2">Standards</h3>
                    {extractedInfo.standards.length > 0 ? (
                      <div className="border rounded-md p-4">
                        <ul className="space-y-2">
                          {extractedInfo.standards.map((std, index) => (
                            <li key={index} className="flex items-start">
                              <div className="flex-1">
                                <span className="font-medium">{std.code}</span>
                                {std.context && (
                                  <p className="text-sm text-muted-foreground mt-1">
                                    Context: "{std.context}"
                                  </p>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No standards found in the document</p>
                    )}
                  </div>
                  
                  <Separator />
                  
                  {/* Requirements */}
                  <div>
                    <h3 className="text-lg font-medium mb-2">Requirements</h3>
                    {extractedInfo.requirements.length > 0 ? (
                      <div className="border rounded-md p-4">
                        <ul className="space-y-2">
                          {extractedInfo.requirements.map((req, index) => (
                            <li key={index} className="flex items-start">
                              <div className="flex-1">
                                <span className="font-medium">{req.text}</span>
                                {req.context && (
                                  <p className="text-sm text-muted-foreground mt-1">
                                    Context: "{req.context}"
                                  </p>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No requirements found in the document</p>
                    )}
                  </div>
                  
                  <Separator />
                  
                  {/* Test Methods */}
                  <div>
                    <h3 className="text-lg font-medium mb-2">Test Methods</h3>
                    {extractedInfo.testMethods.length > 0 ? (
                      <div className="border rounded-md p-4">
                        <ul className="space-y-2">
                          {extractedInfo.testMethods.map((method, index) => (
                            <li key={index} className="flex items-start">
                              <div className="flex-1">
                                <span className="font-medium">{method.name}</span>
                                {method.context && (
                                  <p className="text-sm text-muted-foreground mt-1">
                                    Context: "{method.context}"
                                  </p>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No test methods found in the document</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-10">
                  <div className="text-center">
                    <div className="rounded-full bg-muted p-3 w-12 h-12 flex items-center justify-center mx-auto mb-4">
                      <FileUp className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-medium mb-2">No Extracted Data</h3>
                    <p className="text-muted-foreground mb-4">
                      Upload a document to extract information automatically
                    </p>
                    <Button onClick={() => setDocumentDialogOpen(true)}>
                      Upload Document
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default EnhancedStandardsComparisonPage;