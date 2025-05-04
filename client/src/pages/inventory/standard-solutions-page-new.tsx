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
import { MainLayout } from '@/components/layout/MainLayout';

// Define the type for standard solutions based on the CSV structure
type StandardSolution = {
  id: number;
  code: string;
  name: string;
  preparation_date?: string;
  expiry_date?: string;
  concentration?: string;
  volume?: string;
  preparation_method?: string;
  prepared_by?: string;
  status?: string;
  storage_condition?: string;
  location?: string;
  notes?: string;
  related_standard?: string;
  createdAt?: string;
  createdBy?: number;
  qrCodeUrl?: string;
};

export default function StandardSolutionsPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedColumns, setSelectedColumns] = useState<Record<string, boolean>>({
    id: true,
    code: true,
    name: true,
    preparation_date: true,
    expiry_date: true,
    concentration: true,
    volume: true,
    preparation_method: true,
    prepared_by: true,
    status: true,
    storage_condition: true,
    location: true,
    notes: true,
    related_standard: true
  });
  
  const [isColumnSelectOpen, setIsColumnSelectOpen] = useState(false);
  const [selectedSolution, setSelectedSolution] = useState<StandardSolution | null>(null);
  const [showQR, setShowQR] = useState(false);

  // Fetch standard solutions data
  const { data: solutions = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['/api/standard-solutions'],
    queryFn: async () => {
      const response = await fetch('/api/standard-solutions');
      if (!response.ok) {
        throw new Error('Lỗi khi tải dữ liệu dung dịch chuẩn');
      }
      return response.json();
    }
  });

  // Define columns for the table
  const allColumns = useMemo<ColumnDef<StandardSolution>[]>(() => [
    {
      accessorKey: 'id',
      header: 'ID',
      cell: ({ row }) => <div className="font-medium">{row.getValue('id')}</div>,
    },
    {
      accessorKey: 'code',
      header: 'Mã',
      cell: ({ row }) => <div className="font-medium">{row.getValue('code')}</div>,
    },
    {
      accessorKey: 'name',
      header: 'Tên dung dịch',
      cell: ({ row }) => <div>{row.getValue('name')}</div>,
    },
    {
      accessorKey: 'preparation_date',
      header: 'Ngày pha chế',
      cell: ({ row }) => {
        const date = row.getValue('preparation_date') as string;
        return <div>{date ? formatDate(date) : '-'}</div>;
      },
    },
    {
      accessorKey: 'expiry_date',
      header: 'Hạn dùng',
      cell: ({ row }) => {
        const date = row.getValue('expiry_date') as string;
        return <div>{date ? formatDate(date) : '-'}</div>;
      },
    },
    {
      accessorKey: 'concentration',
      header: 'Nồng độ',
      cell: ({ row }) => <div>{row.getValue('concentration') || '-'}</div>,
    },
    {
      accessorKey: 'volume',
      header: 'Thể tích',
      cell: ({ row }) => <div>{row.getValue('volume') || '-'}</div>,
    },
    {
      accessorKey: 'preparation_method',
      header: 'Phương pháp pha chế',
      cell: ({ row }) => <div>{row.getValue('preparation_method') || '-'}</div>,
    },
    {
      accessorKey: 'prepared_by',
      header: 'Người pha chế',
      cell: ({ row }) => <div>{row.getValue('prepared_by') || '-'}</div>,
    },
    {
      accessorKey: 'status',
      header: 'Trạng thái',
      cell: ({ row }) => {
        const status = row.getValue('status') as string;
        let variant: 'default' | 'destructive' | 'outline' = 'outline';
        
        if (status?.toLowerCase().includes('sử dụng') || status?.toLowerCase().includes('tốt')) {
          variant = 'default';
        } else if (status?.toLowerCase().includes('hết hạn') || status?.toLowerCase().includes('quá hạn')) {
          variant = 'destructive';
        }
        
        return (
          <Badge variant={variant}>
            {status || 'Chưa xác định'}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'storage_condition',
      header: 'Điều kiện bảo quản',
      cell: ({ row }) => <div>{row.getValue('storage_condition') || '-'}</div>,
    },
    {
      accessorKey: 'location',
      header: 'Vị trí',
      cell: ({ row }) => <div>{row.getValue('location') || '-'}</div>,
    },
    {
      accessorKey: 'notes',
      header: 'Ghi chú',
      cell: ({ row }) => <div>{row.getValue('notes') || '-'}</div>,
    },
    {
      accessorKey: 'related_standard',
      header: 'Chất chuẩn liên quan',
      cell: ({ row }) => <div>{row.getValue('related_standard') || '-'}</div>,
    },
    {
      id: 'actions',
      header: 'Thao tác',
      cell: ({ row }) => (
        <div className="flex space-x-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setSelectedSolution(row.original);
              setShowQR(false);
            }}
            title="Xem chi tiết"
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setSelectedSolution(row.original);
              setShowQR(true);
            }}
            title="Xem mã QR"
          >
            <QrCode className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ], []);
  
  // Filter visible columns based on user selection
  const visibleColumns = useMemo(() => {
    return allColumns.filter(column => {
      const key = column.accessorKey || column.id;
      return key ? selectedColumns[key] || false : true;
    });
  }, [allColumns, selectedColumns]);

  // Filter data based on search term
  const filteredData = useMemo(() => {
    if (!searchTerm) return solutions;
    
    return solutions.filter((item: StandardSolution) => {
      // Search in all text fields
      return (
        item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.concentration?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.preparation_method?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.prepared_by?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.status?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.notes?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.related_standard?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
  }, [solutions, searchTerm]);

  // Helper function to format dates
  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    
    // Check if dateString is already in ISO format
    if (dateString.includes('T')) {
      return format(new Date(dateString), 'dd/MM/yyyy', { locale: vi });
    }
    
    // If it's in dd/mm/yyyy format
    const parts = dateString.split('/');
    if (parts.length === 3) {
      // Parse as dd/mm/yyyy
      const [day, month, year] = parts;
      return `${day}/${month}/${year}`;
    }
    
    return dateString;
  };

  // Check if a solution is expired
  const isExpired = (expiryDate: string | undefined): boolean => {
    if (!expiryDate) return false;
    
    try {
      let expDate: Date;
      
      if (expiryDate.includes('T')) {
        expDate = new Date(expiryDate);
      } else {
        const parts = expiryDate.split('/');
        if (parts.length === 3) {
          const [day, month, year] = parts;
          expDate = new Date(`${year}-${month}-${day}`);
        } else {
          return false;
        }
      }
      
      return expDate < new Date();
    } catch (e) {
      return false;
    }
  };

  // Toggle column visibility
  const toggleColumn = (key: string) => {
    setSelectedColumns(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  // Export to CSV
  const exportToCSV = () => {
    // Filter only visible columns
    const headers = visibleColumns
      .filter(col => col.id !== 'actions')
      .map(col => col.header as string);
    
    const rows = filteredData.map((item: StandardSolution) => {
      return visibleColumns
        .filter(col => col.id !== 'actions')
        .map(col => {
          const key = col.accessorKey || col.id || '';
          return item[key as keyof StandardSolution] || '';
        });
    });
    
    // Convert to CSV
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');
    
    // Download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'dung-dich-chuan.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: 'Xuất file thành công',
      description: 'Dữ liệu dung dịch chuẩn đã được xuất thành công dưới dạng CSV',
    });
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-primary rounded-full mx-auto mb-4"></div>
          <p>Đang tải dữ liệu dung dịch chuẩn...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-destructive mb-4">Không thể tải dữ liệu dung dịch chuẩn. Vui lòng thử lại sau.</p>
          <Button onClick={() => refetch()}>Thử lại</Button>
        </div>
      </div>
    );
  }

  // Count expired solutions
  const expiredCount = solutions.filter((item: StandardSolution) => 
    isExpired(item.expiry_date) || 
    item.status?.toLowerCase().includes('hết hạn') ||
    item.status?.toLowerCase().includes('quá hạn')
  ).length;

  return (
    <MainLayout title="Quản lý dung dịch chuẩn">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center mb-6">
          <Link href="/inventory">
            <Button variant="outline" size="sm" className="mr-4">
              <ChevronLeft className="h-4 w-4 mr-1" /> Quay lại
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Quản lý dung dịch chuẩn</h1>
            <p className="text-muted-foreground">Danh sách và thông tin chi tiết về các dung dịch chuẩn trong hệ thống</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Tổng số dung dịch chuẩn</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{solutions.length}</div>
              <p className="text-xs text-muted-foreground">Số lượng dung dịch chuẩn trong kho</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Còn hạn sử dụng</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {solutions.length - expiredCount}
              </div>
              <p className="text-xs text-muted-foreground">Số lượng dung dịch còn hạn sử dụng</p>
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
              <p className="text-xs text-muted-foreground">Số lượng dung dịch đã hết hạn</p>
            </CardContent>
          </Card>
        </div>

        <div className="bg-background rounded-lg shadow border mb-6">
          <div className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm theo tên, mã, nồng độ..."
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

        {/* Detail modal for selected solution */}
        {selectedSolution && !showQR && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-background rounded-lg shadow-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">Chi tiết dung dịch chuẩn</h2>
                  <Button variant="ghost" size="icon" onClick={() => setSelectedSolution(null)}>
                    <span className="sr-only">Đóng</span>
                    <span aria-hidden="true">&times;</span>
                  </Button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-medium text-muted-foreground">Thông tin cơ bản</h3>
                    <div className="mt-2 space-y-2">
                      <p><span className="font-medium">Mã:</span> {selectedSolution.code}</p>
                      <p><span className="font-medium">Tên:</span> {selectedSolution.name}</p>
                      <p><span className="font-medium">Nồng độ:</span> {selectedSolution.concentration || '-'}</p>
                      <p><span className="font-medium">Thể tích:</span> {selectedSolution.volume || '-'}</p>
                      <p><span className="font-medium">Chất chuẩn liên quan:</span> {selectedSolution.related_standard || '-'}</p>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="font-medium text-muted-foreground">Thông tin sử dụng</h3>
                    <div className="mt-2 space-y-2">
                      <p><span className="font-medium">Ngày pha chế:</span> {selectedSolution.preparation_date ? formatDate(selectedSolution.preparation_date) : '-'}</p>
                      <p><span className="font-medium">Hạn dùng:</span> {selectedSolution.expiry_date ? formatDate(selectedSolution.expiry_date) : '-'}</p>
                      <p><span className="font-medium">Người pha chế:</span> {selectedSolution.prepared_by || '-'}</p>
                      <p><span className="font-medium">Trạng thái:</span> {selectedSolution.status || '-'}</p>
                      <p><span className="font-medium">Điều kiện bảo quản:</span> {selectedSolution.storage_condition || '-'}</p>
                      <p><span className="font-medium">Vị trí:</span> {selectedSolution.location || '-'}</p>
                    </div>
                  </div>
                  
                  <div className="col-span-1 md:col-span-2">
                    <h3 className="font-medium text-muted-foreground">Phương pháp pha chế</h3>
                    <div className="mt-2 space-y-2">
                      <p>{selectedSolution.preparation_method || 'Không có thông tin phương pháp pha chế'}</p>
                    </div>
                  </div>
                  
                  {selectedSolution.notes && (
                    <div className="col-span-1 md:col-span-2">
                      <h3 className="font-medium text-muted-foreground">Ghi chú</h3>
                      <div className="mt-2 space-y-2">
                        <p>{selectedSolution.notes}</p>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="mt-6 flex justify-end">
                  <Button variant="outline" onClick={() => setSelectedSolution(null)}>
                    Đóng
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* QR Code modal */}
        {selectedSolution && showQR && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-background rounded-lg shadow-lg w-full max-w-md">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">Mã QR - {selectedSolution.name}</h2>
                  <Button variant="ghost" size="icon" onClick={() => setSelectedSolution(null)}>
                    <span className="sr-only">Đóng</span>
                    <span aria-hidden="true">&times;</span>
                  </Button>
                </div>
                
                <div className="flex justify-center mb-4">
                  <div className="border p-4 bg-white rounded">
                    <QRCodeSVG
                      value={JSON.stringify({
                        id: selectedSolution.id,
                        code: selectedSolution.code,
                        name: selectedSolution.name,
                        type: 'standard_solution'
                      })}
                      size={200}
                    />
                  </div>
                </div>
                
                <div className="text-center mb-4">
                  <p className="text-sm">Mã dung dịch: {selectedSolution.code}</p>
                  <p className="font-medium">{selectedSolution.name}</p>
                  {selectedSolution.concentration && (
                    <p className="text-sm">Nồng độ: {selectedSolution.concentration}</p>
                  )}
                  {selectedSolution.preparation_date && (
                    <p className="text-sm">Ngày pha chế: {formatDate(selectedSolution.preparation_date)}</p>
                  )}
                  {selectedSolution.expiry_date && (
                    <p className="text-sm">Hạn dùng: {formatDate(selectedSolution.expiry_date)}</p>
                  )}
                </div>
                
                <div className="mt-6 flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setShowQR(false)}>
                    Xem chi tiết
                  </Button>
                  <Button variant="outline" onClick={() => setSelectedSolution(null)}>
                    Đóng
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}