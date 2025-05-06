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
  FileText, Plus, Search, ArrowUpDown, FileUp,
  Calendar, CheckCircle2, AlertCircle, Filter, Activity, 
  FileQuestion, FileCheck, Copy
} from 'lucide-react';
import { useLocation } from 'wouter';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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
  product?: Product;
  effectiveDate?: string;
  expiryDate?: string;
  documentCount?: number;
}

export default function StandardsPage() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Fetch standards
  const { data: standards, isLoading, error } = useQuery({
    queryKey: ['standards'],
    queryFn: async () => {
      const response = await fetch('/api/standards');
      if (!response.ok) {
        throw new Error('Failed to fetch standards');
      }
      return await response.json();
    },
  });

  // Fetch products for standards that don't have product info
  const { data: products } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await fetch('/api/products');
      if (!response.ok) {
        throw new Error('Failed to fetch products');
      }
      return await response.json();
    },
  });

  // Format date
  const formatDate = (dateString: string): string => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  // Filter and map standards with product info
  const filteredStandards = standards
    ? standards
        .filter((standard: Standard) => {
          // Apply search filter
          const matchesSearch =
            searchQuery === '' ||
            standard.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            standard.code.toLowerCase().includes(searchQuery.toLowerCase());
          
          // Apply status filter
          const matchesStatus =
            statusFilter === 'all' ||
            standard.status === statusFilter;
          
          return matchesSearch && matchesStatus;
        })
        .map((standard: Standard) => {
          // Add product info to standard if available
          if (products && !standard.product) {
            const product = products.find((p: Product) => p.id === standard.productId);
            if (product) {
              return { ...standard, product };
            }
          }
          return standard;
        })
    : [];

  // Get status badge variant
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return { variant: 'default', label: 'Đang sử dụng', icon: <CheckCircle2 className="h-3 w-3 mr-1" /> };
      case 'draft':
        return { variant: 'outline', label: 'Bản nháp', icon: <FileQuestion className="h-3 w-3 mr-1" /> };
      case 'archived':
        return { variant: 'secondary', label: 'Đã lưu trữ', icon: <FileCheck className="h-3 w-3 mr-1" /> };
      case 'obsolete':
        return { variant: 'destructive', label: 'Hết hiệu lực', icon: <AlertCircle className="h-3 w-3 mr-1" /> };
      default:
        return { variant: 'outline', label: status, icon: null };
    }
  };

  // Handle view standard details
  const handleViewStandard = (id: number) => {
    setLocation(`/standards/${id}`);
  };

  // Handle standard comparison
  const handleStandardComparison = (productId: number) => {
    setLocation(`/standards/comparison?productId=${productId}`);
  };

  // Handle create new standard
  const handleCreateStandard = () => {
    setLocation('/standards/new');
  };

  return (
    <MainLayout>
      <Helmet>
        <title>Quản lý tiêu chuẩn | Hệ thống LIMS</title>
      </Helmet>
      
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Quản lý tiêu chuẩn</h1>
          <Button onClick={handleCreateStandard}>
            <Plus className="h-4 w-4 mr-2" />
            Thêm tiêu chuẩn mới
          </Button>
        </div>
        
        <Card className="mb-8">
          <CardHeader className="pb-3">
            <CardTitle>Tìm kiếm và lọc</CardTitle>
            <CardDescription>Tìm kiếm tiêu chuẩn theo tên, mã hoặc trạng thái</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm kiếm theo tên hoặc mã tiêu chuẩn"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
              
              <Select
                value={statusFilter}
                onValueChange={setStatusFilter}
              >
                <SelectTrigger>
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Lọc theo trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả trạng thái</SelectItem>
                  <SelectItem value="active">Đang sử dụng</SelectItem>
                  <SelectItem value="draft">Bản nháp</SelectItem>
                  <SelectItem value="archived">Đã lưu trữ</SelectItem>
                  <SelectItem value="obsolete">Hết hiệu lực</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
        
        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-3">Đang tải...</span>
          </div>
        ) : error ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <span>Lỗi: {(error as Error).message}</span>
          </Alert>
        ) : filteredStandards.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Không tìm thấy tiêu chuẩn</h3>
              <p className="text-muted-foreground text-center max-w-md mb-6">
                {searchQuery || statusFilter !== 'all'
                  ? 'Không tìm thấy tiêu chuẩn nào phù hợp với bộ lọc. Hãy thử điều chỉnh bộ lọc hoặc tạo tiêu chuẩn mới.'
                  : 'Bạn chưa có tiêu chuẩn nào. Bắt đầu bằng cách tạo tiêu chuẩn đầu tiên của bạn.'}
              </p>
              <Button onClick={handleCreateStandard}>
                <Plus className="h-4 w-4 mr-2" />
                Thêm tiêu chuẩn mới
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div>
            <div className="rounded-md border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 border-b">
                    <th className="px-4 py-3 text-left font-medium">Tên tiêu chuẩn</th>
                    <th className="px-4 py-3 text-left font-medium">Sản phẩm</th>
                    <th className="px-4 py-3 text-left font-medium">Phiên bản</th>
                    <th className="px-4 py-3 text-left font-medium">Ngày hiệu lực</th>
                    <th className="px-4 py-3 text-left font-medium">Trạng thái</th>
                    <th className="px-4 py-3 text-right font-medium">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStandards.map((standard: Standard) => {
                    const statusInfo = getStatusBadge(standard.status);
                    
                    return (
                      <tr key={standard.id} className="border-b hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <div className="font-medium">{standard.name}</div>
                          <div className="text-xs text-muted-foreground">{standard.code}</div>
                        </td>
                        <td className="px-4 py-3">
                          {standard.product ? (
                            <div>
                              <div>{standard.product.name}</div>
                              <div className="text-xs text-muted-foreground">{standard.product.code}</div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center">
                            <FileText className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                            {standard.version}
                          </div>
                          {standard.documentCount ? (
                            <div className="text-xs text-muted-foreground">{standard.documentCount} tài liệu</div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center">
                            <Calendar className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                            {formatDate(standard.effectiveDate || standard.createdAt)}
                          </div>
                          {standard.expiryDate && (
                            <div className="text-xs text-muted-foreground">
                              Hết hạn: {formatDate(standard.expiryDate)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge 
                            variant={statusInfo.variant as any} 
                            className="flex items-center w-fit"
                          >
                            {statusInfo.icon}
                            {statusInfo.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end space-x-2">
                            <Button
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleViewStandard(standard.id)}
                            >
                              <FileText className="h-4 w-4 mr-1" /> Xem
                            </Button>
                            {standard.product && (
                              <Button
                                variant="outline" 
                                size="sm"
                                onClick={() => handleStandardComparison(standard.product?.id || 0)}
                              >
                                <ArrowUpDown className="h-4 w-4 mr-1" /> So sánh
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            
            <div className="mt-4 text-sm text-muted-foreground">
              Hiển thị {filteredStandards.length} tiêu chuẩn
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}