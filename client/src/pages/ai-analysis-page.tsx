import { useState } from "react";
import { MainLayout } from "@/components/layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Brain, Upload, FileText, Laptop, Search, Book, Beaker } from "lucide-react";

export default function AIAnalysisPage() {
  const [fileSelected, setFileSelected] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [textQuery, setTextQuery] = useState("");
  
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setFileSelected(files[0]);
    }
  };
  
  const handleSubmitDocument = () => {
    setIsProcessing(true);
    // In a real implementation, this would call the FastAPI service
    setTimeout(() => {
      setIsProcessing(false);
      // Show success or processed result
    }, 2000);
  };
  
  const handleTextQuery = () => {
    setIsProcessing(true);
    // In a real implementation, this would call the FastAPI service
    setTimeout(() => {
      setIsProcessing(false);
      // Show processed result
    }, 1500);
  };

  return (
    <MainLayout title="AI Analysis">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">AI Analysis Tools</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card className="bg-white md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Brain className="mr-2 h-5 w-5 text-primary-600" />
              Laboratory AI Assistant
            </CardTitle>
            <CardDescription>
              Use AI to analyze documents, extract testing methods, and analyze standards
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="document">
              <TabsList className="grid grid-cols-3 mb-6">
                <TabsTrigger value="document">Document Analysis</TabsTrigger>
                <TabsTrigger value="methods">Extract Methods</TabsTrigger>
                <TabsTrigger value="query">Query Standards</TabsTrigger>
              </TabsList>
              
              <TabsContent value="document">
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-neutral-200 rounded-lg p-6 text-center bg-neutral-50">
                    <div className="flex justify-center mb-4">
                      <FileText className="h-12 w-12 text-neutral-400" />
                    </div>
                    <h3 className="text-lg font-medium mb-2">Upload Testing Document</h3>
                    <p className="text-neutral-500 text-sm mb-4">
                      Upload a document to extract information, analyze content, and identify key testing parameters
                    </p>
                    <Input
                      type="file"
                      accept=".pdf,.doc,.docx,.txt"
                      className="hidden"
                      id="document-upload"
                      onChange={handleFileUpload}
                    />
                    <Label htmlFor="document-upload" className="cursor-pointer">
                      <div className="bg-primary-600 text-white py-2 px-4 rounded-md inline-flex items-center">
                        <Upload className="h-4 w-4 mr-2" />
                        Choose File
                      </div>
                    </Label>
                    {fileSelected && (
                      <div className="mt-4 text-sm">
                        Selected: {fileSelected.name}
                      </div>
                    )}
                  </div>
                  
                  <Button 
                    className="w-full" 
                    disabled={!fileSelected || isProcessing}
                    onClick={handleSubmitDocument}
                  >
                    {isProcessing ? "Processing..." : "Analyze Document"}
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="methods">
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-neutral-200 rounded-lg p-6 text-center bg-neutral-50">
                    <div className="flex justify-center mb-4">
                      <Beaker className="h-12 w-12 text-neutral-400" />
                    </div>
                    <h3 className="text-lg font-medium mb-2">Extract Testing Methods</h3>
                    <p className="text-neutral-500 text-sm mb-4">
                      Upload a document to automatically extract testing methods and specifications
                    </p>
                    <Input
                      type="file"
                      accept=".pdf,.doc,.docx,.txt"
                      className="hidden"
                      id="method-upload"
                      onChange={handleFileUpload}
                    />
                    <Label htmlFor="method-upload" className="cursor-pointer">
                      <div className="bg-primary-600 text-white py-2 px-4 rounded-md inline-flex items-center">
                        <Upload className="h-4 w-4 mr-2" />
                        Choose File
                      </div>
                    </Label>
                    {fileSelected && (
                      <div className="mt-4 text-sm">
                        Selected: {fileSelected.name}
                      </div>
                    )}
                  </div>
                  
                  <Button 
                    className="w-full" 
                    disabled={!fileSelected || isProcessing}
                    onClick={handleSubmitDocument}
                  >
                    {isProcessing ? "Extracting..." : "Extract Methods"}
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="query">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="query">Enter your question about standards or methods:</Label>
                    <Textarea
                      id="query"
                      placeholder="e.g., What are the key specifications for HPLC analysis of acetaminophen?"
                      className="min-h-[120px]"
                      value={textQuery}
                      onChange={(e) => setTextQuery(e.target.value)}
                    />
                  </div>
                  
                  <Button 
                    className="w-full" 
                    disabled={!textQuery || isProcessing}
                    onClick={handleTextQuery}
                  >
                    {isProcessing ? "Processing..." : "Submit Query"}
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
        
        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Book className="mr-2 h-5 w-5 text-primary-600" />
              AI Features
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start">
                <div className="h-10 w-10 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center mr-3 flex-shrink-0">
                  <Search className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-medium text-sm">Document Analysis</h3>
                  <p className="text-neutral-500 text-sm mt-1">
                    Extract key information from testing documents, standards, and regulatory PDFs
                  </p>
                </div>
              </div>
              
              <div className="flex items-start">
                <div className="h-10 w-10 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center mr-3 flex-shrink-0">
                  <Beaker className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-medium text-sm">Testing Method Extraction</h3>
                  <p className="text-neutral-500 text-sm mt-1">
                    Automatically extract testing procedures, parameters, and acceptance criteria
                  </p>
                </div>
              </div>
              
              <div className="flex items-start">
                <div className="h-10 w-10 rounded-lg bg-green-100 text-green-600 flex items-center justify-center mr-3 flex-shrink-0">
                  <Laptop className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-medium text-sm">Standard Analysis</h3>
                  <p className="text-neutral-500 text-sm mt-1">
                    Compare standards, identify differences, and suggest improvements
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <p className="text-xs text-neutral-500">
              Powered by FastAPI and AI models specialized for laboratory standards and methods.
            </p>
          </CardFooter>
        </Card>
      </div>
      
      <Card className="bg-white">
        <CardHeader>
          <CardTitle>Analysis Results</CardTitle>
          <CardDescription>
            View and interpret AI analysis results
          </CardDescription>
        </CardHeader>
        <CardContent className="h-64 flex items-center justify-center border-2 border-dashed border-neutral-200 rounded-lg">
          <div className="text-center text-neutral-500">
            <Brain className="h-12 w-12 mx-auto mb-4 text-neutral-300" />
            <p>No analysis results yet</p>
            <p className="text-sm">Upload a document or submit a query to see results here</p>
          </div>
        </CardContent>
      </Card>
    </MainLayout>
  );
}
