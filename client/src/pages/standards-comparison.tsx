import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { MainLayout } from '@/components/layout';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  Loader2, ArrowLeft, FileText, ArrowUpDown, ArrowRight,
  Check, Upload, Download, GitCompare,
  FileUp, CheckCircle2, AlertCircle, File
} from 'lucide-react';
import { useLocation, useSearch } from 'wouter';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useDropzone } from 'react-dropzone';

interface DocumentInfo {
  id: number;
  version: string;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
}

interface Product {
  id: number;
  name: string;
  code: string;
}

interface Standard {
  id: number;
  code: string;
  name: string;
  version: string;
  status: string;
  createdAt: string;
  productId: number;
  documents: DocumentInfo[];
}

interface DiffPart {
  value: string;
  added?: boolean;
  removed?: boolean;
}

export default function StandardsComparisonPage() {
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const productId = params.get('productId');
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<string>('upload');
  
  // Upload state
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [version, setVersion] = useState('');
  const [notes, setNotes] = useState('');
  const [uploadView, setUploadView] = useState<'dropzone' | 'preview'>('dropzone');
  
  // Comparison state
  const [selectedBaseVersion, setSelectedBaseVersion] = useState<string>('');
  const [selectedCompareVersion, setSelectedCompareVersion] = useState<string>('');
  const [comparisonResult, setComparisonResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Dropzone configuration
  const onDrop = (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setUploadView('preview');
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    maxFiles: 1,
  });

  // Fetch product and standards info
  const { data: productData, isLoading: loadingProduct } = useQuery({
    queryKey: ['standards-product', productId],
    queryFn: async () => {
      if (!productId) return null;
      const response = await fetch(`/api/standards/product/${productId}/comparison`);
      if (!response.ok) {
        throw new Error('Failed to load product data');
      }
      return await response.json();
    },
    enabled: !!productId,
  });

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Format date
  const formatDate = (dateString: string): string => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  // Handle upload cancel
  const handleCancelUpload = () => {
    setFile(null);
    setVersion('');
    setNotes('');
    setUploadView('dropzone');
  };

  // Handle upload confirmation
  const handleUploadConfirm = async () => {
    if (!file || !version || !productId) {
      toast({
        title: "Thông tin không đầy đủ",
        description: "Vui lòng cung cấp phiên bản và chọn tệp để tải lên",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    try {
      // Get standard code from standards list if available
      let code = '';
      if (productData && productData.standards && productData.standards.length > 0) {
        code = productData.standards[0].code;
      } else {
        code = `STD-${productId}-${new Date().getFullYear()}`;
      }

      const formData = new FormData();
      formData.append('document', file);
      formData.append('code', code);
      formData.append('version', version);
      formData.append('notes', notes);
      if (productData?.standards?.[0]?.id) {
        formData.append('standardId', productData.standards[0].id.toString());
      }

      const response = await fetch('/api/standards/upload-for-comparison', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (response.ok) {
        toast({
          title: "Tải lên thành công",
          description: "Tài liệu tiêu chuẩn đã được tải lên thành công",
        });
        setFile(null);
        setVersion('');
        setNotes('');
        setUploadView('dropzone');
        // Refresh data
        window.location.reload();
      } else {
        throw new Error(result.message || 'Failed to upload document');
      }
    } catch (error: any) {
      toast({
        title: "Lỗi khi tải lên",
        description: error.message || "Đã xảy ra lỗi khi tải lên tài liệu",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  // Handle comparison
  const handleCompare = async () => {
    if (!selectedBaseVersion || !selectedCompareVersion) {
      toast({
        title: "Chọn phiên bản",
        description: "Vui lòng chọn hai phiên bản để so sánh",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/standards/compare?standard1Id=${selectedBaseVersion}&standard2Id=${selectedCompareVersion}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to compare standards');
      }
      
      const data = await response.json();
      setComparisonResult(data);
    } catch (error: any) {
      toast({
        title: "Lỗi khi so sánh",
        description: error.message || "Đã xảy ra lỗi khi so sánh tiêu chuẩn",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Render a diff part with appropriate styling
  const renderDiffText = (text1: string, text2: string) => {
    if (!text1 && !text2) return 'Không có dữ liệu';
    if (text1 === text2) return text1 || 'Không có dữ liệu';
    
    return (
      <div className="flex flex-col space-y-2">
        <div className="bg-red-50 p-2 rounded border-l-2 border-red-500">
          <div className="text-xs text-red-700 mb-1">Phiên bản cũ:</div>
          <div>{text1 || 'Không có dữ liệu'}</div>
        </div>
        <div className="bg-green-50 p-2 rounded border-l-2 border-green-500">
          <div className="text-xs text-green-700 mb-1">Phiên bản mới:</div>
          <div>{text2 || 'Không có dữ liệu'}</div>
        </div>
      </div>
    );
  };

  // Download comparison report
  const handleDownloadReport = async () => {
    if (!selectedBaseVersion || !selectedCompareVersion) return;
    
    try {
      const response = await fetch(`/api/standards/comparison-report?standard1Id=${selectedBaseVersion}&standard2Id=${selectedCompareVersion}&format=html`);
      
      if (!response.ok) {
        throw new Error('Failed to generate report');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `standard-comparison-report-${new Date().toISOString().slice(0, 10)}.html`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      toast({
        title: "Lỗi khi tạo báo cáo",
        description: error.message || "Đã xảy ra lỗi khi tạo báo cáo so sánh",
        variant: "destructive",
      });
    }
  };

  return (
    <MainLayout>
      <Helmet>
        <title>So sánh tiêu chuẩn | Hệ thống LIMS</title>
      </Helmet>
      
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <Button 
              variant="ghost" 
              onClick={() => setLocation('/standards')}
              className="mr-2"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Quay lại
            </Button>
            <h1 className="text-2xl font-bold">So sánh tiêu chuẩn {productData?.product?.name}</h1>
          </div>
        </div>
        
        {!productId && (
          <Alert className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Thông tin chưa đầy đủ</AlertTitle>
            <AlertDescription>
              Vui lòng chọn một sản phẩm để quản lý tiêu chuẩn. 
              <Button variant="link" onClick={() => setLocation('/standards')}>
                Quay lại danh sách tiêu chuẩn
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {!productId ? null : loadingProduct ? (
          <Card className="w-full">
            <CardContent className="flex justify-center items-center py-10">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2">Đang tải dữ liệu...</span>
            </CardContent>
          </Card>
        ) : !productData?.product ? (
          <Alert variant="destructive">
            <AlertTitle>Lỗi</AlertTitle>
            <AlertDescription>
              Không tìm thấy thông tin sản phẩm. Vui lòng thử lại sau.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-6">
            {/* Product & Versions Info Card */}
            <Card>
              <CardHeader>
                <CardTitle>Tiêu chuẩn: {productData.product.name}</CardTitle>
                <CardDescription>
                  <div>Mã: {productData.product.code}</div>
                  {productData.standards && productData.standards.length > 0 && (
                    <div>Phiên bản hiện tại: {productData.standards[0].version}</div>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {productData.standards && productData.standards.length > 0 ? (
                    <div>
                      <h3 className="text-lg font-medium mb-2">Phiên bản tài liệu</h3>
                      <div className="border rounded-md overflow-hidden">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-muted/50 border-b">
                              <th className="px-4 py-3 text-left">Phiên bản</th>
                              <th className="px-4 py-3 text-left">Ngày tạo</th>
                              <th className="px-4 py-3 text-left">Trạng thái</th>
                              <th className="px-4 py-3 text-right">Thao tác</th>
                            </tr>
                          </thead>
                          <tbody>
                            {productData.standards.map((standard: Standard) => (
                              <tr key={standard.id} className="border-b hover:bg-muted/30">
                                <td className="px-4 py-3 font-medium">{standard.version}</td>
                                <td className="px-4 py-3">{formatDate(standard.createdAt)}</td>
                                <td className="px-4 py-3">
                                  <Badge variant={standard.status === 'active' ? 'default' : 'outline'}>
                                    {standard.status === 'active' ? 'Đang sử dụng' : 
                                     standard.status === 'draft' ? 'Bản nháp' : 
                                     standard.status === 'archived' ? 'Đã lưu trữ' : standard.status}
                                  </Badge>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="flex items-center justify-end space-x-2">
                                    <Button 
                                      variant="ghost" 
                                      size="sm"
                                      onClick={() => setLocation(`/standards/${standard.id}`)}
                                    >
                                      <FileText className="h-4 w-4 mr-1" /> Xem
                                    </Button>
                                    {standard.documents && standard.documents.length > 0 && (
                                      <Button 
                                        variant="ghost" 
                                        size="sm"
                                        onClick={() => {
                                          const docPath = `/api/standards/documents/${standard.documents[0].id}/download`;
                                          window.open(docPath, '_blank');
                                        }}
                                      >
                                        <Download className="h-4 w-4 mr-1" /> Tải xuống
                                      </Button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="text-lg font-medium mb-2">Chưa có tiêu chuẩn</h3>
                      <p className="text-muted-foreground mb-4">
                        Sản phẩm này chưa có tiêu chuẩn nào. Bạn có thể tải lên tài liệu tiêu chuẩn mới.
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Tabs for Upload and Compare */}
            <Card>
              <CardHeader className="pb-0">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="grid w-full max-w-md grid-cols-2">
                    <TabsTrigger value="upload">
                      <FileUp className="h-4 w-4 mr-2" />
                      Tải lên phiên bản mới
                    </TabsTrigger>
                    <TabsTrigger value="compare" disabled={(!productData.standards || productData.standards.length < 2)}>
                      <GitCompare className="h-4 w-4 mr-2" />
                      So sánh phiên bản
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardHeader>
              <CardContent className="pt-6">
                <TabsContent value="upload" className="m-0">
                  {uploadView === 'dropzone' ? (
                    <div 
                      {...getRootProps()} 
                      className={`border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors ${isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/20 hover:bg-muted/50'}`}
                    >
                      <input {...getInputProps()} />
                      <div className="text-3xl mb-4">📄</div>
                      {isDragActive ? (
                        <p className="text-lg font-medium">Thả tệp để tải lên</p>
                      ) : (
                        <>
                          <p className="text-lg font-medium mb-2">Kéo và thả tệp vào đây hoặc nhấp để chọn tệp</p>
                          <p className="text-sm text-muted-foreground">Chấp nhận tệp: PDF, DOCX, DOC</p>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="flex items-start space-x-4">
                        <div className="bg-muted p-3 rounded-md">
                          <File className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium">{file?.name}</h4>
                          <p className="text-sm text-muted-foreground">{formatFileSize(file?.size || 0)}</p>
                        </div>
                      </div>
                      
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="version">Phiên bản</Label>
                          <Input 
                            id="version" 
                            placeholder="Ví dụ: 1.0, 2.1, v3.0" 
                            value={version}
                            onChange={(e) => setVersion(e.target.value)}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="notes">Ghi chú về phiên bản</Label>
                          <Textarea 
                            id="notes" 
                            placeholder="Mô tả những thay đổi trong phiên bản này"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={4}
                          />
                        </div>
                      </div>
                      
                      <div className="flex justify-end space-x-2">
                        <Button 
                          variant="outline" 
                          onClick={handleCancelUpload}
                          disabled={uploading}
                        >
                          Hủy
                        </Button>
                        <Button 
                          onClick={handleUploadConfirm}
                          disabled={uploading}
                        >
                          {uploading ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Đang tải lên...
                            </>
                          ) : 'Tải lên'}
                        </Button>
                      </div>
                    </div>
                  )}
                </TabsContent>
                
                <TabsContent value="compare" className="m-0">
                  {productData.standards && productData.standards.length >= 2 ? (
                    <div className="space-y-6">
                      <div className="flex flex-col md:flex-row md:items-end gap-4">
                        <div className="space-y-2 flex-1">
                          <Label htmlFor="base-version">Phiên bản cũ</Label>
                          <Select 
                            value={selectedBaseVersion} 
                            onValueChange={setSelectedBaseVersion}
                          >
                            <SelectTrigger id="base-version">
                              <SelectValue placeholder="Chọn phiên bản cũ" />
                            </SelectTrigger>
                            <SelectContent>
                              {productData.standards.map((standard: Standard) => (
                                <SelectItem key={`base-${standard.id}`} value={standard.id.toString()}>
                                  {standard.version} ({formatDate(standard.createdAt)})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="hidden md:flex items-center justify-center">
                          <ArrowRight className="h-6 w-6 text-muted-foreground" />
                        </div>
                        
                        <div className="space-y-2 flex-1">
                          <Label htmlFor="compare-version">Phiên bản mới</Label>
                          <Select 
                            value={selectedCompareVersion} 
                            onValueChange={setSelectedCompareVersion}
                          >
                            <SelectTrigger id="compare-version">
                              <SelectValue placeholder="Chọn phiên bản mới" />
                            </SelectTrigger>
                            <SelectContent>
                              {productData.standards.map((standard: Standard) => (
                                <SelectItem key={`compare-${standard.id}`} value={standard.id.toString()}>
                                  {standard.version} ({formatDate(standard.createdAt)})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div>
                          <Button 
                            onClick={handleCompare}
                            disabled={!selectedBaseVersion || !selectedCompareVersion || loading}
                          >
                            {loading ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Đang so sánh...
                              </>
                            ) : (
                              <>
                                <GitCompare className="h-4 w-4 mr-2" />
                                So sánh
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                      
                      {comparisonResult ? (
                        <div className="space-y-6">
                          <div className="bg-muted/30 rounded-md p-4">
                            <h3 className="text-lg font-medium mb-2">Tóm tắt thay đổi</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                              <div className="bg-background p-4 rounded-md border">
                                <div className="text-sm text-muted-foreground mb-1">Tổng thay đổi</div>
                                <div className="text-2xl font-bold">
                                  {comparisonResult.summary?.totalChanges || 0}
                                </div>
                              </div>
                              <div className="bg-background p-4 rounded-md border">
                                <div className="text-sm text-muted-foreground mb-1">Nội dung thêm mới</div>
                                <div className="text-2xl font-bold text-green-600">
                                  +{comparisonResult.summary?.addedContent || 0}
                                </div>
                              </div>
                              <div className="bg-background p-4 rounded-md border">
                                <div className="text-sm text-muted-foreground mb-1">Nội dung bị xóa</div>
                                <div className="text-2xl font-bold text-red-600">
                                  -{comparisonResult.summary?.removedContent || 0}
                                </div>
                              </div>
                              <div className="bg-background p-4 rounded-md border">
                                <div className="text-sm text-muted-foreground mb-1">Mục thay đổi</div>
                                <div className="text-2xl font-bold text-yellow-600">
                                  {(comparisonResult.summary?.sectionsAdded || 0) + (comparisonResult.summary?.sectionsRemoved || 0)}
                                </div>
                              </div>
                            </div>
                            
                            <div className="mt-4 flex justify-end">
                              <Button variant="outline" onClick={handleDownloadReport}>
                                <Download className="h-4 w-4 mr-2" />
                                Tải xuống báo cáo so sánh
                              </Button>
                            </div>
                          </div>
                          
                          {/* Comparison Display */}
                          <div className="space-y-4">
                            <h3 className="text-lg font-medium">Chi tiết thay đổi</h3>
                            <div className="border rounded-md">
                              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x">
                                <div className="p-4">
                                  <div className="font-medium mb-2 pb-2 border-b flex items-center">
                                    <FileText className="h-4 w-4 mr-2 text-muted-foreground" />
                                    Phiên bản: {comparisonResult.standard1?.version} ({formatDate(comparisonResult.standard1?.createdAt)})
                                  </div>
                                  <div className="prose prose-sm max-w-none">
                                    <div dangerouslySetInnerHTML={{ __html: comparisonResult.standard1Content?.replace(/\n/g, '<br/>') || 'Không có nội dung' }} />
                                  </div>
                                </div>
                                
                                <div className="p-4">
                                  <div className="font-medium mb-2 pb-2 border-b flex items-center">
                                    <FileText className="h-4 w-4 mr-2 text-muted-foreground" />
                                    Phiên bản: {comparisonResult.standard2?.version} ({formatDate(comparisonResult.standard2?.createdAt)})
                                  </div>
                                  <div className="prose prose-sm max-w-none">
                                    <div dangerouslySetInnerHTML={{ __html: comparisonResult.standard2Content?.replace(/\n/g, '<br/>') || 'Không có nội dung' }} />
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            <div className="space-y-6 mt-6">
                              <h3 className="text-lg font-medium">Thay đổi theo từng phần</h3>
                              <div className="space-y-4">
                                {comparisonResult.structureChanges?.map((change: any, index: number) => (
                                  <Card key={index}>
                                    <CardHeader className="pb-2">
                                      <CardTitle className="text-base">{change.section || `Phần ${index + 1}`}</CardTitle>
                                      {change.changeType && (
                                        <Badge 
                                          variant={change.changeType === 'added' ? 'default' : 
                                                 change.changeType === 'removed' ? 'destructive' : 
                                                 'outline'}
                                        >
                                          {change.changeType === 'added' ? 'Thêm mới' : 
                                           change.changeType === 'removed' ? 'Đã xóa' : 
                                           'Đã sửa'}
                                        </Badge>
                                      )}
                                    </CardHeader>
                                    <CardContent>
                                      {renderDiffText(
                                        change.oldContent || '',
                                        change.newContent || ''
                                      )}
                                    </CardContent>
                                  </Card>
                                ))}
                                
                                {(!comparisonResult.structureChanges || comparisonResult.structureChanges.length === 0) && (
                                  <div className="text-center py-8">
                                    <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                                    <h3 className="text-lg font-medium mb-2">Không có thay đổi</h3>
                                    <p className="text-muted-foreground">
                                      Hai phiên bản này không có khác biệt đáng kể.
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <GitCompare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                          <h3 className="text-lg font-medium mb-2">Chọn hai phiên bản để so sánh</h3>
                          <p className="text-muted-foreground max-w-md mx-auto">
                            Hãy chọn hai phiên bản khác nhau và nhấn nút "So sánh" để xem sự khác biệt giữa các phiên bản.
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="text-lg font-medium mb-2">Cần ít nhất hai phiên bản</h3>
                      <p className="text-muted-foreground max-w-md mx-auto">
                        Sản phẩm này cần có ít nhất hai phiên bản tiêu chuẩn để thực hiện so sánh.
                        Hãy tải lên thêm phiên bản mới để có thể sử dụng tính năng so sánh.
                      </p>
                    </div>
                  )}
                </TabsContent>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </MainLayout>
  );
}