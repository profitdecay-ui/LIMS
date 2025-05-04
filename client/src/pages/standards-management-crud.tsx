import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useRoute } from 'wouter';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  Plus,
  Edit,
  Eye,
  Trash2,
  Copy,
  RefreshCcw,
  Filter,
  FileText,
  ArrowLeft,
  Upload,
  File,
  Beaker,
  GitCompare,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { MainLayout } from '@/components/layout';
import { formatDate } from '@/lib/utils';
import StandardDetailDialog from '@/components/standards/StandardDetailDialog';
import NewStandardForm from '@/components/standards/NewStandardForm';
import StandardsComparisonView from '@/components/standards/StandardsComparisonView';

// Định nghĩa interface cho Standard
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

export function StandardsManagementCRUD() {
  const [location, setLocation] = useLocation();
  const [standards, setStandards] = useState<Standard[]>([]);
  const [filteredStandards, setFilteredStandards] = useState<Standard[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [productFilter, setProductFilter] = useState('all');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedStandardId, setSelectedStandardId] = useState<number | undefined>(undefined);
  const [standardToDelete, setStandardToDelete] = useState<Standard | null>(null);
  const { toast } = useToast();

  // Fetch products for the filter
  const { data: products } = useQuery<any[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await fetch('/api/products');
      if (!response.ok) throw new Error('Failed to fetch products');
      return response.json();
    },
  });

  // Fetch standards
  const { data, isLoading, error, refetch } = useQuery<Standard[]>({
    queryKey: ['standards'],
    queryFn: async () => {
      const response = await fetch('/api/standards');
      if (!response.ok) throw new Error('Failed to fetch standards');
      return response.json();
    },
  });

  // Update standards when data changes
  useEffect(() => {
    if (data) {
      setStandards(data);
      setFilteredStandards(data);
      setLoading(false);
    }
  }, [data]);

  // Filter standards based on search term, status, and product
  useEffect(() => {
    if (standards) {
      const filtered = standards.filter((standard) => {
        const matchesSearch =
          !searchTerm ||
          standard.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          standard.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (standard.description &&
            standard.description.toLowerCase().includes(searchTerm.toLowerCase()));

        const matchesStatus = statusFilter === 'all' || standard.status === statusFilter;
        
        const matchesProduct = 
          productFilter === 'all' || 
          (standard.productId && standard.productId.toString() === productFilter);

        return matchesSearch && matchesStatus && matchesProduct;
      });
      setFilteredStandards(filtered);
    }
  }, [searchTerm, statusFilter, productFilter, standards]);

  // Handle standard deletion
  const handleDeleteStandard = async () => {
    if (!standardToDelete) return;

    try {
      const response = await fetch(`/api/standards/${standardToDelete.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete standard');
      }

      // Remove from state
      setStandards((prevStandards) =>
        prevStandards.filter((s) => s.id !== standardToDelete.id)
      );

      toast({
        title: 'Thành công',
        description: `Đã xóa tiêu chuẩn ${standardToDelete.code}`,
      });
    } catch (error) {
      console.error('Error deleting standard:', error);
      toast({
        title: 'Lỗi',
        description: 'Không thể xóa tiêu chuẩn. Vui lòng thử lại sau.',
        variant: 'destructive',
      });
    } finally {
      setStandardToDelete(null);
      setDeleteDialogOpen(false);
    }
  };

  // Open delete confirmation dialog
  const confirmDelete = (standard: Standard) => {
    setStandardToDelete(standard);
    setDeleteDialogOpen(true);
  };

  // Function to get status badge
  const getStatusBadge = (status: string) => {
    let variant: 'default' | 'outline' | 'secondary' | 'destructive' = 'outline';
    
    switch (status.toLowerCase()) {
      case 'active':
        variant = 'default';
        break;
      case 'draft':
        variant = 'secondary';
        break;
      case 'review':
        variant = 'secondary';
        break;
      case 'obsolete':
        variant = 'destructive';
        break;
      default:
        variant = 'outline';
    }
    
    return (
      <Badge variant={variant} className="capitalize">
        {status}
      </Badge>
    );
  };

  return (
    <MainLayout>
      <Helmet>
        <title>Quản Lý Tiêu Chuẩn | Phương Pháp Thử</title>
      </Helmet>

      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Quản Lý Tiêu Chuẩn</h1>
          <div className="flex gap-2">
            <Button onClick={() => setLocation('/standards/wizard-new')}>
              <Plus className="mr-2 h-4 w-4" /> Tạo Tiêu Chuẩn
            </Button>
            <Button onClick={() => setLocation('/standards/product-comparison')} variant="secondary">
              <GitCompare className="mr-2 h-4 w-4" /> So Sánh Tiêu Chuẩn
            </Button>
            <Button onClick={() => setLocation('/standards/upload-document')} variant="secondary">
              <Upload className="mr-2 h-4 w-4" /> Tải lên DOCS/PDF
            </Button>
            <Button onClick={() => setLocation('/standards/simple-editor')} variant="outline">
              <FileText className="mr-2 h-4 w-4" /> Trình soạn thảo Word
            </Button>
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCcw className="mr-2 h-4 w-4" /> Làm Mới
            </Button>
          </div>
        </div>

        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle>Danh Sách Tiêu Chuẩn</CardTitle>
            <CardDescription>
              Quản lý tiêu chuẩn phương pháp thử và phiên bản
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div className="relative w-72">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <Input
                  placeholder="Tìm kiếm theo tên, mã..."
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              <div className="flex items-center gap-2 flex-wrap">
                {products ? (
                  <Select value={productFilter} onValueChange={setProductFilter}>
                    <SelectTrigger className="w-[180px]">
                      <div className="flex items-center">
                        <Beaker className="mr-2 h-4 w-4" />
                        <span>
                          {productFilter === 'all'
                            ? 'Tất Cả Sản Phẩm'
                            : `Sản Phẩm: ${products.find(p => p.id.toString() === productFilter)?.name || productFilter}`}
                        </span>
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất Cả Sản Phẩm</SelectItem>
                      {products.map(product => (
                        <SelectItem key={product.id} value={product.id.toString()}>
                          {product.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    <Beaker className="mr-2 h-4 w-4" />
                    Đang tải sản phẩm...
                  </Button>
                )}
                
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px]">
                    <div className="flex items-center">
                      <Filter className="mr-2 h-4 w-4" />
                      <span>
                        {statusFilter === 'all'
                          ? 'Tất Cả Trạng Thái'
                          : `Trạng Thái: ${statusFilter}`}
                      </span>
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất Cả Trạng Thái</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="review">Under Review</SelectItem>
                    <SelectItem value="obsolete">Obsolete</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {productFilter !== 'all' ? (
              <div className="mb-4 p-4 bg-muted/50 rounded-lg">
                <h3 className="text-lg font-semibold mb-1">
                  {products?.find(p => p.id.toString() === productFilter)?.name}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {products?.find(p => p.id.toString() === productFilter)?.code} | 
                  Tiêu chuẩn liên quan: {filteredStandards.length}
                </p>
              </div>
            ) : null}

            <div className="border rounded-md overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[120px]">Mã Tiêu Chuẩn</TableHead>
                    <TableHead>Tên Tiêu Chuẩn</TableHead>
                    <TableHead className="w-[100px]">Phiên Bản</TableHead>
                    {productFilter === 'all' && <TableHead className="w-[140px]">Sản Phẩm</TableHead>}
                    <TableHead className="w-[120px]">Ngày Tạo</TableHead>
                    <TableHead className="w-[100px]">Trạng Thái</TableHead>
                    <TableHead className="w-[200px] text-right">Thao Tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={productFilter === 'all' ? 7 : 6} className="text-center py-4">
                        Đang tải dữ liệu...
                      </TableCell>
                    </TableRow>
                  ) : filteredStandards.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={productFilter === 'all' ? 7 : 6} className="text-center py-4">
                        Không tìm thấy tiêu chuẩn nào
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredStandards.map((standard) => (
                      <TableRow key={standard.id}>
                        <TableCell className="font-medium">{standard.code}</TableCell>
                        <TableCell>{standard.name}</TableCell>
                        <TableCell>{standard.version}</TableCell>
                        {productFilter === 'all' && (
                          <TableCell>
                            {standard.productId ? (
                              <Badge variant="outline" className="font-normal">
                                {products?.find(p => p.id === standard.productId)?.name || `ID: ${standard.productId}`}
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="font-normal">
                                Chung
                              </Badge>
                            )}
                          </TableCell>
                        )}
                        <TableCell>
                          {standard.createdAt
                            ? formatDate(new Date(standard.createdAt))
                            : 'N/A'}
                        </TableCell>
                        <TableCell>{getStatusBadge(standard.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedStandardId(standard.id);
                                setDetailDialogOpen(true);
                              }}
                              title="Xem chi tiết"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedStandardId(standard.id);
                                setEditModalOpen(true);
                              }}
                              title="Chỉnh sửa"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.open(`/standards-document-viewer?id=${standard.id}`, '_blank')}
                              title="Xem tài liệu"
                            >
                              <FileText className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-500 hover:text-red-700 hover:bg-red-50"
                              onClick={() => confirmDelete(standard)}
                              title="Xóa tiêu chuẩn"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            
            {/* Standard Comparison UI */}
            {filteredStandards.length > 1 && productFilter !== 'all' && (
              <StandardsComparisonView 
                standards={filteredStandards} 
                productName={products?.find(p => p.id.toString() === productFilter)?.name}
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xác nhận xóa</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa tiêu chuẩn "{standardToDelete?.name}" ({standardToDelete?.code})?
              Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex space-x-2 justify-end">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Hủy
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteStandard}
            >
              Xóa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Standard Detail Dialog */}
      <StandardDetailDialog 
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
        standardId={selectedStandardId}
        onEdit={() => {
          setDetailDialogOpen(false);
          setEditModalOpen(true);
        }}
      />

      {/* Edit Standard Dialog */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa tiêu chuẩn</DialogTitle>
            <DialogDescription>
              Cập nhật thông tin tiêu chuẩn
            </DialogDescription>
          </DialogHeader>
          <NewStandardForm 
            standardId={selectedStandardId}
            open={editModalOpen}
            onOpenChange={setEditModalOpen}
            onSuccess={() => {
              refetch();
              toast({
                title: "Thành công",
                description: "Đã cập nhật tiêu chuẩn",
              });
            }}
          />
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}

export default StandardsManagementCRUD;