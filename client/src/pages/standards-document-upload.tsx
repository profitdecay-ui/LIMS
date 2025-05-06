import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { Helmet } from 'react-helmet';
import { MainLayout } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Form, 
  FormControl, 
  FormDescription, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from '@/components/ui/form';
import { ArrowLeft, File, Upload, Loader2, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function StandardsDocumentUpload() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedContent, setUploadedContent] = useState<string | null>(null);
  const [uploadedFileInfo, setUploadedFileInfo] = useState<any>(null);
  const [extractionError, setExtractionError] = useState<string | null>(null);
  
  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] || null;
    setFile(selectedFile);
    
    // Reset states when a new file is selected
    setUploadedContent(null);
    setUploadedFileInfo(null);
    setExtractionError(null);
  };
  
  // Handle file upload
  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn một tệp để tải lên",
        variant: "destructive",
      });
      return;
    }
    
    // Check file extension
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    const allowedExtensions = ['doc', 'docx', 'pdf', 'txt', 'rtf'];
    
    if (!fileExtension || !allowedExtensions.includes(fileExtension)) {
      toast({
        title: "Định dạng không được hỗ trợ",
        description: "Vui lòng chọn file DOCX, PDF, TXT hoặc RTF",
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
        throw new Error(result.message || 'Không thể trích xuất nội dung từ tài liệu');
      }
      
      // Success - Update state with extracted content
      setUploadedContent(result.content);
      setUploadedFileInfo(result.file);
      
      toast({
        title: "Trích xuất thành công",
        description: "Nội dung đã được trích xuất từ tài liệu của bạn",
      });
    } catch (error: any) {
      console.error('Error uploading document:', error);
      setExtractionError(error.message || 'Có lỗi xảy ra khi trích xuất nội dung');
      
      toast({
        title: "Lỗi khi trích xuất",
        description: error.message || 'Có lỗi xảy ra khi trích xuất nội dung',
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };
  
  // Analyze document to extract requirements and details
  const [analyzedData, setAnalyzedData] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Analyze document content to extract structured data
  const analyzeDocument = async () => {
    if (!uploadedContent || !uploadedFileInfo) return;
    
    setIsAnalyzing(true);
    
    try {
      // Send request to analyze document
      const response = await fetch('/api/documents/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filePath: uploadedFileInfo.path,
          documentType: 'standard',
        }),
      });
      
      if (!response.ok) {
        throw new Error('Không thể phân tích tài liệu');
      }
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Phân tích tài liệu thất bại');
      }
      
      // Set analyzed data
      setAnalyzedData(result.analysis);
      
      toast({
        title: "Phân tích thành công",
        description: "Đã trích xuất thông tin từ tài liệu tiêu chuẩn",
      });
    } catch (error: any) {
      console.error('Error analyzing document:', error);
      toast({
        title: "Lỗi khi phân tích",
        description: error.message || 'Có lỗi xảy ra khi phân tích tài liệu',
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  // Create standard from document
  const handleCreateStandard = async () => {
    if (!uploadedContent || !uploadedFileInfo) return;
    
    try {
      // Extract title and code from analyzed data if available
      const fileNameWithoutExt = uploadedFileInfo.originalname.split('.').slice(0, -1).join('.');
      let title = analyzedData?.title || fileNameWithoutExt || 'Tiêu chuẩn mới';
      let code = analyzedData?.code || `TC-${title.replace(/[^\w\s]/gi, '').replace(/\s+/g, '-').slice(0, 10).toUpperCase()}`;
      
      // Prepare data to save
      const standardData = {
        name: title,
        code: code,
        version: 'v1.0',
        status: 'draft',
        // Use analyzed data or fall back to raw content
        details: analyzedData?.content?.details || uploadedContent,
        requirements: analyzedData?.content?.requirements || `# ${title}\n\nTài liệu gốc: ${uploadedFileInfo.originalname}`,
        // Include additional metadata for the standard
        sourceFile: uploadedFileInfo.originalname,
        sourceFilePath: uploadedFileInfo.path,
        originalFilename: uploadedFileInfo.originalname,
        // If we detected a product association, include it
        productId: null // This could be set based on analysis if available
      };
      
      // Create document for the standard
      const documentData = {
        code: code,
        name: title,
        version: 'v1.0',
        productId: null, // This could be set based on analysis if available
        filePath: uploadedFileInfo.path,
        fileName: uploadedFileInfo.originalname,
        fileType: uploadedFileInfo.mimetype,
        fileSize: uploadedFileInfo.size,
        contentText: uploadedContent,
        description: analyzedData?.content?.details?.substring(0, 200) || 'Tài liệu tiêu chuẩn',
        status: 'draft'
      };
      
      // Create the standard document
      const response = await fetch('/api/standards/documents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(documentData),
      });
      
      if (!response.ok) {
        throw new Error('Không thể tạo tiêu chuẩn mới');
      }
      
      const result = await response.json();
      
      toast({
        title: "Thành công",
        description: `Đã tạo tiêu chuẩn mới: ${title}`,
      });
      
      // If this is a new version and comparison is available, go to comparison page
      if (result.isNewVersion && result.comparisonAvailable && result.comparisonUrl) {
        toast({
          title: "Phiên bản mới",
          description: `Đây là phiên bản mới của một tiêu chuẩn đã tồn tại. Đang chuyển hướng đến trang so sánh...`,
        });
        
        // Navigate to comparison page
        setLocation(result.comparisonUrl);
      } else {
        // Navigate to the standards list
        setLocation('/standards');
      }
    } catch (error: any) {
      console.error('Error creating standard:', error);
      toast({
        title: "Lỗi",
        description: error.message || 'Có lỗi xảy ra khi tạo tiêu chuẩn',
        variant: "destructive",
      });
    }
  };
  
  return (
    <MainLayout>
      <Helmet>
        <title>Tải lên Tài liệu Tiêu chuẩn | Pharma LIMS</title>
      </Helmet>
      
      <div className="container mx-auto py-6">
        <div className="flex items-center mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation('/standards')}
            className="mr-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Quay lại
          </Button>
          
          <div>
            <h1 className="text-2xl font-bold">Tải lên Tài liệu Tiêu chuẩn</h1>
            <p className="text-muted-foreground">
              Tải lên và lưu trữ toàn bộ nội dung tài liệu cho phép so sánh giữa các phiên bản
            </p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Upload form */}
          <Card>
            <CardHeader>
              <CardTitle>Tải lên Tài liệu Tiêu chuẩn</CardTitle>
              <CardDescription>
                Hỗ trợ các định dạng DOCX, PDF, TXT và RTF để lưu trữ và hiển thị đầy đủ nội dung
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpload} className="space-y-6">
                <div className="grid w-full items-center gap-1.5">
                  <Label htmlFor="document">Chọn tài liệu</Label>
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
                            title: "Định dạng không được hỗ trợ",
                            description: "Vui lòng chọn file DOCX, PDF, TXT hoặc RTF",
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
                          Kéo và thả tài liệu vào đây hoặc nhấp để duyệt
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
                    Hệ thống sẽ lưu trữ và hiển thị nội dung của tài liệu để bạn có thể so sánh giữa các phiên bản
                  </p>
                </div>
                
                <div className="flex justify-center">
                  <Button type="submit" className="w-full" disabled={!file || isUploading}>
                    {isUploading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Đang tải lên...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        Tải lên tài liệu
                      </>
                    )}
                  </Button>
                </div>
              </form>
              
              {extractionError && (
                <Alert variant="destructive" className="mt-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Lỗi</AlertTitle>
                  <AlertDescription>{extractionError}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
          
          {/* Document content preview */}
          <Card>
            <CardHeader>
              <CardTitle>Xem trước Nội dung</CardTitle>
              <CardDescription>
                Nội dung của tài liệu được lưu trữ để so sánh giữa các phiên bản
              </CardDescription>
            </CardHeader>
            <CardContent>
              {uploadedContent ? (
                <div className="space-y-4">
                  <div className="bg-muted p-4 rounded-md overflow-auto max-h-[500px]">
                    <pre className="whitespace-pre-wrap text-sm">{uploadedContent}</pre>
                  </div>
                  
                  <Alert className="mt-4">
                    <CheckCircle className="h-4 w-4" />
                    <AlertTitle>Tải lên thành công</AlertTitle>
                    <AlertDescription>
                      Tài liệu tiêu chuẩn "{uploadedFileInfo?.originalname}" đã được lưu trữ
                    </AlertDescription>
                  </Alert>
                  
                  <div className="flex flex-col gap-2 mt-4">
                    <Button 
                      variant="outline" 
                      className="w-full" 
                      onClick={analyzeDocument}
                      disabled={isAnalyzing}
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Đang phân tích tài liệu...
                        </>
                      ) : (
                        <>
                          <FileText className="mr-2 h-4 w-4" />
                          Phân tích cấu trúc tài liệu
                        </>
                      )}
                    </Button>
                    
                    <Button className="w-full" onClick={handleCreateStandard}>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Tạo Tiêu chuẩn từ tài liệu này
                    </Button>
                  </div>
                  
                  {/* Show analyzed data if available */}
                  {analyzedData && (
                    <div className="mt-6 border rounded-md p-4">
                      <h3 className="text-lg font-semibold mb-2">Thông tin trích xuất</h3>
                      
                      <div className="space-y-4">
                        <div className="flex justify-between items-center bg-muted/30 p-2 rounded-md">
                          <div>
                            <p className="font-medium">{analyzedData.title}</p>
                            <p className="text-sm text-muted-foreground">Mã: {analyzedData.code}</p>
                          </div>
                          <Badge variant="outline">{analyzedData.type}</Badge>
                        </div>
                        
                        <Tabs defaultValue="requirements">
                          <TabsList className="grid grid-cols-2">
                            <TabsTrigger value="requirements">Yêu cầu</TabsTrigger>
                            <TabsTrigger value="details">Chi tiết</TabsTrigger>
                          </TabsList>
                          
                          <TabsContent value="requirements" className="mt-2">
                            <div className="bg-muted/20 p-3 rounded-md max-h-[200px] overflow-auto">
                              <div dangerouslySetInnerHTML={{ __html: analyzedData.content.requirements }} />
                            </div>
                          </TabsContent>
                          
                          <TabsContent value="details" className="mt-2">
                            <div className="bg-muted/20 p-3 rounded-md max-h-[200px] overflow-auto">
                              <div dangerouslySetInnerHTML={{ __html: analyzedData.content.details }} />
                            </div>
                          </TabsContent>
                        </Tabs>
                        
                        {analyzedData.entities && (
                          <div className="space-y-2">
                            <h4 className="text-sm font-medium">Thực thể tìm thấy</h4>
                            
                            {analyzedData.entities.chemicals.length > 0 && (
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Hóa chất:</p>
                                <div className="flex flex-wrap gap-1">
                                  {analyzedData.entities.chemicals.map((chem: string, index: number) => (
                                    <Badge key={index} variant="secondary" className="text-xs">
                                      {chem}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                            
                            {analyzedData.entities.equipment.length > 0 && (
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Thiết bị:</p>
                                <div className="flex flex-wrap gap-1">
                                  {analyzedData.entities.equipment.map((eq: string, index: number) => (
                                    <Badge key={index} variant="outline" className="text-xs">
                                      {eq}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[300px] text-center bg-muted/20 rounded-md p-6">
                  <File className="h-10 w-10 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Nội dung tài liệu sẽ xuất hiện ở đây sau khi tải lên
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}

export default StandardsDocumentUpload;