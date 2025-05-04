import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { MainLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Printer, Download, FlaskConical, ClipboardList } from 'lucide-react';
import { Formulation, FormulationIngredient } from '@shared/schema';

const FormulationDetailPage = () => {
  const [, params] = useRoute<{ id: string }>('/formulations/:id');
  const formulationId = parseInt(params?.id || '0');
  
  const { data: formulation, isLoading } = useQuery<Formulation & { ingredients?: FormulationIngredient[] }>({
    queryKey: ['/api/formulations', formulationId],
    queryFn: async () => {
      if (!formulationId) throw new Error('Formulation ID is required');
      const response = await fetch(`/api/formulations/${formulationId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch formulation details');
      }
      return response.json();
    },
    enabled: !!formulationId,
  });

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800">Đang sử dụng</Badge>;
      case 'draft':
        return <Badge className="bg-blue-100 text-blue-800">Bản nháp</Badge>;
      case 'deprecated':
        return <Badge className="bg-yellow-100 text-yellow-800">Không sử dụng</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="p-8 text-center">
          <p>Đang tải thông tin công thức...</p>
        </div>
      </MainLayout>
    );
  }

  if (!formulation) {
    return (
      <MainLayout>
        <div className="p-8 text-center">
          <h2 className="text-xl font-semibold mb-4">Không tìm thấy công thức</h2>
          <p className="mb-4">Công thức với ID {formulationId} không tồn tại hoặc đã bị xóa.</p>
          <Button onClick={() => window.history.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Quay lại
          </Button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.history.back()}
              className="mr-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Quay lại
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Chi tiết công thức {formulation.code}</h1>
              <p className="text-gray-500 mt-1">
                Phiên bản {formulation.version} • 
                {formulation.effectiveDate ? ` Hiệu lực từ ${new Date(formulation.effectiveDate).toLocaleDateString('vi-VN')}` : ' Chưa áp dụng'}
                {formulation.expiryDate && ` đến ${new Date(formulation.expiryDate).toLocaleDateString('vi-VN')}`}
              </p>
            </div>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline">
              <Printer className="h-4 w-4 mr-2" />
              In công thức
            </Button>
            <Button>
              <Download className="h-4 w-4 mr-2" />
              Xuất PDF
            </Button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <FlaskConical className="h-5 w-5 mr-2 text-blue-600" />
                  Thông tin công thức
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <div className="text-sm text-gray-500 mb-1">Mã công thức</div>
                    <div className="font-medium">{formulation.code}</div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-gray-500 mb-1">Tên công thức</div>
                    <div className="font-medium">{formulation.name}</div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-gray-500 mb-1">Phiên bản</div>
                    <div className="font-medium">{formulation.version}</div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-gray-500 mb-1">Trạng thái</div>
                    <div className="font-medium">{getStatusBadge(formulation.status)}</div>
                  </div>
                </div>
                
                {formulation.description && (
                  <div className="mb-6">
                    <div className="text-sm text-gray-500 mb-1">Mô tả</div>
                    <div className="text-sm">{formulation.description}</div>
                  </div>
                )}
                
                <div>
                  <h3 className="text-md font-medium mb-3 flex items-center">
                    <ClipboardList className="h-4 w-4 mr-2 text-blue-600" />
                    Danh sách thành phần
                  </h3>
                  
                  {formulation.ingredients && formulation.ingredients.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Tên thành phần</TableHead>
                          <TableHead>Loại</TableHead>
                          <TableHead className="text-right">Số lượng</TableHead>
                          <TableHead>Chức năng</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {formulation.ingredients.map(ingredient => (
                          <TableRow key={ingredient.id}>
                            <TableCell>{`Item ID: ${ingredient.itemId}`}</TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {ingredient.type === 'active' ? 'Hoạt chất' : 
                                ingredient.type === 'excipient' ? 'Tá dược' : ingredient.type}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">{ingredient.quantity} {ingredient.unit}</TableCell>
                            <TableCell>{ingredient.function || '-'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-4 text-gray-500 border rounded">
                      Chưa có thông tin về thành phần
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Lịch sử thay đổi</CardTitle>
              <CardDescription>
                Lịch sử cập nhật của công thức
              </CardDescription>
            </CardHeader>
            
            <CardContent>
              <div className="space-y-4">
                <div className="border rounded-lg p-3">
                  <div className="flex justify-between">
                    <div className="font-medium">Tạo mới công thức</div>
                    <div className="text-xs text-gray-500">28/03/2025</div>
                  </div>
                  <div className="text-sm mt-1">
                    Công thức được tạo mới với phiên bản {formulation.version}
                  </div>
                  <div className="text-xs text-gray-600 mt-2">Bởi: Admin</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
};

export default FormulationDetailPage;