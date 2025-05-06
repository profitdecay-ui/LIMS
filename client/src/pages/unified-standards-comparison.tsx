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
  Loader2, ArrowLeft, FileText, ArrowUpDown, 
  Check, Upload, Download, GitCompare,
  FileUp, CheckCircle2, AlertCircle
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

export default function UnifiedStandardsComparisonPage() {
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
        <title>Quản lý tiêu chuẩn | Hệ thống LIMS</title>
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
            <h1 className="text-2xl font-bold">Quản lý tiêu chuẩn {productData?.product?.name}</h1>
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
                      className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary hover:bg-primary/5'}`}
                    >
                      <input {...getInputProps()} />
                      <FileUp className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="text-lg font-medium mb-2">
                        {isDragActive ? 'Thả tệp vào đây...' : 'Kéo và thả tệp vào đây hoặc nhấp để chọn tệp'}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-2">
                        Tải lên tài liệu tiêu chuẩn mới để so sánh với phiên bản trước
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Chấp nhận các loại tệp: PDF, DOC, DOCX
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="flex items-start space-x-4 p-4 border rounded-lg bg-muted/30">
                        <div className="p-2 bg-primary/10 rounded-md">
                          <FileText className="h-8 w-8 text-primary" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium">{file?.name}</h4>
                          <p className="text-sm text-muted-foreground">{formatFileSize(file?.size || 0)}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleCancelUpload}
                        >
                          Hủy
                        </Button>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="version">Phiên bản</Label>
                          <Input
                            id="version"
                            placeholder="Ví dụ: 1.0, 2.0, 2.1"
                            value={version}
                            onChange={(e) => setVersion(e.target.value)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="notes">Ghi chú cập nhật</Label>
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
                          disabled={uploading || !version}
                        >
                          {uploading ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Đang tải lên...
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4 mr-2" />
                              Xác nhận tải lên
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="compare" className="m-0">
                  {productData.standards && productData.standards.length >= 2 ? (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="baseVersion">Phiên bản cũ</Label>
                          <Select 
                            value={selectedBaseVersion} 
                            onValueChange={setSelectedBaseVersion}
                          >
                            <SelectTrigger id="baseVersion">
                              <SelectValue placeholder="Chọn phiên bản cũ" />
                            </SelectTrigger>
                            <SelectContent>
                              {productData.standards.map((standard: Standard) => (
                                <SelectItem 
                                  key={`base-${standard.id}`} 
                                  value={standard.id.toString()}
                                  disabled={standard.id.toString() === selectedCompareVersion}
                                >
                                  {standard.version} ({formatDate(standard.createdAt)})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="compareVersion">Phiên bản mới</Label>
                          <Select 
                            value={selectedCompareVersion} 
                            onValueChange={setSelectedCompareVersion}
                          >
                            <SelectTrigger id="compareVersion">
                              <SelectValue placeholder="Chọn phiên bản mới" />
                            </SelectTrigger>
                            <SelectContent>
                              {productData.standards.map((standard: Standard) => (
                                <SelectItem 
                                  key={`compare-${standard.id}`} 
                                  value={standard.id.toString()}
                                  disabled={standard.id.toString() === selectedBaseVersion}
                                >
                                  {standard.version} ({formatDate(standard.createdAt)})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      
                      <div className="flex justify-center">
                        <Button
                          onClick={handleCompare}
                          disabled={loading || !selectedBaseVersion || !selectedCompareVersion}
                          className="min-w-[200px]"
                        >
                          {loading ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Đang so sánh...
                            </>
                          ) : (
                            <>
                              <GitCompare className="h-4 w-4 mr-2" />
                              So sánh phiên bản
                            </>
                          )}
                        </Button>
                      </div>

                      {comparisonResult && (
                        <div className="space-y-6 mt-6">
                          <Card>
                            <CardHeader>
                              <CardTitle className="text-lg">Kết quả so sánh</CardTitle>
                              <CardDescription>
                                So sánh giữa phiên bản {comparisonResult.standard1.version} và {comparisonResult.standard2.version}
                              </CardDescription>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-6">
                                {/* Thông tin cơ bản */}
                                <div className="space-y-4">
                                  <h3 className="text-md font-medium">Thông tin cơ bản</h3>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="p-4 border rounded-lg">
                                      <div className="mb-2 font-medium">Phiên bản {comparisonResult.standard1.version}</div>
                                      <div className="text-sm space-y-1">
                                        <div><span className="text-muted-foreground">Ngày tạo:</span> {formatDate(comparisonResult.standard1.createdAt)}</div>
                                        <div><span className="text-muted-foreground">Trạng thái:</span> {comparisonResult.standard1.status}</div>
                                        <div><span className="text-muted-foreground">Mã:</span> {comparisonResult.standard1.code}</div>
                                      </div>
                                    </div>
                                    <div className="p-4 border rounded-lg">
                                      <div className="mb-2 font-medium">Phiên bản {comparisonResult.standard2.version}</div>
                                      <div className="text-sm space-y-1">
                                        <div><span className="text-muted-foreground">Ngày tạo:</span> {formatDate(comparisonResult.standard2.createdAt)}</div>
                                        <div><span className="text-muted-foreground">Trạng thái:</span> {comparisonResult.standard2.status}</div>
                                        <div><span className="text-muted-foreground">Mã:</span> {comparisonResult.standard2.code}</div>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <Separator />

                                {/* Những thay đổi */}
                                <div className="space-y-4">
                                  <h3 className="text-md font-medium">Thay đổi</h3>
                                  <div className="space-y-4">
                                    {/* Mô tả */}
                                    <div className="space-y-2">
                                      <div className="flex items-center">
                                        <h4 className="font-medium">Mô tả</h4>
                                        {comparisonResult.changes.descriptionChanged ? (
                                          <Badge variant="outline" className="ml-2 text-amber-500 bg-amber-50 border-amber-200">Đã thay đổi</Badge>
                                        ) : (
                                          <Badge variant="outline" className="ml-2 text-green-500 bg-green-50 border-green-200">Không thay đổi</Badge>
                                        )}
                                      </div>
                                      <div className="p-4 border rounded-lg">
                                        {comparisonResult.changes.descriptionChanged 
                                          ? renderDiffText(comparisonResult.standard1.description, comparisonResult.standard2.description)
                                          : (comparisonResult.standard1.description || 'Không có mô tả')}
                                      </div>
                                    </div>

                                    {/* Chi tiết */}
                                    <div className="space-y-2">
                                      <div className="flex items-center">
                                        <h4 className="font-medium">Chi tiết</h4>
                                        {comparisonResult.changes.detailsChanged ? (
                                          <Badge variant="outline" className="ml-2 text-amber-500 bg-amber-50 border-amber-200">Đã thay đổi</Badge>
                                        ) : (
                                          <Badge variant="outline" className="ml-2 text-green-500 bg-green-50 border-green-200">Không thay đổi</Badge>
                                        )}
                                      </div>
                                      <div className="p-4 border rounded-lg">
                                        {comparisonResult.changes.detailsChanged 
                                          ? renderDiffText(comparisonResult.standard1.details, comparisonResult.standard2.details)
                                          : (comparisonResult.standard1.details || 'Không có chi tiết')}
                                      </div>
                                    </div>

                                    {/* Yêu cầu */}
                                    <div className="space-y-2">
                                      <div className="flex items-center">
                                        <h4 className="font-medium">Yêu cầu</h4>
                                        {comparisonResult.changes.requirementsChanged ? (
                                          <Badge variant="outline" className="ml-2 text-amber-500 bg-amber-50 border-amber-200">Đã thay đổi</Badge>
                                        ) : (
                                          <Badge variant="outline" className="ml-2 text-green-500 bg-green-50 border-green-200">Không thay đổi</Badge>
                                        )}
                                      </div>
                                      <div className="p-4 border rounded-lg">
                                        {comparisonResult.changes.requirementsChanged 
                                          ? renderDiffText(comparisonResult.standard1.requirements, comparisonResult.standard2.requirements)
                                          : (comparisonResult.standard1.requirements || 'Không có yêu cầu')}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </CardContent>
                            <CardFooter>
                              <div className="flex justify-between w-full items-center">
                                <div className="flex items-center text-sm text-muted-foreground">
                                  <AlertCircle className="h-4 w-4 mr-1" />
                                  {comparisonResult.changes.requirementsChanged || 
                                   comparisonResult.changes.detailsChanged || 
                                   comparisonResult.changes.descriptionChanged ? 
                                    'Đã phát hiện thay đổi giữa hai phiên bản' : 
                                    'Không có thay đổi đáng kể giữa hai phiên bản'}
                                </div>
                                <Button variant="outline" onClick={handleDownloadReport}>
                                  <Download className="h-4 w-4 mr-2" />
                                  Tải báo cáo so sánh
                                </Button>
                              </div>
                            </CardFooter>
                          </Card>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-10">
                      <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="text-lg font-medium mb-2">Không đủ phiên bản để so sánh</h3>
                      <p className="text-muted-foreground mb-6">
                        Cần ít nhất 2 phiên bản tiêu chuẩn để thực hiện so sánh.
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
