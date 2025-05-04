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

// Define the type for equipment based on the CSV structure
type Equipment = {
  id: number;
  code: string;
  name: string;
  type?: string;
  model?: string;
  serial_number?: string;
  manufacturer?: string;
  supplier?: string;
  purchase_date?: string;
  installation_date?: string;
  last_calibration_date?: string;
  next_calibration_date?: string;
  calibration_frequency?: string;
  status?: string;
  location?: string;
  responsible_person?: string;
  maintenance_history?: string;
  notes?: string;
  createdAt?: string;
  createdBy?: number;
  qrCodeUrl?: string;
};

export default function EquipmentPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedColumns, setSelectedColumns] = useState<Record<string, boolean>>({
    id: true,
    code: true,
    name: true,
    type: true,
    model: true,
    serial_number: true,
    manufacturer: true,
    supplier: true,
    purchase_date: true,
    installation_date: true,
    last_calibration_date: true,
    next_calibration_date: true,
    calibration_frequency: true,
    status: true,
    location: true,
    responsible_person: true,
    maintenance_history: false,
    notes: true,
  });
  
  const [isColumnSelectOpen, setIsColumnSelectOpen] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
  const [showQR, setShowQR] = useState(false);

  // Fetch equipment data
  const { data: equipment = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['/api/equipment'],
    queryFn: async () => {
      const response = await fetch('/api/equipment');
      if (!response.ok) {
        throw new Error('Lỗi khi tải dữ liệu thiết bị');
      }
      return response.json();
    }
  });

  // Define columns for the table
  const allColumns = useMemo<ColumnDef<Equipment>[]>(() => [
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
      header: 'Tên thiết bị',
      cell: ({ row }) => <div>{row.getValue('name')}</div>,
    },
    {
      accessorKey: 'type',
      header: 'Loại thiết bị',
      cell: ({ row }) => <div>{row.getValue('type') || '-'}</div>,
    },
    {
      accessorKey: 'model',
      header: 'Model',
      cell: ({ row }) => <div>{row.getValue('model') || '-'}</div>,
    },
    {
      accessorKey: 'serial_number',
      header: 'Số serial',
      cell: ({ row }) => <div>{row.getValue('serial_number') || '-'}</div>,
    },
    {
      accessorKey: 'manufacturer',
      header: 'Nhà sản xuất',
      cell: ({ row }) => <div>{row.getValue('manufacturer') || '-'}</div>,
    },
    {
      accessorKey: 'supplier',
      header: 'Nhà cung cấp',
      cell: ({ row }) => <div>{row.getValue('supplier') || '-'}</div>,
    },
    {
      accessorKey: 'purchase_date',
      header: 'Ngày mua',
      cell: ({ row }) => {
        const date = row.getValue('purchase_date') as string;
        return <div>{date ? formatDate(date) : '-'}</div>;
      },
    },
    {
      accessorKey: 'installation_date',
      header: 'Ngày lắp đặt',
      cell: ({ row }) => {
        const date = row.getValue('installation_date') as string;
        return <div>{date ? formatDate(date) : '-'}</div>;
      },
    },
    {
      accessorKey: 'last_calibration_date',
      header: 'Lần hiệu chuẩn cuối',
      cell: ({ row }) => {
        const date = row.getValue('last_calibration_date') as string;
        return <div>{date ? formatDate(date) : '-'}</div>;
      },
    },
    {
      accessorKey: 'next_calibration_date',
      header: 'Lần hiệu chuẩn tiếp theo',
      cell: ({ row }) => {
        const date = row.getValue('next_calibration_date') as string;
        return <div>{date ? formatDate(date) : '-'}</div>;
      },
    },
    {
      accessorKey: 'calibration_frequency',
      header: 'Tần suất hiệu chuẩn',
      cell: ({ row }) => <div>{row.getValue('calibration_frequency') || '-'}</div>,
    },
    {
      accessorKey: 'status',
      header: 'Trạng thái',
      cell: ({ row }) => {
        const status = row.getValue('status') as string;
        let variant: 'default' | 'destructive' | 'outline' = 'outline';
        
        if (status?.toLowerCase().includes('hoạt động') || status?.toLowerCase().includes('tốt')) {
          variant = 'default';
        } else if (status?.toLowerCase().includes('hỏng') || status?.toLowerCase().includes('bảo trì')) {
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
      accessorKey: 'location',
      header: 'Vị trí',
      cell: ({ row }) => <div>{row.getValue('location') || '-'}</div>,
    },
    {
      accessorKey: 'responsible_person',
      header: 'Người phụ trách',
      cell: ({ row }) => <div>{row.getValue('responsible_person') || '-'}</div>,
    },
    {
      accessorKey: 'maintenance_history',
      header: 'Lịch sử bảo trì',
      cell: ({ row }) => <div>{row.getValue('maintenance_history') || '-'}</div>,
    },
    {
      accessorKey: 'notes',
      header: 'Ghi chú',
      cell: ({ row }) => <div>{row.getValue('notes') || '-'}</div>,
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
              setSelectedEquipment(row.original);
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
              setSelectedEquipment(row.original);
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
    if (!searchTerm) return equipment;
    
    return equipment.filter((item: Equipment) => {
      // Search in all text fields
      return (
        item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.model?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.serial_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.manufacturer?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.supplier?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.status?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.responsible_person?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.notes?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
  }, [equipment, searchTerm]);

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

  // Check if a calibration is due
  const isCalibrationDue = (nextCalibrationDate: string | undefined): boolean => {
    if (!nextCalibrationDate) return false;
    
    try {
      let calibDate: Date;
      
      if (nextCalibrationDate.includes('T')) {
        calibDate = new Date(nextCalibrationDate);
      } else {
        const parts = nextCalibrationDate.split('/');
        if (parts.length === 3) {
          const [day, month, year] = parts;
          calibDate = new Date(`${year}-${month}-${day}`);
        } else {
          return false;
        }
      }
      
      return calibDate < new Date();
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
    
    const rows = filteredData.map((item: Equipment) => {
      return visibleColumns
        .filter(col => col.id !== 'actions')
        .map(col => {
          const key = col.accessorKey || col.id || '';
          return item[key as keyof Equipment] || '';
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
    link.setAttribute('download', 'danh-sach-thiet-bi.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: 'Xuất file thành công',
      description: 'Dữ liệu thiết bị đã được xuất thành công dưới dạng CSV',
    });
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-primary rounded-full mx-auto mb-4"></div>
          <p>Đang tải dữ liệu thiết bị...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-destructive mb-4">Không thể tải dữ liệu thiết bị. Vui lòng thử lại sau.</p>
          <Button onClick={() => refetch()}>Thử lại</Button>
        </div>
      </div>
    );
  }

  // Count equipment by status
  const goodConditionCount = equipment.filter((item: Equipment) => 
    item.status?.toLowerCase().includes('hoạt động') || 
    item.status?.toLowerCase().includes('tốt')
  ).length;
  
  const needsCalibrationType = equipment.filter((item: Equipment) => 
    isCalibrationDue(item.next_calibration_date)
  ).length;

  return (
    <MainLayout title="Quản lý thiết bị">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center mb-6">
          <Link href="/inventory">
            <Button variant="outline" size="sm" className="mr-4">
              <ChevronLeft className="h-4 w-4 mr-1" /> Quay lại
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Quản lý thiết bị</h1>
            <p className="text-muted-foreground">Danh sách và thông tin chi tiết về các thiết bị trong hệ thống</p>
          </div>
        </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Tổng số thiết bị</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{equipment.length}</div>
            <p className="text-xs text-muted-foreground">Số lượng thiết bị trong hệ thống</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Thiết bị hoạt động tốt</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {goodConditionCount}
            </div>
            <p className="text-xs text-muted-foreground">Số lượng thiết bị đang hoạt động tốt</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Cần hiệu chuẩn</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {needsCalibrationType}
            </div>
            <p className="text-xs text-muted-foreground">Số lượng thiết bị cần hiệu chuẩn</p>
          </CardContent>
        </Card>
      </div>

      <div className="bg-background rounded-lg shadow border mb-6">
        <div className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Tìm kiếm theo tên, mã, model..."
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

      {/* Detail modal for selected equipment */}
      {selectedEquipment && !showQR && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background rounded-lg shadow-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Chi tiết thiết bị</h2>
                <Button variant="ghost" size="icon" onClick={() => setSelectedEquipment(null)}>
                  <span className="sr-only">Đóng</span>
                  <span aria-hidden="true">&times;</span>
                </Button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="font-medium text-muted-foreground">Thông tin cơ bản</h3>
                  <div className="mt-2 space-y-2">
                    <p><span className="font-medium">Mã:</span> {selectedEquipment.code}</p>
                    <p><span className="font-medium">Tên:</span> {selectedEquipment.name}</p>
                    <p><span className="font-medium">Loại thiết bị:</span> {selectedEquipment.type || '-'}</p>
                    <p><span className="font-medium">Model:</span> {selectedEquipment.model || '-'}</p>
                    <p><span className="font-medium">Số serial:</span> {selectedEquipment.serial_number || '-'}</p>
                    <p><span className="font-medium">Nhà sản xuất:</span> {selectedEquipment.manufacturer || '-'}</p>
                    <p><span className="font-medium">Nhà cung cấp:</span> {selectedEquipment.supplier || '-'}</p>
                  </div>
                </div>
                
                <div>
                  <h3 className="font-medium text-muted-foreground">Thông tin vận hành</h3>
                  <div className="mt-2 space-y-2">
                    <p><span className="font-medium">Trạng thái:</span> {selectedEquipment.status || '-'}</p>
                    <p><span className="font-medium">Vị trí:</span> {selectedEquipment.location || '-'}</p>
                    <p><span className="font-medium">Người phụ trách:</span> {selectedEquipment.responsible_person || '-'}</p>
                    <p><span className="font-medium">Ngày mua:</span> {selectedEquipment.purchase_date ? formatDate(selectedEquipment.purchase_date) : '-'}</p>
                    <p><span className="font-medium">Ngày lắp đặt:</span> {selectedEquipment.installation_date ? formatDate(selectedEquipment.installation_date) : '-'}</p>
                    <p><span className="font-medium">Lần hiệu chuẩn cuối:</span> {selectedEquipment.last_calibration_date ? formatDate(selectedEquipment.last_calibration_date) : '-'}</p>
                    <p><span className="font-medium">Hiệu chuẩn tiếp theo:</span> {selectedEquipment.next_calibration_date ? formatDate(selectedEquipment.next_calibration_date) : '-'}</p>
                  </div>
                </div>
                
                <div className="col-span-1 md:col-span-2">
                  <h3 className="font-medium text-muted-foreground">Thông tin bổ sung</h3>
                  <div className="mt-2 space-y-2">
                    <p><span className="font-medium">Lịch sử bảo trì:</span> {selectedEquipment.maintenance_history || '-'}</p>
                    <p><span className="font-medium">Ghi chú:</span> {selectedEquipment.notes || '-'}</p>
                  </div>
                </div>
              </div>
              
              <div className="mt-6 flex justify-end">
                <Button variant="outline" onClick={() => setSelectedEquipment(null)}>
                  Đóng
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* QR Code modal */}
      {selectedEquipment && showQR && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background rounded-lg shadow-lg w-full max-w-md">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Mã QR - {selectedEquipment.name}</h2>
                <Button variant="ghost" size="icon" onClick={() => setSelectedEquipment(null)}>
                  <span className="sr-only">Đóng</span>
                  <span aria-hidden="true">&times;</span>
                </Button>
              </div>
              
              <div className="flex justify-center mb-4">
                <div className="border p-4 bg-white rounded">
                  <QRCodeSVG
                    value={JSON.stringify({
                      id: selectedEquipment.id,
                      code: selectedEquipment.code,
                      name: selectedEquipment.name,
                      type: 'equipment'
                    })}
                    size={200}
                  />
                </div>
              </div>
              
              <div className="text-center mb-4">
                <p className="text-sm">Mã thiết bị: {selectedEquipment.code}</p>
                <p className="font-medium">{selectedEquipment.name}</p>
                {selectedEquipment.serial_number && (
                  <p className="text-sm">S/N: {selectedEquipment.serial_number}</p>
                )}
              </div>
              
              <div className="mt-6 flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setShowQR(false)}>
                  Xem chi tiết
                </Button>
                <Button variant="outline" onClick={() => setSelectedEquipment(null)}>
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