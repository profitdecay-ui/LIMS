import React, { useState } from 'react';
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
  Loader2, ArrowLeft, FileText, ArrowUpDown, Edit, 
  Download, Calendar, CheckCircle2, AlertCircle, 
  File, History, Clock, BookOpen, Beaker, FileCheck
} from 'lucide-react';
import { useLocation, useParams } from 'wouter';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

interface DocumentInfo {
  id: number;
  code: string;
  name: string;
  version: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  uploadedAt: string;
}

interface Product {
  id: number;
  name: string;
  code: string;
  description?: string;
}

interface Standard {
  id: number;
  code: string;
  name: string;
  version: string;
  status: string;
  createdAt: string;
  productId: number;
  product?: Product;
  effectiveDate?: string;
  expiryDate?: string;
  details?: string;
  requirements?: string;
  description?: string;
  documents: DocumentInfo[];
}

export default function StandardDetailPage() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const params = useParams();
  const standardId = params.id;
  const [activeTab, setActiveTab] = useState('overview');

  // Fetch standard details
  const { data: standard, isLoading, error } = useQuery({
    queryKey: ['standard', standardId],
    queryFn: async () => {
      const response = await fetch(`/api/standards/${standardId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch standard details');
      }
      return await response.json();
    },
    enabled: !!standardId,
  });

  // Format date
  const formatDate = (dateString: string): string => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Get status badge variant
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return { variant: 'default', label: 'Đang sử dụng', icon: <CheckCircle2 className="h-3 w-3 mr-1" /> };
      case 'draft':
        return { variant: 'outline', label: 'Bản nháp', icon: <File className="h-3 w-3 mr-1" /> };
      case 'archived':
        return { variant: 'secondary', label: 'Đã lưu trữ', icon: <History className="h-3 w-3 mr-1" /> };
      case 'obsolete':
        return { variant: 'destructive', label: 'Hết hiệu lực', icon: <AlertCircle className="h-3 w-3 mr-1" /> };
      default:
        return { variant: 'outline', label: status, icon: null };
    }
  };

  // Handle compare
  const handleCompare = () => {
    if (standard?.productId) {
      setLocation(`/standards/comparison?productId=${standard.productId}`);
    } else {
      toast({
        title: "Không thể so sánh",
        description: "Không tìm thấy thông tin sản phẩm để thực hiện so sánh",
        variant: "destructive",
      });
    }
  };

  // Handle edit
  const handleEdit = () => {
    setLocation(`/standards/edit/${standardId}`);
  };

  return (
    <MainLayout>
      <Helmet>
        <title>{standard?.name || "Chi tiết tiêu chuẩn"} | Hệ thống LIMS</title>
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
            <h1 className="text-2xl font-bold truncate">
              {isLoading ? 'Đang tải...' : standard?.name || 'Chi tiết tiêu chuẩn'}
            </h1>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button 
              variant="outline"
              onClick={handleCompare}
              disabled={isLoading || !standard}
            >
              <ArrowUpDown className="h-4 w-4 mr-2" />
              So sánh phiên bản
            </Button>
            <Button 
              onClick={handleEdit}
              disabled={isLoading || !standard}
            >
              <Edit className="h-4 w-4 mr-2" />
              Chỉnh sửa
            </Button>
          </div>
        </div>

        {isLoading ? (
          <Card className="w-full">
            <CardContent className="flex justify-center items-center py-10">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2">Đang tải dữ liệu...</span>
            </CardContent>
          </Card>
        ) : error ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Lỗi</AlertTitle>
            <AlertDescription>
              Không thể tải thông tin tiêu chuẩn. {(error as Error).message}
            </AlertDescription>
          </Alert>
        ) : !standard ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Không tìm thấy</AlertTitle>
            <AlertDescription>
              Không tìm thấy thông tin tiêu chuẩn với ID: {standardId}.
              <Button variant="link" onClick={() => setLocation('/standards')}>
                Quay lại danh sách tiêu chuẩn
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-6">
            {/* Standard Info Card */}
            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="flex items-center">
                      <div className="mr-2">{standard.name}</div>
                      {standard.status && (
                        <Badge 
                          variant={getStatusBadge(standard.status).variant as any} 
                          className="ml-2 flex items-center"
                        >
                          {getStatusBadge(standard.status).icon}
                          {getStatusBadge(standard.status).label}
                        </Badge>
                      )}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      <div>Mã: {standard.code}</div>
                      <div>Phiên bản: {standard.version}</div>
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Thông tin chung</h3>
                    <div className="space-y-2">
                      <div className="flex">
                        <div className="w-32 flex-shrink-0 flex items-center text-muted-foreground">
                          <Beaker className="h-4 w-4 mr-2" />
                          Sản phẩm:
                        </div>
                        <div>
                          {standard.product ? (
                            <div>
                              <div className="font-medium">{standard.product.name}</div>
                              <div className="text-sm text-muted-foreground">{standard.product.code}</div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground italic">Chưa có thông tin</span>
                          )}
                        </div>
                      </div>
                      <div className="flex">
                        <div className="w-32 flex-shrink-0 flex items-center text-muted-foreground">
                          <Calendar className="h-4 w-4 mr-2" />
                          Ngày tạo:
                        </div>
                        <div>
                          {formatDate(standard.createdAt)}
                        </div>
                      </div>
                      {standard.effectiveDate && (
                        <div className="flex">
                          <div className="w-32 flex-shrink-0 flex items-center text-muted-foreground">
                            <Clock className="h-4 w-4 mr-2" />
                            Ngày hiệu lực:
                          </div>
                          <div>
                            {formatDate(standard.effectiveDate)}
                          </div>
                        </div>
                      )}
                      {standard.expiryDate && (
                        <div className="flex">
                          <div className="w-32 flex-shrink-0 flex items-center text-muted-foreground">
                            <Clock className="h-4 w-4 mr-2" />
                            Ngày hết hạn:
                          </div>
                          <div>
                            {formatDate(standard.expiryDate)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Tài liệu</h3>
                    {standard.documents && standard.documents.length > 0 ? (
                      <div className="space-y-2">
                        {standard.documents.map((doc) => (
                          <div key={doc.id} className="flex items-center justify-between p-2 border rounded-md">
                            <div className="flex items-center">
                              <div className="bg-muted p-2 rounded mr-3">
                                <FileText className="h-5 w-5 text-muted-foreground" />
                              </div>
                              <div>
                                <div className="font-medium">{doc.fileName}</div>
                                <div className="text-xs text-muted-foreground">
                                  {formatFileSize(doc.fileSize)} - {formatDate(doc.uploadedAt)}
                                </div>
                              </div>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => {
                                const docPath = `/api/standards/documents/${doc.id}/download`;
                                window.open(docPath, '_blank');
                              }}
                            >
                              <Download className="h-4 w-4 mr-1" /> Tải xuống
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center p-6 border rounded-md border-dashed text-muted-foreground">
                        <FileText className="h-5 w-5 mr-2" />
                        <span>Chưa có tài liệu đính kèm</span>
                      </div>
                    )}
                  </div>
                </div>

                {standard.description && (
                  <div className="mt-6">
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Mô tả</h3>
                    <div className="p-4 bg-muted/30 rounded-md">
                      {standard.description}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Tabs for Standard Content */}
            <Card>
              <CardHeader className="pb-0">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList>
                    <TabsTrigger value="overview">
                      <BookOpen className="h-4 w-4 mr-2" />
                      Tổng quan
                    </TabsTrigger>
                    <TabsTrigger value="requirements">
                      <FileCheck className="h-4 w-4 mr-2" />
                      Yêu cầu kỹ thuật
                    </TabsTrigger>
                    <TabsTrigger value="details">
                      <Beaker className="h-4 w-4 mr-2" />
                      Chi tiết phân tích
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardHeader>
              <CardContent className="pt-6">
                <TabsContent value="overview" className="m-0">
                  <div className="prose prose-sm max-w-none">
                    {standard.description ? (
                      <div dangerouslySetInnerHTML={{ __html: standard.description.replace(/\n/g, '<br/>') }} />
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <FileText className="h-12 w-12 mx-auto mb-4 opacity-20" />
                        <p>Chưa có nội dung tổng quan</p>
                      </div>
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="requirements" className="m-0">
                  <div className="prose prose-sm max-w-none">
                    {standard.requirements ? (
                      <div dangerouslySetInnerHTML={{ __html: standard.requirements.replace(/\n/g, '<br/>') }} />
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <FileCheck className="h-12 w-12 mx-auto mb-4 opacity-20" />
                        <p>Chưa có nội dung yêu cầu kỹ thuật</p>
                      </div>
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="details" className="m-0">
                  <div className="prose prose-sm max-w-none">
                    {standard.details ? (
                      <div dangerouslySetInnerHTML={{ __html: standard.details.replace(/\n/g, '<br/>') }} />
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <Beaker className="h-12 w-12 mx-auto mb-4 opacity-20" />
                        <p>Chưa có nội dung chi tiết phân tích</p>
                      </div>
                    )}
                  </div>
                </TabsContent>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </MainLayout>
  );
}