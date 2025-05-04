import React, { useState } from "react";
import { Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  ChevronLeft, Edit, Search, Filter, FileText, 
  AlertCircle, AlertTriangle, Download, QrCode, Eye, X,
  Trash2, Copy, Save, Clock, List, History, Plus
} from "lucide-react";
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { QRCodeCanvas } from 'qrcode.react';
import { MainLayout } from "@/components/layout";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Define the chemical bottle type
type ChemicalBottle = {
  id: number;
  name: string;          // Tên
  code: string;          // Mã
  ngaynhap?: string;     // Ngày nhập 
  quycach?: string;      // Quy cách
  xuatxu?: string;       // Xuất xứ
  solo?: string;         // Số lô
  hamluong?: string;     // Hàm lượng
  hansd?: string;        // Hạn dùng (HD)
  nguoigiaohang?: string; // Người giao hàng
  nguoinhan?: string;    // Người nhận
  chaiso: string;        // Chai số
  ngaymo?: string;       // Ngày mở
  nguoimo?: string;      // Người mở
  state?: string;        // Trạng thái
  initial_amount?: number; // Số lượng ban đầu
  unit?: string;         // Đơn vị (ml, l, g, kg, etc)
  remaining_amount?: number; // Số lượng còn lại
  note?: string;         // Ghi chú
};

export default function ChemicalsPageSimple() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Mutation for adding a new chemical
  const addChemicalMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/chemicals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        throw new Error('Failed to create chemical');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Thêm mới thành công",
        description: "Hóa chất mới đã được thêm vào hệ thống",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/chemicals'] });
    },
    onError: (error) => {
      toast({
        title: "Lỗi",
        description: "Không thể thêm hóa chất mới",
        variant: "destructive",
      });
      console.error("Error adding chemical:", error);
    }
  });
  
  // Query để lấy danh sách hóa chất và các chai
  const chemicalsQuery = useQuery({
    queryKey: ['/api/chemicals'],
    queryFn: async () => {
      const response = await fetch('/api/chemicals');
      if (!response.ok) {
        throw new Error('Failed to fetch chemicals');
      }
      return response.json();
    }
  });
  
  // Query để lấy lịch sử sử dụng
  const fetchUsageHistory = async (bottleId: number) => {
    const response = await fetch(`/api/chemical-bottles/${bottleId}/usage`);
    if (!response.ok) {
      throw new Error('Failed to fetch usage history');
    }
    return response.json();
  };
  
  // Mutation để thêm chai mới cho một hóa chất
  const addBottleMutation = useMutation({
    mutationFn: async (data: { chemical_id: number, bottleData: Partial<ChemicalBottle> }) => {
      const { chemical_id, bottleData } = data;
      
      // Chuyển đổi từ tên trường tiếng Việt sang tiếng Anh trước khi gửi
      const convertedData = {
        bottle_number: bottleData.chaiso,
        batch_number: bottleData.solo,
        entry_date: bottleData.ngaynhap,
        expiry_date: bottleData.hansd,
        open_date: bottleData.ngaymo,
        opener: bottleData.nguoimo,
        delivery_person: bottleData.nguoigiaohang,
        receiver: bottleData.nguoinhan,
        status: bottleData.state,
        note: bottleData.note,
        initial_amount: bottleData.initial_amount,
        unit: bottleData.unit,
        remaining_amount: bottleData.initial_amount // Ban đầu, số lượng còn lại bằng số lượng ban đầu
      };
      
      const response = await fetch(`/api/chemicals/${chemical_id}/bottles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(convertedData),
      });
      
      if (!response.ok) {
        throw new Error('Failed to add new bottle');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Thêm mới thành công",
        description: "Chai hóa chất mới đã được thêm vào hệ thống",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/chemicals'] });
    },
    onError: (error) => {
      toast({
        title: "Lỗi",
        description: "Không thể thêm chai hóa chất mới",
        variant: "destructive",
      });
      console.error("Error adding bottle:", error);
    }
  });
  
  // Mutation để cập nhật chai
  const updateBottleMutation = useMutation({
    mutationFn: async (data: ChemicalBottle) => {
      // Chuyển đổi từ tên trường tiếng Việt sang tiếng Anh trước khi gửi
      const convertedData = {
        bottle_number: data.chaiso,
        batch_number: data.solo,
        entry_date: data.ngaynhap,
        expiry_date: data.hansd,
        open_date: data.ngaymo,
        opener: data.nguoimo,
        delivery_person: data.nguoigiaohang,
        receiver: data.nguoinhan,
        status: data.state,
        note: data.note,
        initial_amount: data.initial_amount,
        unit: data.unit,
        remaining_amount: data.remaining_amount
      };
      
      const response = await fetch(`/api/chemical-bottles/${data.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(convertedData),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update bottle');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Cập nhật thành công",
        description: "Thông tin chai hóa chất đã được cập nhật",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/chemicals'] });
    },
    onError: (error) => {
      toast({
        title: "Lỗi",
        description: "Không thể cập nhật thông tin chai hóa chất",
        variant: "destructive",
      });
      console.error("Error updating bottle:", error);
    }
  });
  
  // Mutation để xóa chai
  const deleteBottleMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/chemical-bottles/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete bottle');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Xóa thành công",
        description: "Chai hóa chất đã được xóa khỏi hệ thống",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/chemicals'] });
    },
    onError: (error) => {
      toast({
        title: "Lỗi",
        description: "Không thể xóa chai hóa chất",
        variant: "destructive",
      });
      console.error("Error deleting bottle:", error);
    }
  });
  
  // Mutation cho việc ghi nhận sử dụng chai
  const recordUsageMutation = useMutation({
    mutationFn: async (data: { bottleId: number, usageData: any, bottleDetails?: ChemicalBottle }) => {
      // Nếu có thông tin chai, cập nhật số lượng còn lại
      if (data.bottleDetails && data.bottleDetails.remaining_amount !== undefined) {
        // Phân tích số lượng sử dụng từ chuỗi (ví dụ: "10 ml")
        const amountUsedStr = data.usageData.amount;
        let amountUsed = 0;
        
        // Trích xuất giá trị số từ chuỗi (10 ml -> 10)
        const match = amountUsedStr.match(/^(\d+(\.\d+)?)/);
        if (match) {
          amountUsed = parseFloat(match[1]);
          
          // Cập nhật số lượng còn lại
          const updatedRemainingAmount = Math.max(0, data.bottleDetails.remaining_amount - amountUsed);
          
          // Cập nhật thông tin của chai
          await fetch(`/api/chemical-bottles/${data.bottleId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              remaining_amount: updatedRemainingAmount
            }),
          });
        }
      }
      
      // Ghi nhận sử dụng
      const response = await fetch(`/api/chemical-bottles/${data.bottleId}/usage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data.usageData),
      });
      
      if (!response.ok) {
        throw new Error('Failed to record usage');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Đã ghi nhận sử dụng",
        description: "Thông tin sử dụng chai đã được lưu thành công",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/chemicals'] });
      queryClient.invalidateQueries({ queryKey: ['/api/chemical-bottles'] });
    },
    onError: (error) => {
      toast({
        title: "Lỗi",
        description: "Không thể lưu thông tin sử dụng chai",
        variant: "destructive",
      });
      console.error("Error recording usage:", error);
    }
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrCodeValue, setQrCodeValue] = useState("");
  const [qrCodeTitle, setQrCodeTitle] = useState("");
  
  // States for CRUD operations
  const [selectedBottle, setSelectedBottle] = useState<ChemicalBottle | null>(null);
  const [isAddingBottle, setIsAddingBottle] = useState(false);
  const [isEditingBottle, setIsEditingBottle] = useState(false);
  const [isDuplicatingBottle, setIsDuplicatingBottle] = useState(false);
  const [newBottle, setNewBottle] = useState<Partial<ChemicalBottle>>({});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showUsageHistory, setShowUsageHistory] = useState(false);
  const [showRecordUsage, setShowRecordUsage] = useState(false);
  
  // State for Chemical operations
  const [isAddingChemical, setIsAddingChemical] = useState(false);
  const [newChemical, setNewChemical] = useState<any>({});
  
  // State for usage form
  const [usageForm, setUsageForm] = useState({
    request_id: '',
    usage_date: format(new Date(), 'yyyy-MM-dd'),
    used_by: '',
    amount: '',
    purpose: '',
  });
  
  // Usage history tracking mock data
  const [usageHistory] = useState<{
    bottleId: number;
    usages: Array<{
      id: number;
      requestId: string;
      date: string;
      usedBy: string;
      amount: string;
      purpose: string;
    }>;
  }>({
    bottleId: 0,
    usages: [
      { 
        id: 1, 
        requestId: "REQ2024-001", 
        date: "15/11/2024", 
        usedBy: "Hương Ngọc", 
        amount: "10 ml", 
        purpose: "Phân tích mẫu AB-123" 
      },
      { 
        id: 2, 
        requestId: "REQ2024-005", 
        date: "18/11/2024", 
        usedBy: "Lê Hương", 
        amount: "5 ml", 
        purpose: "Chuẩn bị dung dịch chuẩn" 
      },
      { 
        id: 3, 
        requestId: "REQ2024-008", 
        date: "20/11/2024", 
        usedBy: "Trần Minh", 
        amount: "15 ml", 
        purpose: "Phân tích mẫu CD-456" 
      }
    ]
  });
  
  // Lấy dữ liệu hóa chất và các chai từ API
  const chemicalsData = chemicalsQuery.data || [];
  
  // Tạo danh sách chai từ tất cả các hóa chất
  const chemicalBottles: ChemicalBottle[] = chemicalsQuery.isLoading
    ? []
    : chemicalsData.flatMap((chemical: any) => {
        // Nếu không có chai nào, tạo một chai mặc định từ thông tin hóa chất
        const bottles = chemical.bottles || [];
        
        if (bottles.length === 0) {
          return [{
            id: chemical.id * 10000, // Tạm dùng ID không xung đột
            name: chemical.name,
            code: chemical.code,
            ngaynhap: chemical.entry_date || '',
            quycach: chemical.specification || '',
            xuatxu: chemical.origin || '',
            solo: chemical.batch_number || '',
            hamluong: chemical.concentration || '',
            hansd: chemical.expiry_date || '',
            nguoigiaohang: chemical.delivery_person || '',
            nguoinhan: chemical.receiver || '',
            chaiso: chemical.bottle_number || '1',
            ngaymo: chemical.open_date || '',
            nguoimo: chemical.opener || '',
            state: chemical.status || 'Còn hạn',
            note: chemical.note || '',
            chemical_id: chemical.id
          }];
        }
        
        // Map mỗi chai trong danh sách chai của hóa chất
        return bottles.map((bottle: any) => {
          return {
            id: bottle.id,
            name: chemical.name,
            code: chemical.code,
            ngaynhap: bottle.entry_date || '',
            quycach: chemical.specification || '',
            xuatxu: chemical.origin || '',
            solo: bottle.batch_number || '',
            hamluong: chemical.concentration || '',
            hansd: bottle.expiry_date || '',
            nguoigiaohang: bottle.delivery_person || '',
            nguoinhan: bottle.receiver || '',
            chaiso: bottle.bottle_number || '',
            ngaymo: bottle.open_date || '',
            nguoimo: bottle.opener || '',
            state: bottle.status || 'Còn hạn',
            note: bottle.note || '',
            chemical_id: chemical.id
          };
        });
      });
  
  // Filter bottles based on search term
  const filteredBottles = chemicalBottles.filter(bottle => {
    const matchesSearch = 
      bottle.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      bottle.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      bottle.chaiso?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });
  
  // Generate QR code value
  const generateQRCodeValue = (bottle: ChemicalBottle) => {
    return `HC_${bottle.name}-${bottle.chaiso}`;
  };
  
  // Show QR code dialog
  const handleShowQRCode = (bottle: ChemicalBottle) => {
    const qrValue = generateQRCodeValue(bottle);
    setQrCodeValue(qrValue);
    setQrCodeTitle(`${bottle.name} (Chai ${bottle.chaiso})`);
    setShowQRCode(true);
  };
  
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

  return (
    <MainLayout title="Quản lý hóa chất">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center mb-6">
          <Link href="/inventory">
            <Button variant="outline" size="sm" className="mr-4">
              <ChevronLeft className="h-4 w-4 mr-1" /> Quay lại
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Quản lý hóa chất</h1>
            <p className="text-muted-foreground">Danh sách và thông tin chi tiết về các hóa chất trong hệ thống</p>
          </div>
        </div>
      
      {/* Search and filter bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-grow">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm kiếm theo tên, mã hoặc chai số..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="w-full md:w-auto">
            <Filter className="h-4 w-4 mr-2" /> Lọc
          </Button>
          <Button variant="outline" className="w-full md:w-auto">
            <Download className="h-4 w-4 mr-2" /> Xuất Excel
          </Button>
        </div>
      </div>
      
      {/* Main content */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-lg">Danh sách chai hóa chất</CardTitle>
              <CardDescription>Tìm thấy {filteredBottles.length} chai</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline"
                onClick={() => {
                  setIsAddingChemical(true);
                  setNewChemical({
                    name: '',
                    code: '',
                    specification: '',
                    origin: '',
                    concentration: '',
                    status: 'Còn hàng'
                  });
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Thêm hóa chất mới
              </Button>
              <Button 
                onClick={() => {
                  setIsAddingBottle(true);
                  setNewBottle({
                    state: 'Còn hạn',
                    ngaynhap: format(new Date(), 'dd/MM/yyyy', { locale: vi }),
                    initial_amount: undefined,
                    unit: '',
                  });
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Thêm chai mới
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Main data table */}
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky top-0 bg-background z-10 font-bold">Tên</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10 font-bold">Mã</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">Ngày nhập</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">Quy cách</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">Xuất xứ</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">Số lô</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">Hàm lượng</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">HD</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">Số lượng ban đầu</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">Còn lại</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">Chai số</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">Ngày mở</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">Người mở</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">Mã QR</TableHead>
                  <TableHead className="sticky top-0 bg-background z-10">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBottles.length > 0 ? (
                  filteredBottles.map((bottle) => (
                    <TableRow key={bottle.id}>
                      <TableCell className="sticky left-0 bg-background font-medium">{bottle.name}</TableCell>
                      <TableCell className="sticky left-[120px] bg-background font-medium">{bottle.code}</TableCell>
                      <TableCell>{bottle.ngaynhap || '-'}</TableCell>
                      <TableCell>{bottle.quycach || '-'}</TableCell>
                      <TableCell>{bottle.xuatxu || '-'}</TableCell>
                      <TableCell>{bottle.solo || '-'}</TableCell>
                      <TableCell>{bottle.hamluong || '-'}</TableCell>
                      <TableCell>{bottle.hansd || '-'}</TableCell>
                      <TableCell>
                        {bottle.initial_amount !== undefined ? 
                          `${bottle.initial_amount} ${bottle.unit || ''}` : 
                          '-'}
                      </TableCell>
                      <TableCell>
                        {bottle.remaining_amount !== undefined ? 
                          `${bottle.remaining_amount} ${bottle.unit || ''}` : 
                          (bottle.initial_amount !== undefined ? `${bottle.initial_amount} ${bottle.unit || ''}` : '-')}
                      </TableCell>
                      <TableCell>{bottle.chaiso}</TableCell>
                      <TableCell>{bottle.ngaymo || '-'}</TableCell>
                      <TableCell>{bottle.nguoimo || '-'}</TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <span className="mr-2">HC_{bottle.name}-{bottle.chaiso}</span>
                          <Button variant="ghost" size="icon" onClick={() => handleShowQRCode(bottle)}>
                            <QrCode className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => {
                              setSelectedBottle(bottle);
                              setIsEditingBottle(false);
                              setShowUsageHistory(false);
                            }}
                            title="Xem chi tiết"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => {
                              setSelectedBottle(bottle);
                              setIsEditingBottle(true);
                              setShowUsageHistory(false);
                            }}
                            title="Chỉnh sửa"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => {
                              setSelectedBottle(bottle);
                              setShowUsageHistory(true);
                            }}
                            title="Lịch sử sử dụng"
                          >
                            <History className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => {
                              setSelectedBottle(bottle);
                              // Reset usage form
                              setUsageForm({
                                request_id: '',
                                usage_date: format(new Date(), 'yyyy-MM-dd'),
                                used_by: '',
                                amount: '',
                                purpose: '',
                              });
                              setShowRecordUsage(true);
                            }}
                            title="Ghi nhận sử dụng"
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => {
                              setSelectedBottle(bottle);
                              setIsDuplicatingBottle(true);
                              // Pre-fill with current bottle data
                              // Tìm số chai tiếp theo cho hóa chất này
                              const sameNameBottles = chemicalBottles.filter(b => b.name === bottle.name);
                              const nextBottleNumber = Math.max(...sameNameBottles.map(b => parseInt(b.chaiso) || 0)) + 1;
                              
                              setNewBottle({
                                name: bottle.name,
                                code: bottle.code,
                                ngaynhap: format(new Date(), 'dd/MM/yyyy', { locale: vi }),
                                quycach: bottle.quycach,
                                xuatxu: bottle.xuatxu,
                                solo: bottle.solo,
                                hamluong: bottle.hamluong,
                                hansd: bottle.hansd,
                                nguoigiaohang: bottle.nguoigiaohang,
                                nguoinhan: bottle.nguoinhan,
                                chaiso: nextBottleNumber.toString()
                              });
                            }}
                            title="Sao chép"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => {
                              setSelectedBottle(bottle);
                              setShowDeleteConfirm(true);
                            }}
                            title="Xóa"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={15} className="text-center py-10">
                      <AlertTriangle className="mx-auto h-8 w-8 mb-2" />
                      <p>Không tìm thấy chai hóa chất nào</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      {/* QR Code Dialog */}
      <Dialog open={showQRCode} onOpenChange={setShowQRCode}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Mã QR: {qrCodeTitle}</DialogTitle>
            <DialogDescription>
              Quét mã QR để xem thông tin chi tiết về chai hóa chất
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center p-6">
            <div className="bg-white p-4 rounded-md">
              <QRCodeCanvas value={qrCodeValue} size={200} />
            </div>
          </div>
          <div className="text-center mb-4">
            <p className="font-medium">Giá trị: {qrCodeValue}</p>
          </div>
          <DialogFooter className="sm:justify-center">
            <Button type="button" variant="secondary" onClick={() => setShowQRCode(false)}>
              Đóng
            </Button>
            <Button type="button">
              <Download className="h-4 w-4 mr-2" />
              Tải xuống
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* View/Edit Bottle Dialog */}
      <Dialog open={selectedBottle !== null && !showUsageHistory && !isDuplicatingBottle && !showDeleteConfirm} 
             onOpenChange={(open) => {
               if (!open) setSelectedBottle(null);
               setIsEditingBottle(false);
             }}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{isEditingBottle ? "Chỉnh sửa thông tin chai hóa chất" : "Thông tin chi tiết chai hóa chất"}</DialogTitle>
            <DialogDescription>
              {isEditingBottle 
               ? "Chỉnh sửa thông tin chi tiết về chai hóa chất" 
               : "Xem thông tin chi tiết về chai hóa chất"}
            </DialogDescription>
          </DialogHeader>
          
          {selectedBottle && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4 overflow-y-auto max-h-[60vh] pr-2">
              <div className="space-y-2">
                <Label htmlFor="name">Tên hóa chất</Label>
                <Input 
                  id="name" 
                  value={selectedBottle.name} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, name: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="code">Mã hóa chất</Label>
                <Input 
                  id="code" 
                  value={selectedBottle.code} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, code: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="ngaynhap">Ngày nhập</Label>
                <Input 
                  id="ngaynhap" 
                  value={selectedBottle.ngaynhap || ''} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, ngaynhap: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="quycach">Quy cách</Label>
                <Input 
                  id="quycach" 
                  value={selectedBottle.quycach || ''} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, quycach: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="xuatxu">Xuất xứ</Label>
                <Input 
                  id="xuatxu" 
                  value={selectedBottle.xuatxu || ''} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, xuatxu: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="solo">Số lô</Label>
                <Input 
                  id="solo" 
                  value={selectedBottle.solo || ''} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, solo: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="hamluong">Hàm lượng</Label>
                <Input 
                  id="hamluong" 
                  value={selectedBottle.hamluong || ''} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, hamluong: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="hansd">Hạn sử dụng</Label>
                <Input 
                  id="hansd" 
                  value={selectedBottle.hansd || ''} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, hansd: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="initial_amount">Số lượng ban đầu</Label>
                <div className="flex gap-2">
                  <Input 
                    id="initial_amount" 
                    type="number" 
                    value={selectedBottle.initial_amount?.toString() || ''} 
                    readOnly={!isEditingBottle}
                    onChange={(e) => setSelectedBottle({...selectedBottle, initial_amount: parseFloat(e.target.value)})}
                  />
                  <Select 
                    disabled={!isEditingBottle}
                    value={selectedBottle.unit || ''}
                    onValueChange={(value) => setSelectedBottle({...selectedBottle, unit: value})}
                  >
                    <SelectTrigger id="unit" className="w-28">
                      <SelectValue placeholder="Đơn vị" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ml">ml</SelectItem>
                      <SelectItem value="l">l</SelectItem>
                      <SelectItem value="g">g</SelectItem>
                      <SelectItem value="kg">kg</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="remaining_amount">Số lượng còn lại</Label>
                <Input 
                  id="remaining_amount" 
                  type="number" 
                  value={selectedBottle.remaining_amount?.toString() || ''} 
                  readOnly
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="nguoigiaohang">Người giao hàng</Label>
                <Input 
                  id="nguoigiaohang" 
                  value={selectedBottle.nguoigiaohang || ''} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, nguoigiaohang: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="nguoinhan">Người nhận</Label>
                <Input 
                  id="nguoinhan" 
                  value={selectedBottle.nguoinhan || ''} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, nguoinhan: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="chaiso">Chai số</Label>
                <Input 
                  id="chaiso" 
                  value={selectedBottle.chaiso} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, chaiso: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="ngaymo">Ngày mở</Label>
                <Input 
                  id="ngaymo" 
                  value={selectedBottle.ngaymo || ''} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, ngaymo: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="nguoimo">Người mở</Label>
                <Input 
                  id="nguoimo" 
                  value={selectedBottle.nguoimo || ''} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, nguoimo: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="state">Trạng thái</Label>
                <Select 
                  disabled={!isEditingBottle} 
                  value={selectedBottle.state || 'Còn hạn'}
                  onValueChange={(value) => setSelectedBottle({...selectedBottle, state: value})}
                >
                  <SelectTrigger id="state">
                    <SelectValue placeholder="Chọn trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Còn hạn">Còn hạn</SelectItem>
                    <SelectItem value="Hết hạn">Hết hạn</SelectItem>
                    <SelectItem value="Đã hết">Đã hết</SelectItem>
                    <SelectItem value="Đã hủy">Đã hủy</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="col-span-1 md:col-span-2 space-y-2">
                <Label htmlFor="note">Ghi chú</Label>
                <Textarea 
                  id="note" 
                  rows={3}
                  value={selectedBottle.note || ''} 
                  readOnly={!isEditingBottle}
                  onChange={(e) => setSelectedBottle({...selectedBottle, note: e.target.value})}
                  placeholder={isEditingBottle ? "Nhập ghi chú về chai hóa chất..." : "Không có ghi chú"}
                />
              </div>
            </div>
          )}
          
          <DialogFooter className="gap-2">
            {isEditingBottle ? (
              <>
                <Button variant="outline" onClick={() => setIsEditingBottle(false)}>
                  Hủy
                </Button>
                <Button onClick={() => {
                  updateBottleMutation.mutate(selectedBottle);
                  setIsEditingBottle(false);
                }}>
                  <Save className="h-4 w-4 mr-2" />
                  Lưu thay đổi
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setSelectedBottle(null)}>
                  Đóng
                </Button>
                <Button onClick={() => setIsEditingBottle(true)}>
                  <Edit className="h-4 w-4 mr-2" />
                  Chỉnh sửa
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Usage History Dialog */}
      <Dialog open={showUsageHistory} 
             onOpenChange={(open) => {
               if (!open) {
                 setShowUsageHistory(false);
                 setSelectedBottle(null);
               }
             }}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Lịch sử sử dụng chai hóa chất</DialogTitle>
            <DialogDescription>
              {selectedBottle && `Chi tiết sử dụng của ${selectedBottle.name} (Chai ${selectedBottle.chaiso})`}
            </DialogDescription>
          </DialogHeader>
          
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã yêu cầu</TableHead>
                  <TableHead>Ngày sử dụng</TableHead>
                  <TableHead>Người sử dụng</TableHead>
                  <TableHead>Lượng sử dụng</TableHead>
                  <TableHead>Mục đích</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usageHistory.usages.length > 0 ? (
                  usageHistory.usages.map((usage) => (
                    <TableRow key={usage.id}>
                      <TableCell className="font-medium">{usage.requestId}</TableCell>
                      <TableCell>{usage.date}</TableCell>
                      <TableCell>{usage.usedBy}</TableCell>
                      <TableCell>{usage.amount}</TableCell>
                      <TableCell>{usage.purpose}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-6">
                      <p>Chưa có lịch sử sử dụng nào</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowUsageHistory(false);
              setSelectedBottle(null);
            }}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Record Usage Dialog */}
      <Dialog open={showRecordUsage} 
             onOpenChange={(open) => {
               if (!open) {
                 setShowRecordUsage(false);
                 setSelectedBottle(null);
               }
             }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ghi nhận sử dụng</DialogTitle>
            <DialogDescription>
              {selectedBottle && `Ghi nhận sử dụng cho chai ${selectedBottle.name} (Chai số ${selectedBottle.chaiso})`}
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={(e) => {
            e.preventDefault();
            if (selectedBottle) {
              // Sử dụng mutation
              recordUsageMutation.mutate({
                bottleId: selectedBottle.id,
                usageData: {
                  request_id: usageForm.request_id,
                  date: usageForm.usage_date,
                  used_by: usageForm.used_by,
                  amount: usageForm.amount,
                  purpose: usageForm.purpose
                },
                bottleDetails: selectedBottle // Thêm chi tiết chai để cập nhật số lượng còn lại
              });
              
              // Thêm vào danh sách sử dụng (mô phỏng)
              const newUsage = {
                id: usageHistory.usages.length + 1,
                requestId: usageForm.request_id,
                date: usageForm.usage_date.split('-').reverse().join('/'), // Convert yyyy-mm-dd to dd/mm/yyyy
                usedBy: usageForm.used_by,
                amount: usageForm.amount,
                purpose: usageForm.purpose,
              };
              
              usageHistory.usages.unshift(newUsage);
              
              setShowRecordUsage(false);
              setSelectedBottle(null);
            }
          }}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="request_id">Mã yêu cầu <span className="text-red-500">*</span></Label>
                <Input 
                  id="request_id" 
                  value={usageForm.request_id}
                  onChange={(e) => setUsageForm({...usageForm, request_id: e.target.value})}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="usage_date">Ngày sử dụng <span className="text-red-500">*</span></Label>
                <Input 
                  id="usage_date" 
                  type="date"
                  value={usageForm.usage_date}
                  onChange={(e) => setUsageForm({...usageForm, usage_date: e.target.value})}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="used_by">Người sử dụng <span className="text-red-500">*</span></Label>
                <Input 
                  id="used_by"
                  value={usageForm.used_by}
                  onChange={(e) => setUsageForm({...usageForm, used_by: e.target.value})}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="amount">Lượng sử dụng <span className="text-red-500">*</span></Label>
                <div className="flex gap-2 items-center">
                  <Input 
                    id="amount"
                    value={usageForm.amount}
                    onChange={(e) => setUsageForm({...usageForm, amount: e.target.value})}
                    placeholder={`VD: 10${selectedBottle?.unit ? selectedBottle.unit : ''}`}
                    required
                  />
                  {selectedBottle?.unit && (
                    <span className="text-sm text-muted-foreground">{selectedBottle.unit}</span>
                  )}
                </div>
                {selectedBottle?.initial_amount !== undefined && selectedBottle?.remaining_amount !== undefined && (
                  <div className="mt-1 text-sm">
                    <span className="font-medium">Số lượng ban đầu:</span> {selectedBottle.initial_amount} {selectedBottle.unit || ''}
                    <br />
                    <span className="font-medium">Số lượng còn lại:</span> {selectedBottle.remaining_amount} {selectedBottle.unit || ''}
                  </div>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="purpose">Mục đích sử dụng</Label>
                <Textarea 
                  id="purpose"
                  value={usageForm.purpose}
                  onChange={(e) => setUsageForm({...usageForm, purpose: e.target.value})}
                  placeholder="Nhập mục đích sử dụng..."
                  rows={3}
                />
              </div>
            </div>
            
            <DialogFooter className="gap-2">
              <Button variant="outline" type="button" onClick={() => {
                setShowRecordUsage(false);
                setSelectedBottle(null);
              }}>
                Hủy
              </Button>
              <Button type="submit">
                <Save className="h-4 w-4 mr-2" />
                Lưu thông tin
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      {/* Duplicate Bottle Dialog */}
      <Dialog open={isDuplicatingBottle} 
             onOpenChange={(open) => {
               if (!open) {
                 setIsDuplicatingBottle(false);
                 setSelectedBottle(null);
                 setNewBottle({});
               }
             }}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Sao chép chai hóa chất</DialogTitle>
            <DialogDescription>
              Tạo mới chai hóa chất dựa trên thông tin có sẵn
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4 overflow-y-auto max-h-[60vh] pr-2">
            <div className="space-y-2">
              <Label htmlFor="dup-name">Tên hóa chất</Label>
              <Input 
                id="dup-name" 
                value={newBottle.name || ''} 
                onChange={(e) => setNewBottle({...newBottle, name: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-code">Mã hóa chất</Label>
              <Input 
                id="dup-code" 
                value={newBottle.code || ''} 
                onChange={(e) => setNewBottle({...newBottle, code: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-ngaynhap">Ngày nhập</Label>
              <Input 
                id="dup-ngaynhap" 
                value={newBottle.ngaynhap || ''} 
                onChange={(e) => setNewBottle({...newBottle, ngaynhap: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-quycach">Quy cách</Label>
              <Input 
                id="dup-quycach" 
                value={newBottle.quycach || ''} 
                onChange={(e) => setNewBottle({...newBottle, quycach: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-xuatxu">Xuất xứ</Label>
              <Input 
                id="dup-xuatxu" 
                value={newBottle.xuatxu || ''} 
                onChange={(e) => setNewBottle({...newBottle, xuatxu: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-solo">Số lô</Label>
              <Input 
                id="dup-solo" 
                value={newBottle.solo || ''} 
                onChange={(e) => setNewBottle({...newBottle, solo: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-hamluong">Hàm lượng</Label>
              <Input 
                id="dup-hamluong" 
                value={newBottle.hamluong || ''} 
                onChange={(e) => setNewBottle({...newBottle, hamluong: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-hansd">Hạn sử dụng</Label>
              <Input 
                id="dup-hansd" 
                value={newBottle.hansd || ''} 
                onChange={(e) => setNewBottle({...newBottle, hansd: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-nguoigiaohang">Người giao hàng</Label>
              <Input 
                id="dup-nguoigiaohang" 
                value={newBottle.nguoigiaohang || ''} 
                onChange={(e) => setNewBottle({...newBottle, nguoigiaohang: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-nguoinhan">Người nhận</Label>
              <Input 
                id="dup-nguoinhan" 
                value={newBottle.nguoinhan || ''} 
                onChange={(e) => setNewBottle({...newBottle, nguoinhan: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-chaiso">Chai số <span className="text-destructive">*</span></Label>
              <Input 
                id="dup-chaiso" 
                value={newBottle.chaiso || ''} 
                onChange={(e) => setNewBottle({...newBottle, chaiso: e.target.value})}
                placeholder="Nhập số chai mới"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-ngaymo">Ngày mở</Label>
              <Input 
                id="dup-ngaymo" 
                value={newBottle.ngaymo || ''} 
                onChange={(e) => setNewBottle({...newBottle, ngaymo: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-nguoimo">Người mở</Label>
              <Input 
                id="dup-nguoimo" 
                value={newBottle.nguoimo || ''} 
                onChange={(e) => setNewBottle({...newBottle, nguoimo: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dup-state">Trạng thái</Label>
              <Select 
                value={newBottle.state || 'Còn hạn'}
                onValueChange={(value) => setNewBottle({...newBottle, state: value})}
              >
                <SelectTrigger id="dup-state">
                  <SelectValue placeholder="Chọn trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Còn hạn">Còn hạn</SelectItem>
                  <SelectItem value="Hết hạn">Hết hạn</SelectItem>
                  <SelectItem value="Đã hết">Đã hết</SelectItem>
                  <SelectItem value="Đã hủy">Đã hủy</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dup-initial-amount">Số lượng ban đầu</Label>
              <div className="flex gap-2">
                <Input 
                  id="dup-initial-amount" 
                  type="number" 
                  value={newBottle.initial_amount?.toString() || ''} 
                  onChange={(e) => setNewBottle({...newBottle, initial_amount: parseFloat(e.target.value)})}
                  placeholder="Nhập số lượng"
                />
                <Select 
                  value={newBottle.unit || ''}
                  onValueChange={(value) => setNewBottle({...newBottle, unit: value})}
                >
                  <SelectTrigger id="dup-unit" className="w-28">
                    <SelectValue placeholder="Đơn vị" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ml">ml</SelectItem>
                    <SelectItem value="l">l</SelectItem>
                    <SelectItem value="g">g</SelectItem>
                    <SelectItem value="kg">kg</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => {
              setIsDuplicatingBottle(false);
              setSelectedBottle(null);
              setNewBottle({});
            }}>
              Hủy
            </Button>
            <Button onClick={() => {
              if (selectedBottle && newBottle.chemical_id === undefined) {
                setNewBottle({...newBottle, chemical_id: selectedBottle.chemical_id});
              }
              
              // Thêm chai mới
              if (selectedBottle && newBottle.chemical_id) {
                addBottleMutation.mutate({
                  chemical_id: newBottle.chemical_id as number,
                  bottleData: newBottle
                });
                setIsDuplicatingBottle(false);
                setSelectedBottle(null);
                setNewBottle({});
              }
            }}>
              <Save className="h-4 w-4 mr-2" />
              Tạo mới
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Add Chemical Dialog */}
      <Dialog open={isAddingChemical} 
             onOpenChange={(open) => {
               if (!open) {
                 setIsAddingChemical(false);
                 setNewChemical({});
               }
             }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Thêm hóa chất mới</DialogTitle>
            <DialogDescription>
              Nhập thông tin chi tiết của hóa chất mới để thêm vào hệ thống
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Tên hóa chất <span className="text-red-500">*</span></Label>
              <Input 
                id="name" 
                value={newChemical.name || ''} 
                onChange={(e) => setNewChemical({...newChemical, name: e.target.value})}
                placeholder="Nhập tên hóa chất"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="code">Mã hóa chất <span className="text-red-500">*</span></Label>
              <Input 
                id="code" 
                value={newChemical.code || ''} 
                onChange={(e) => setNewChemical({...newChemical, code: e.target.value})}
                placeholder="Nhập mã hóa chất"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="specification">Quy cách</Label>
              <Input 
                id="specification" 
                value={newChemical.specification || ''} 
                onChange={(e) => setNewChemical({...newChemical, specification: e.target.value})}
                placeholder="Ví dụ: Chai 500ml, lọ 1l,..."
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="origin">Xuất xứ</Label>
              <Input 
                id="origin" 
                value={newChemical.origin || ''} 
                onChange={(e) => setNewChemical({...newChemical, origin: e.target.value})}
                placeholder="Ví dụ: Merck, Việt Nam,..."
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="concentration">Hàm lượng</Label>
              <Input 
                id="concentration" 
                value={newChemical.concentration || ''} 
                onChange={(e) => setNewChemical({...newChemical, concentration: e.target.value})}
                placeholder="Ví dụ: 99.5%, 0.1M,..."
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="status">Trạng thái</Label>
              <Select 
                value={newChemical.status || 'Còn hàng'}
                onValueChange={(value) => setNewChemical({...newChemical, status: value})}
              >
                <SelectTrigger id="status">
                  <SelectValue placeholder="Chọn trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Còn hàng">Còn hàng</SelectItem>
                  <SelectItem value="Hết hàng">Hết hàng</SelectItem>
                  <SelectItem value="Đang đặt">Đang đặt</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsAddingChemical(false);
              setNewChemical({});
            }}>
              Hủy
            </Button>
            <Button onClick={() => {
              if (newChemical.name && newChemical.code) {
                addChemicalMutation.mutate(newChemical);
                setIsAddingChemical(false);
                setNewChemical({});
              } else {
                toast({
                  title: "Thông tin không đầy đủ",
                  description: "Vui lòng nhập đầy đủ các thông tin bắt buộc",
                  variant: "destructive",
                });
              }
            }}>
              <Save className="h-4 w-4 mr-2" />
              Lưu hóa chất
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} 
             onOpenChange={(open) => {
               if (!open) {
                 setShowDeleteConfirm(false);
                 setSelectedBottle(null);
               }
             }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Xác nhận xóa</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa chai hóa chất này? Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          
          {selectedBottle && (
            <div className="py-4">
              <p className="font-medium">Thông tin chai sẽ bị xóa:</p>
              <div className="mt-2 p-3 bg-muted rounded-md">
                <p><strong>Tên:</strong> {selectedBottle.name}</p>
                <p><strong>Mã:</strong> {selectedBottle.code}</p>
                <p><strong>Chai số:</strong> {selectedBottle.chaiso}</p>
                <p><strong>Xuất xứ:</strong> {selectedBottle.xuatxu}</p>
              </div>
            </div>
          )}
          
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => {
              setShowDeleteConfirm(false);
              setSelectedBottle(null);
            }}>
              Hủy
            </Button>
            <Button variant="destructive" onClick={() => {
              if (selectedBottle) {
                deleteBottleMutation.mutate(selectedBottle.id);
                setShowDeleteConfirm(false);
                setSelectedBottle(null);
              }
            }}>
              <Trash2 className="h-4 w-4 mr-2" />
              Xác nhận xóa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </MainLayout>
  );
}