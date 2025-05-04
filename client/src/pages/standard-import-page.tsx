import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { FileUploader } from '@/components/FileUploader';
import { useToast } from '@/hooks/use-toast';
import { Spinner } from '@/components/Spinner';
import { AlertCircle, FileText, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useLocation } from 'wouter';
import { api } from '@/lib/api';

export default function StandardImportPage() {
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<any>(null);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const [_, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    setIsUploading(true);
    setError(null);
    
    const formData = new FormData();
    formData.append('document', files[0]);
    
    try {
      const response = await api.post('/api/documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      if (response.data.success) {
        setUploadedFile(response.data.file);
        toast({
          title: 'Tải lên thành công',
          description: 'Tài liệu đã được tải lên thành công',
        });
      } else {
        setError(response.data.message || 'Lỗi không xác định khi tải lên tài liệu');
      }
    } catch (err: any) {
      console.error('Error uploading file:', err);
      setError(err.response?.data?.message || 'Lỗi khi tải lên tài liệu');
      toast({
        variant: 'destructive',
        title: 'Lỗi tải lên',
        description: err.response?.data?.message || 'Không thể tải lên tài liệu',
      });
    } finally {
      setIsUploading(false);
    }
  };
  
  const handleAnalyzeDocument = async () => {
    if (!uploadedFile) return;
    
    setIsAnalyzing(true);
    setError(null);
    
    try {
      const response = await api.post('/api/documents/analyze', {
        filePath: uploadedFile.path,
        documentType: 'standard', // Định nghĩa loại tài liệu là tiêu chuẩn
      });
      
      if (response.data.success) {
        setAnalysisResult(response.data.analysis);
        toast({
          title: 'Phân tích thành công',
          description: 'Tài liệu đã được phân tích thành công',
        });
      } else {
        setError(response.data.message || 'Lỗi không xác định khi phân tích tài liệu');
      }
    } catch (err: any) {
      console.error('Error analyzing document:', err);
      setError(err.response?.data?.message || 'Lỗi khi phân tích tài liệu');
      toast({
        variant: 'destructive',
        title: 'Lỗi phân tích',
        description: err.response?.data?.message || 'Không thể phân tích tài liệu',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  const handleCreateStandard = async () => {
    if (!analysisResult) return;
    
    // Tạo tiêu chuẩn mới với dữ liệu đã phân tích
    try {
      const standardData = {
        name: analysisResult.title,
        code: `TC-${analysisResult.title.slice(0, 8)}`,
        status: 'draft',
        version: '1.0',
        requirements: analysisResult.content.requirements,
        testMethods: analysisResult.content.testMethods,
        details: analysisResult.content.details,
      };
      
      const response = await api.post('/api/standards', standardData);
      
      if (response.data && response.data.id) {
        toast({
          title: 'Tạo tiêu chuẩn thành công',
          description: 'Tiêu chuẩn mới đã được tạo từ tài liệu.',
        });
        
        // Chuyển hướng đến trang chỉnh sửa tiêu chuẩn
        setLocation(`/standards/${response.data.id}`);
      }
    } catch (err: any) {
      console.error('Error creating standard:', err);
      toast({
        variant: 'destructive',
        title: 'Lỗi tạo tiêu chuẩn',
        description: err.response?.data?.message || 'Không thể tạo tiêu chuẩn mới',
      });
    }
  };
  
  return (
    <div className="container mx-auto py-6">
      <div className="flex items-center mb-6">
        <Button 
          variant="ghost" 
          onClick={() => setLocation('/standards')}
          className="mr-2"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Quay lại
        </Button>
        <h1 className="text-2xl font-bold">Nhập tiêu chuẩn từ tài liệu</h1>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left side - Upload area */}
        <Card>
          <CardHeader>
            <CardTitle>1. Tải lên tài liệu</CardTitle>
            <CardDescription>
              Chọn tài liệu tiêu chuẩn để tải lên (PDF, DOC, DOCX, RTF)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Lỗi</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            <div className="mb-4">
              <FileUploader
                onFileSelect={handleFileUpload}
                accept=".pdf,.doc,.docx,.txt,.rtf"
                isUploading={isUploading}
                fileInputRef={fileInputRef}
              >
                <div className="flex flex-col items-center justify-center py-8 border-2 border-dashed border-gray-300 rounded-md">
                  <FileText className="h-10 w-10 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600">
                    Kéo và thả tài liệu hoặc click để chọn
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Hỗ trợ PDF, DOC, DOCX, TXT, RTF (tối đa 10MB)
                  </p>
                  {isUploading && (
                    <div className="mt-3">
                      <Spinner className="h-6 w-6" />
                    </div>
                  )}
                </div>
              </FileUploader>
            </div>
            
            {uploadedFile && (
              <div className="mt-4 p-3 bg-gray-50 rounded-md">
                <div className="flex items-center">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mr-2" />
                  <div>
                    <p className="font-medium text-sm">Tài liệu đã tải lên</p>
                    <p className="text-xs text-gray-500">{uploadedFile.originalname}</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => {
                setUploadedFile(null);
                setAnalysisResult(null);
                if (fileInputRef.current) {
                  fileInputRef.current.value = '';
                }
              }}
              disabled={!uploadedFile || isAnalyzing}
            >
              Xóa
            </Button>
            <Button 
              onClick={handleAnalyzeDocument} 
              disabled={!uploadedFile || isAnalyzing}
            >
              {isAnalyzing ? (
                <>
                  <Spinner className="mr-2 h-4 w-4" />
                  Đang phân tích...
                </>
              ) : (
                'Phân tích tài liệu'
              )}
            </Button>
          </CardFooter>
        </Card>
        
        {/* Right side - Analysis results */}
        <Card>
          <CardHeader>
            <CardTitle>2. Kết quả phân tích</CardTitle>
            <CardDescription>
              Xem kết quả phân tích từ tài liệu
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!analysisResult ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <FileText className="h-10 w-10 text-gray-400 mb-2" />
                <p className="text-gray-500">
                  Tải lên và phân tích tài liệu để xem kết quả
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Tiêu đề</Label>
                  <p className="text-sm">{analysisResult.title}</p>
                </div>
                
                <div>
                  <Label className="text-sm font-medium">Yêu cầu chất lượng</Label>
                  <div 
                    className="mt-1 p-3 bg-gray-50 rounded-md text-sm max-h-40 overflow-y-auto"
                    dangerouslySetInnerHTML={{ __html: analysisResult.content.requirements }}
                  />
                </div>
                
                <div>
                  <Label className="text-sm font-medium">Phương pháp kiểm nghiệm</Label>
                  <div 
                    className="mt-1 p-3 bg-gray-50 rounded-md text-sm max-h-40 overflow-y-auto"
                    dangerouslySetInnerHTML={{ __html: analysisResult.content.testMethods }}
                  />
                </div>
                
                <div>
                  <Label className="text-sm font-medium">Quy trình chi tiết</Label>
                  <div 
                    className="mt-1 p-3 bg-gray-50 rounded-md text-sm max-h-40 overflow-y-auto"
                    dangerouslySetInnerHTML={{ __html: analysisResult.content.details }}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Hóa chất được phát hiện</Label>
                    <ul className="mt-1 p-3 bg-gray-50 rounded-md text-sm max-h-40 overflow-y-auto">
                      {analysisResult.entities.chemicals.map((chemical: string, index: number) => (
                        <li key={index} className="text-sm py-0.5">{chemical}</li>
                      ))}
                    </ul>
                  </div>
                  
                  <div>
                    <Label className="text-sm font-medium">Thiết bị được phát hiện</Label>
                    <ul className="mt-1 p-3 bg-gray-50 rounded-md text-sm max-h-40 overflow-y-auto">
                      {analysisResult.entities.equipment.map((equipment: string, index: number) => (
                        <li key={index} className="text-sm py-0.5">{equipment}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button 
              className="w-full" 
              onClick={handleCreateStandard}
              disabled={!analysisResult}
            >
              Tạo tiêu chuẩn mới
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}