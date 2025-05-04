import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DataTable } from '@/components/ui/data-table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ColumnDef } from '@tanstack/react-table';
import { useToast } from '@/hooks/use-toast';
import { Search, Download, ChevronLeft, Eye, Printer, QrCode } from 'lucide-react';
import { Link } from 'wouter';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { QRCodeSVG } from 'qrcode.react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { MainLayout } from "@/components/layout";

// Define the type for reference standards based on the CSV structure
type ReferenceStandard = {
  id: number;
  name: string;
  code: string;
  lot_number?: string;
  purity?: string;
  manufacturer?: string;
  origin?: string;
  receive_date?: string;
  expiry_date?: string;
  storage_condition?: string;
  certificate_date?: string;
  status?: string;
  responsible_person?: string;
  amount?: string;
  location?: string;
  residual_amount?: string;
  notes?: string;
  createdAt?: string;
  createdBy?: number;
  qrCodeUrl?: string;
  // Additional fields from the original CSV
  Sub?: string; 
  chatgoc?: string;
  nongdo?: string;
  loaichatdoichieu?: string;
  nguoinhanthuoc?: string;
  nguoigiaoac?: string;
};

export default function ReferenceStandardsPage() {
  const { toast } = useToast();
  
  // State for search and filter
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStandard, setSelectedStandard] = useState<ReferenceStandard | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [isColumnSelectOpen, setIsColumnSelectOpen] = useState(false);
  const [selectedColumns, setSelectedColumns] = useState<Record<string, boolean>>({
    code: true,
    name: true,
    lot_number: true,
    purity: true,
    manufacturer: false,
    origin: false,
    expiry_date: true,
    status: true,
    actions: true
  });

  // Helper function to format dates
  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    
    try {
      const date = new Date(dateString);
      return format(date, 'dd/MM/yyyy', { locale: vi });
    } catch (e) {
      return dateString;
    }
  };

  // Helper function to check if a date is expired
  const isExpired = (dateString?: string): boolean => {
    if (!dateString) return false;
    
    try {
      const today = new Date();
      const expiryDate = new Date(dateString);
      return expiryDate < today;
    } catch (e) {
      return false;
    }
  };
  
  // Define columns for the data table
  const allColumns: ColumnDef<ReferenceStandard>[] = useMemo(() => [
    {
      id: 'code',
      header: 'Mã',
      accessorKey: 'code',
      cell: ({ row }) => (
        <div className="font-medium">{row.original.code}</div>
      )
    },
    {
      id: 'name',
      header: 'Tên chất đối chiếu',
      accessorKey: 'name',
      cell: ({ row }) => (
        <div>{row.original.name}</div>
      )
    },
    {
      id: 'lot_number',
      header: 'Số lô',
      accessorKey: 'lot_number',
      cell: ({ row }) => (
        <div>{row.original.lot_number || '-'}</div>
      )
    },
    {
      id: 'purity',
      header: 'Độ tinh khiết',
      accessorKey: 'purity',
      cell: ({ row }) => (
        <div>{row.original.purity || '-'}</div>
      )
    },
    {
      id: 'manufacturer',
      header: 'Nhà sản xuất',
      accessorKey: 'manufacturer',
      cell: ({ row }) => (
        <div>{row.original.manufacturer || '-'}</div>
      )
    },
    {
      id: 'origin',
      header: 'Xuất xứ',
      accessorKey: 'origin',
      cell: ({ row }) => (
        <div>{row.original.origin || '-'}</div>
      )
    },
    {
      id: 'receive_date',
      header: 'Ngày nhận',
      accessorKey: 'receive_date',
      cell: ({ row }) => (
        <div>{row.original.receive_date ? formatDate(row.original.receive_date) : '-'}</div>
      )
    },
    {
      id: 'expiry_date',
      header: 'Hạn dùng',
      accessorKey: 'expiry_date',
      cell: ({ row }) => (
        <div>{row.original.expiry_date ? formatDate(row.original.expiry_date) : '-'}</div>
      )
    },
    {
      id: 'status',
      header: 'Trạng thái',
      accessorKey: 'status',
      cell: ({ row }) => {
        const expired = isExpired(row.original.expiry_date);
        const status = row.original.status || (expired ? 'Hết hạn' : 'Còn hạn');
        
        return (
          <Badge variant={expired ? 'destructive' : 'default'}>
            {status}
          </Badge>
        );
      }
    },
    {
      id: 'amount',
      header: 'Lượng',
      accessorKey: 'amount',
      cell: ({ row }) => (
        <div>{row.original.amount || '-'}</div>
      )
    },
    {
      id: 'residual_amount',
      header: 'Lượng còn lại',
      accessorKey: 'residual_amount',
      cell: ({ row }) => (
        <div>{row.original.residual_amount || '-'}</div>
      )
    },
    {
      id: 'location',
      header: 'Vị trí',
      accessorKey: 'location',
      cell: ({ row }) => (
        <div>{row.original.location || '-'}</div>
      )
    },
    {
      id: 'loaichatdoichieu',
      header: 'Loại chất đối chiếu',
      accessorKey: 'loaichatdoichieu',
      cell: ({ row }) => (
        <div>{row.original.loaichatdoichieu || '-'}</div>
      )
    },
    {
      id: 'responsible_person',
      header: 'Người phụ trách',
      accessorKey: 'responsible_person',
      cell: ({ row }) => (
        <div>{row.original.responsible_person || '-'}</div>
      )
    },
    {
      id: 'actions',
      header: 'Thao tác',
      cell: (row) => (
        <div className="flex space-x-2">
          <Button variant="ghost" size="sm" onClick={() => setSelectedStandard(row.row.original)}>
            <Eye className="h-4 w-4" />
            <span className="sr-only">Xem chi tiết</span>
          </Button>
        </div>
      )
    },
  ], []);

  // Filter columns based on selection
  const visibleColumns = useMemo(() => {
    return allColumns.filter(column => {
      const key = column.accessorKey || column.id;
      return selectedColumns[key as string] || key === 'actions';
    });
  }, [allColumns, selectedColumns]);

  // Toggle column visibility
  const toggleColumn = (columnKey: string) => {
    setSelectedColumns(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey]
    }));
  };

  // Fetch standards data
  const { data: standards = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['/api/standards'],
    refetchOnWindowFocus: false
  });

  // Filter standards based on search term
  const filteredData = useMemo(() => {
    return standards.filter((item: ReferenceStandard) => {
      const searchLower = searchTerm.toLowerCase();
      return (
        (item.code && item.code.toLowerCase().includes(searchLower)) ||
        (item.name && item.name.toLowerCase().includes(searchLower)) ||
        (item.lot_number && item.lot_number.toLowerCase().includes(searchLower)) ||
        (item.manufacturer && item.manufacturer.toLowerCase().includes(searchLower))
      );
    });
  }, [standards, searchTerm]);

  // Export to CSV
  const exportToCSV = () => {
    // Create CSV header
    const headers = allColumns
      .filter(col => col.id !== 'actions' && selectedColumns[col.id])
      .map(col => col.header)
      .join(',');
    
    // Create CSV rows
    const rows = filteredData.map((item: ReferenceStandard) => {
      return allColumns
        .filter(col => col.id !== 'actions' && selectedColumns[col.id])
        .map(col => {
          const key = col.accessorKey || col.id;
          let expDate: Date;
          
          if (key === 'expiry_date' || key === 'receive_date' || key === 'certificate_date') {
            try {
              expDate = new Date(item[key as keyof ReferenceStandard] as string);
              return `"${formatDate(item[key as keyof ReferenceStandard] as string)}"`;
            } catch (e) {
              return `"${item[key as keyof ReferenceStandard] || ''}"`;
            }
          }
          
          if (key === 'status') {
            return `"${item.status || (isExpired(item.expiry_date) ? 'Hết hạn' : 'Còn hạn')}"`;
          }
          
          return `"${item[key as keyof ReferenceStandard] || ''}"`;
        })
        .join(',');
    }).join('\n');
    
    // Combine headers and rows
    const csvContent = `${headers}\n${rows}`;
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `reference-standards-${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: 'Xuất dữ liệu thành công',
      description: 'Dữ liệu chất đối chiếu đã được xuất thành công dưới dạng CSV',
    });
  };

  // Loading state
  if (isLoading) {
    return (
      <MainLayout title="Đang tải">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-primary rounded-full mx-auto mb-4"></div>
            <p>Đang tải dữ liệu chất đối chiếu...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Error state
  if (isError) {
    return (
      <MainLayout title="Lỗi tải dữ liệu">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <p className="text-destructive mb-4">Không thể tải dữ liệu chất đối chiếu. Vui lòng thử lại sau.</p>
            <Button onClick={() => refetch()}>Thử lại</Button>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Count expired standards
  const expiredCount = standards.filter((item: ReferenceStandard) => 
    isExpired(item.expiry_date) || 
    item.status?.toLowerCase().includes('hết hạn') ||
    item.status?.toLowerCase().includes('quá hạn')
  ).length;

  return (
    <MainLayout title="Quản lý chất chuẩn đối chiếu">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center mb-6">
          <Link href="/inventory">
            <Button variant="outline" size="sm" className="mr-4">
              <ChevronLeft className="h-4 w-4 mr-1" /> Quay lại
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Quản lý chất đối chiếu</h1>
            <p className="text-muted-foreground">Danh sách và thông tin chi tiết về các chất đối chiếu trong hệ thống</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Tổng số chất đối chiếu</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{standards.length}</div>
              <p className="text-xs text-muted-foreground">Số lượng chất đối chiếu trong kho</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Còn hạn sử dụng</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {standards.length - expiredCount}
              </div>
              <p className="text-xs text-muted-foreground">Số lượng chất đối chiếu còn hạn sử dụng</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Đã hết hạn</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">
                {expiredCount}
              </div>
              <p className="text-xs text-muted-foreground">Số lượng chất đối chiếu đã hết hạn</p>
            </CardContent>
          </Card>
        </div>

        <div className="bg-background rounded-lg shadow border mb-6">
          <div className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm theo tên, mã, số lô..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex space-x-2">
              <Button variant="outline" size="sm" onClick={() => setIsColumnSelectOpen(!isColumnSelectOpen)}>
                {isColumnSelectOpen ? 'Ẩn tùy chọn cột' : 'Tùy chọn hiển thị cột'}
              </Button>
              <Button variant="outline" size="sm" onClick={exportToCSV}>
                <Download className="h-4 w-4 mr-1" /> Xuất CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4 mr-1" /> In danh sách
              </Button>
            </div>
          </div>

          {isColumnSelectOpen && (
            <div className="p-4 border-b bg-muted/40">
              <h3 className="font-medium mb-2">Chọn cột hiển thị:</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {allColumns.filter(col => col.id !== 'actions').map(column => {
                  const key = column.accessorKey || column.id || '';
                  return (
                    <div key={key} className="flex items-center space-x-2">
                      <Checkbox 
                        id={`column-${key}`} 
                        checked={selectedColumns[key] || false}
                        onCheckedChange={() => toggleColumn(key)}
                      />
                      <Label htmlFor={`column-${key}`}>{column.header as string}</Label>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="p-0">
            <DataTable 
              columns={visibleColumns} 
              data={filteredData} 
              pageSize={10}
            />
          </div>
        </div>

        {/* Detail modal for selected standard */}
        {selectedStandard && !showQR && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-background rounded-lg shadow-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">Chi tiết chất đối chiếu</h2>
                  <Button variant="ghost" size="icon" onClick={() => setSelectedStandard(null)}>
                    <span className="sr-only">Đóng</span>
                    <span aria-hidden="true">&times;</span>
                  </Button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-medium text-muted-foreground">Thông tin cơ bản</h3>
                    <div className="mt-2 space-y-2">
                      <p><span className="font-medium">Mã:</span> {selectedStandard.code}</p>
                      <p><span className="font-medium">Tên:</span> {selectedStandard.name}</p>
                      <p><span className="font-medium">Số lô:</span> {selectedStandard.lot_number || '-'}</p>
                      <p><span className="font-medium">Độ tinh khiết:</span> {selectedStandard.purity || '-'}</p>
                      <p><span className="font-medium">Nồng độ:</span> {selectedStandard.nongdo || '-'}</p>
                      <p><span className="font-medium">Loại chất đối chiếu:</span> {selectedStandard.loaichatdoichieu || '-'}</p>
                      <p><span className="font-medium">Nhà sản xuất:</span> {selectedStandard.manufacturer || '-'}</p>
                      <p><span className="font-medium">Xuất xứ:</span> {selectedStandard.origin || '-'}</p>
                      <p><span className="font-medium">Lượng ban đầu:</span> {selectedStandard.amount || '-'}</p>
                      <p><span className="font-medium">Lượng còn lại:</span> {selectedStandard.residual_amount || '-'}</p>
                      <p><span className="font-medium">Vị trí:</span> {selectedStandard.location || '-'}</p>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="font-medium text-muted-foreground">Thông tin quản lý</h3>
                    <div className="mt-2 space-y-2">
                      <p><span className="font-medium">Ngày nhận:</span> {selectedStandard.receive_date ? formatDate(selectedStandard.receive_date) : '-'}</p>
                      <p><span className="font-medium">Hạn dùng:</span> {selectedStandard.expiry_date ? formatDate(selectedStandard.expiry_date) : '-'}</p>
                      <p><span className="font-medium">Ngày phiếu phân tích:</span> {selectedStandard.certificate_date ? formatDate(selectedStandard.certificate_date) : '-'}</p>
                      <p>
                        <span className="font-medium">Trạng thái:</span>{' '}
                        <Badge variant={isExpired(selectedStandard.expiry_date) ? 'destructive' : 'default'}>
                          {selectedStandard.status || (isExpired(selectedStandard.expiry_date) ? 'Hết hạn' : 'Còn hạn')}
                        </Badge>
                      </p>
                      <p><span className="font-medium">Người phụ trách:</span> {selectedStandard.responsible_person || '-'}</p>
                      <p><span className="font-medium">Người nhận thuốc:</span> {selectedStandard.nguoinhanthuoc || '-'}</p>
                      <p><span className="font-medium">Người giao AC:</span> {selectedStandard.nguoigiaoac || '-'}</p>
                      <p><span className="font-medium">Mã phụ:</span> {selectedStandard.Sub || '-'}</p>
                      <p><span className="font-medium">Chất gốc:</span> {selectedStandard.chatgoc || '-'}</p>
                      <p><span className="font-medium">Điều kiện bảo quản:</span> {selectedStandard.storage_condition || '-'}</p>
                      <p><span className="font-medium">Ghi chú:</span> {selectedStandard.notes || '-'}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="p-4 border-t flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setSelectedStandard(null)}>
                  Đóng
                </Button>
                <Button onClick={() => setShowQR(true)}>
                  <QrCode className="h-4 w-4 mr-2" /> Xem mã QR
                </Button>
              </div>
            </div>
          </div>
        )}
        
        {/* QR modal */}
        {selectedStandard && showQR && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-background rounded-lg shadow-lg w-full max-w-md">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">Mã QR cho chất đối chiếu</h2>
                  <Button variant="ghost" size="icon" onClick={() => setShowQR(false)}>
                    <span className="sr-only">Đóng</span>
                    <span aria-hidden="true">&times;</span>
                  </Button>
                </div>
                
                <div className="flex flex-col items-center">
                  <div className="mb-2 text-center">
                    <p className="font-medium">{selectedStandard.name}</p>
                    <p className="text-sm text-muted-foreground">Mã: {selectedStandard.code}</p>
                  </div>
                  
                  <div className="bg-white p-4 rounded-lg">
                    <QRCodeSVG 
                      value={JSON.stringify({
                        id: selectedStandard.id,
                        code: selectedStandard.code,
                        name: selectedStandard.name,
                        type: 'reference'
                      })}
                      size={200}
                    />
                  </div>
                  
                  <p className="mt-4 text-sm text-center text-muted-foreground">
                    Quét mã QR này để truy cập thông tin chất đối chiếu nhanh chóng.
                  </p>
                </div>
              </div>
              
              <div className="p-4 border-t flex justify-end">
                <Button variant="outline" onClick={() => setShowQR(false)}>
                  Đóng
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}