import React, { useState, useEffect } from "react";
import { Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  ChevronLeft, Edit, Search, Filter, FileText, 
  AlertCircle, AlertTriangle, Download, QrCode, Eye, X,
  Trash2, Copy, Save, Clock, List, History, Plus, RotateCcw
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
import { ScrollArea } from "@/components/ui/scroll-area";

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
  note?: string;         // Ghi chú
};

// Define type for bottle usage history
type BottleUsage = {
  id: number;
  bottleId: number;
  requestId: string;
  date: string;
  usedBy: string;
  amount: string;
  purpose: string;
};

export default function ChemicalBottlesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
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
  const [bottleToDelete, setBottleToDelete] = useState<number | null>(null);
  const [usageForm, setUsageForm] = useState({
    request_id: '',
    usage_date: format(new Date(), 'yyyy-MM-dd'),
    used_by: '',
    amount: '',
    purpose: ''
  });
  
  // Fetch chemical bottles
  const { data: bottles = [], isLoading, error, refetch } = useQuery({
    queryKey: ['/api/chemical-bottles'],
    queryFn: async () => {
      const response = await apiRequest('/api/chemical-bottles', { method: 'GET' });
      return response as ChemicalBottle[];
    }
  });
  
  // Mutations
  const createBottleMutation = useMutation({
    mutationFn: async (bottleData: Partial<ChemicalBottle>) => {
      return await apiRequest('/api/chemical-bottles', {
        method: 'POST',
        data: bottleData
      });
    },
    onSuccess: () => {
      toast({
        title: "Thêm thành công",
        description: "Chai hóa chất đã được thêm vào hệ thống.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/chemical-bottles'] });
      setIsAddingBottle(false);
      setNewBottle({});
    },
    onError: (error) => {
      console.error("Error creating bottle:", error);
      toast({
        title: "Lỗi",
        description: "Không thể thêm chai hóa chất. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  });
  
  const updateBottleMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<ChemicalBottle> }) => {
      return await apiRequest(`/api/chemical-bottles/${id}`, {
        method: 'PUT',
        data
      });
    },
    onSuccess: () => {
      toast({
        title: "Cập nhật thành công",
        description: "Thông tin chai hóa chất đã được cập nhật.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/chemical-bottles'] });
      setIsEditingBottle(false);
      setSelectedBottle(null);
    },
    onError: (error) => {
      console.error("Error updating bottle:", error);
      toast({
        title: "Lỗi",
        description: "Không thể cập nhật chai hóa chất. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  });
  
  const deleteBottleMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/chemical-bottles/${id}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      toast({
        title: "Xóa thành công",
        description: "Chai hóa chất đã được xóa khỏi hệ thống.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/chemical-bottles'] });
      setShowDeleteConfirm(false);
      setBottleToDelete(null);
    },
    onError: (error) => {
      console.error("Error deleting bottle:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa chai hóa chất. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  });
  
  // Fetch bottle usage history
  const { data: usageHistory, isLoading: isLoadingUsage } = useQuery({
    queryKey: ['/api/chemical-bottles', selectedBottle?.id, 'usage'],
    enabled: showUsageHistory && selectedBottle !== null,
    queryFn: async () => {
      if (!selectedBottle) return { bottleId: 0, usages: [] };
      
      const response = await apiRequest(`/api/chemical-bottles/${selectedBottle.id}/usage`, { method: 'GET' });
      return response as {
        bottleId: number;
        usages: BottleUsage[];
      };
    }
  });
  
  // Mutation for recording bottle usage
  const recordUsageMutation = useMutation({
    mutationFn: async (data: { bottleId: number, usageData: any }) => {
      return await apiRequest(`/api/chemical-bottles/${data.bottleId}/usage`, {
        method: 'POST',
        data: data.usageData
      });
    },
    onSuccess: () => {
      toast({
        title: "Ghi nhận sử dụng thành công",
        description: "Lịch sử sử dụng chai hóa chất đã được cập nhật.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/chemical-bottles', selectedBottle?.id, 'usage'] });
      setShowRecordUsage(false);
      setUsageForm({
        request_id: '',
        usage_date: format(new Date(), 'yyyy-MM-dd'),
        used_by: '',
        amount: '',
        purpose: ''
      });
    },
    onError: (error) => {
      console.error("Error recording bottle usage:", error);
      toast({
        title: "Lỗi",
        description: "Không thể ghi nhận sử dụng chai hóa chất. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  });
  
  // Filter bottles based on search term
  const filteredBottles = bottles.filter(bottle => {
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
  
  // Handle form submission for adding/editing
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isAddingBottle || isDuplicatingBottle) {
      createBottleMutation.mutate(newBottle);
    } else if (isEditingBottle && selectedBottle) {
      updateBottleMutation.mutate({ id: selectedBottle.id, data: newBottle });
    }
  };
  
  // Get next bottle number when adding a new bottle
  const getNextBottleNumber = (chemicalName: string) => {
    if (!chemicalName) return "";
    
    const sameNameBottles = bottles.filter(b => b.name.toLowerCase() === chemicalName.toLowerCase());
    
    if (sameNameBottles.length === 0) return "1";
    
    // Find highest bottle number and add 1
    const nextNumber = Math.max(...sameNameBottles.map(b => parseInt(b.chaiso) || 0)) + 1;
    return nextNumber.toString();
  };
  
  // Handle input change for the form
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // If changing the chemical name in add mode, try to suggest the next bottle number
    if (name === 'name' && (isAddingBottle || isDuplicatingBottle)) {
      const nextNumber = getNextBottleNumber(value);
      setNewBottle(prev => ({
        ...prev,
        [name]: value,
        chaiso: nextNumber
      }));
    } else {
      setNewBottle(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  return (
    <MainLayout title="Quản lý chai hóa chất">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center mb-6">
          <Link href="/inventory">
            <Button variant="outline" size="sm" className="mr-4">
              <ChevronLeft className="h-4 w-4 mr-1" /> Quay lại
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Quản lý hóa chất</h1>
            <p className="text-muted-foreground">Danh sách và thông tin chi tiết về các chai hóa chất trong hệ thống</p>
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
              <CardDescription>
                {isLoading ? "Đang tải..." : `Tìm thấy ${filteredBottles.length} chai`}
              </CardDescription>
            </div>
            <Button 
              onClick={() => {
                setIsAddingBottle(true);
                setNewBottle({
                  state: 'Còn hạn',
                  ngaynhap: format(new Date(), 'dd/MM/yyyy', { locale: vi }),
                });
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Thêm chai mới
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-8 text-center">
              <div className="animate-spin mb-4 mx-auto w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
              <p>Đang tải dữ liệu...</p>
            </div>
          ) : error ? (
            <div className="py-8 text-center text-red-500">
              <AlertCircle className="mx-auto h-8 w-8 mb-2" />
              <p>Có lỗi xảy ra khi tải dữ liệu.</p>
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-2"
                onClick={() => refetch()}
              >
                <RotateCcw className="h-4 w-4 mr-2" /> Thử lại
              </Button>
            </div>
          ) : (
            /* Main data table */
            <div className="rounded-md border overflow-x-auto max-h-[70vh]">
              <Table>
                <TableHeader className="sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="sticky top-0 left-0 bg-background z-20 font-bold whitespace-nowrap">Tên</TableHead>
                    <TableHead className="sticky top-0 left-[120px] bg-background z-20 font-bold whitespace-nowrap">Mã</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">Ngày nhập</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">Quy cách</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">Xuất xứ</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">Số lô</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">Hàm lượng</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">HD</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">Người giao hàng</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">Người nhận</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">Chai số</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">Ngày mở</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">Người mở</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">Trạng thái</TableHead>
                    <TableHead className="sticky top-0 bg-background z-10 whitespace-nowrap">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBottles.length > 0 ? (
                    filteredBottles.map((bottle) => (
                      <TableRow key={bottle.id}>
                        <TableCell className="sticky left-0 bg-background font-medium whitespace-nowrap">{bottle.name}</TableCell>
                        <TableCell className="sticky left-[120px] bg-background font-medium whitespace-nowrap">{bottle.code}</TableCell>
                        <TableCell className="whitespace-nowrap">{formatDate(bottle.ngaynhap || '')}</TableCell>
                        <TableCell className="whitespace-nowrap">{bottle.quycach || '-'}</TableCell>
                        <TableCell className="whitespace-nowrap">{bottle.xuatxu || '-'}</TableCell>
                        <TableCell className="whitespace-nowrap">{bottle.solo || '-'}</TableCell>
                        <TableCell className="whitespace-nowrap">{bottle.hamluong || '-'}</TableCell>
                        <TableCell className="whitespace-nowrap">{formatDate(bottle.hansd || '')}</TableCell>
                        <TableCell className="whitespace-nowrap">{bottle.nguoigiaohang || '-'}</TableCell>
                        <TableCell className="whitespace-nowrap">{bottle.nguoinhan || '-'}</TableCell>
                        <TableCell className="whitespace-nowrap">{bottle.chaiso}</TableCell>
                        <TableCell className="whitespace-nowrap">{formatDate(bottle.ngaymo || '')}</TableCell>
                        <TableCell className="whitespace-nowrap">{bottle.nguoimo || '-'}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span 
                            className={`px-2 py-1 rounded-full text-xs ${
                              bottle.state === 'Còn hạn' 
                                ? 'bg-green-100 text-green-800' 
                                : bottle.state === 'Hết hạn' 
                                  ? 'bg-red-100 text-red-800' 
                                  : 'bg-yellow-100 text-yellow-800'
                            }`}
                          >
                            {bottle.state || 'Còn hạn'}
                          </span>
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
                                setNewBottle(bottle);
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
                                setIsDuplicatingBottle(true);
                                // Pre-fill with current bottle data
                                // Tìm số chai tiếp theo cho hóa chất này
                                const sameNameBottles = bottles.filter(b => b.name === bottle.name);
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
                                  chaiso: nextBottleNumber.toString(),
                                  state: 'Còn hạn'
                                });
                              }}
                              title="Tạo bản sao"
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => {
                                setShowDeleteConfirm(true);
                                setBottleToDelete(bottle.id);
                              }}
                              title="Xóa"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => handleShowQRCode(bottle)}
                              title="Xem mã QR"
                            >
                              <QrCode className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => {
                                setSelectedBottle(bottle);
                                setShowRecordUsage(true);
                                setUsageForm({
                                  ...usageForm,
                                  usage_date: format(new Date(), 'yyyy-MM-dd')
                                });
                              }}
                              title="Ghi nhận sử dụng"
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={15} className="text-center py-8">
                        {searchTerm ? (
                          <div className="text-muted-foreground">
                            <AlertCircle className="h-6 w-6 mx-auto mb-2" />
                            <p>Không tìm thấy chai hóa chất nào phù hợp với từ khóa "{searchTerm}".</p>
                          </div>
                        ) : (
                          <div className="text-muted-foreground">
                            <AlertCircle className="h-6 w-6 mx-auto mb-2" />
                            <p>Chưa có chai hóa chất nào. Hãy thêm chai mới để bắt đầu.</p>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* QR Code Modal */}
      <Dialog open={showQRCode} onOpenChange={setShowQRCode}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mã QR cho {qrCodeTitle}</DialogTitle>
            <DialogDescription>
              Quét mã QR này để xem thông tin chi tiết về chai hóa chất
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-4">
            <div className="p-4 bg-white rounded">
              <QRCodeCanvas value={qrCodeValue} size={200} />
            </div>
          </div>
          <div className="text-center mb-2">
            <p className="font-mono text-sm">{qrCodeValue}</p>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowQRCode(false)}>Đóng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Bottle Details Modal */}
      {selectedBottle && !isEditingBottle && !showUsageHistory && (
        <Dialog open={selectedBottle !== null} onOpenChange={() => setSelectedBottle(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Chi tiết chai hóa chất</DialogTitle>
              <DialogDescription>
                Thông tin chi tiết về chai hóa chất {selectedBottle.name} - {selectedBottle.code} (Chai số {selectedBottle.chaiso})
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div>
                <Label className="text-xs text-muted-foreground">Tên hóa chất</Label>
                <p className="font-medium">{selectedBottle.name}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Mã</Label>
                <p className="font-medium">{selectedBottle.code}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Chai số</Label>
                <p className="font-medium">{selectedBottle.chaiso}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Ngày nhập</Label>
                <p className="font-medium">{formatDate(selectedBottle.ngaynhap || '')}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Quy cách</Label>
                <p className="font-medium">{selectedBottle.quycach || '-'}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Xuất xứ</Label>
                <p className="font-medium">{selectedBottle.xuatxu || '-'}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Số lô</Label>
                <p className="font-medium">{selectedBottle.solo || '-'}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Hàm lượng</Label>
                <p className="font-medium">{selectedBottle.hamluong || '-'}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Hạn sử dụng</Label>
                <p className="font-medium">{formatDate(selectedBottle.hansd || '')}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Người giao hàng</Label>
                <p className="font-medium">{selectedBottle.nguoigiaohang || '-'}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Người nhận</Label>
                <p className="font-medium">{selectedBottle.nguoinhan || '-'}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Ngày mở</Label>
                <p className="font-medium">{formatDate(selectedBottle.ngaymo || '')}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Người mở</Label>
                <p className="font-medium">{selectedBottle.nguoimo || '-'}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Trạng thái</Label>
                <p className="font-medium">
                  <span 
                    className={`px-2 py-1 rounded-full text-xs ${
                      selectedBottle.state === 'Còn hạn' 
                        ? 'bg-green-100 text-green-800' 
                        : selectedBottle.state === 'Hết hạn' 
                          ? 'bg-red-100 text-red-800' 
                          : 'bg-yellow-100 text-yellow-800'
                    }`}
                  >
                    {selectedBottle.state || 'Còn hạn'}
                  </span>
                </p>
              </div>
              <div className="col-span-2">
                <Label className="text-xs text-muted-foreground">Ghi chú</Label>
                <p className="font-medium">{selectedBottle.note || '-'}</p>
              </div>
            </div>
            <div className="flex justify-center mb-2">
              <div className="p-3 bg-white rounded">
                <QRCodeCanvas value={generateQRCodeValue(selectedBottle)} size={100} />
              </div>
            </div>
            <DialogFooter className="sm:justify-between">
              <div className="flex gap-2">
                <Button 
                  variant="secondary" 
                  onClick={() => {
                    setIsEditingBottle(true);
                    setNewBottle(selectedBottle);
                  }}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Chỉnh sửa
                </Button>
                <Button 
                  variant="secondary" 
                  onClick={() => {
                    setShowUsageHistory(true);
                  }}
                >
                  <History className="h-4 w-4 mr-2" />
                  Lịch sử sử dụng
                </Button>
              </div>
              <Button onClick={() => setSelectedBottle(null)}>Đóng</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Bottle Modal */}
      {isEditingBottle && selectedBottle && (
        <Dialog open={isEditingBottle} onOpenChange={(open) => {
          if (!open) {
            setIsEditingBottle(false);
            setSelectedBottle(null);
          }
        }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Chỉnh sửa chai hóa chất</DialogTitle>
              <DialogDescription>
                Cập nhật thông tin cho chai hóa chất {selectedBottle.name} - {selectedBottle.code} (Chai số {selectedBottle.chaiso})
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleFormSubmit}>
              <ScrollArea className="max-h-[60vh] pr-4">
                <div className="grid grid-cols-2 gap-4 py-4">
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="name">Tên hóa chất <span className="text-red-500">*</span></Label>
                    <Input 
                      id="name" 
                      name="name" 
                      value={newBottle.name || ''} 
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="code">Mã <span className="text-red-500">*</span></Label>
                    <Input 
                      id="code" 
                      name="code" 
                      value={newBottle.code || ''} 
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="chaiso">Chai số <span className="text-red-500">*</span></Label>
                    <Input 
                      id="chaiso" 
                      name="chaiso" 
                      value={newBottle.chaiso || ''} 
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="ngaynhap">Ngày nhập</Label>
                    <Input 
                      id="ngaynhap" 
                      name="ngaynhap" 
                      value={newBottle.ngaynhap || ''} 
                      onChange={handleInputChange} 
                      placeholder="DD/MM/YYYY"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="quycach">Quy cách</Label>
                    <Input 
                      id="quycach" 
                      name="quycach" 
                      value={newBottle.quycach || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="xuatxu">Xuất xứ</Label>
                    <Input 
                      id="xuatxu" 
                      name="xuatxu" 
                      value={newBottle.xuatxu || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="solo">Số lô</Label>
                    <Input 
                      id="solo" 
                      name="solo" 
                      value={newBottle.solo || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="hamluong">Hàm lượng</Label>
                    <Input 
                      id="hamluong" 
                      name="hamluong" 
                      value={newBottle.hamluong || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="hansd">Hạn sử dụng</Label>
                    <Input 
                      id="hansd" 
                      name="hansd" 
                      value={newBottle.hansd || ''} 
                      onChange={handleInputChange} 
                      placeholder="DD/MM/YYYY"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="nguoigiaohang">Người giao hàng</Label>
                    <Input 
                      id="nguoigiaohang" 
                      name="nguoigiaohang" 
                      value={newBottle.nguoigiaohang || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="nguoinhan">Người nhận</Label>
                    <Input 
                      id="nguoinhan" 
                      name="nguoinhan" 
                      value={newBottle.nguoinhan || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="ngaymo">Ngày mở</Label>
                    <Input 
                      id="ngaymo" 
                      name="ngaymo" 
                      value={newBottle.ngaymo || ''} 
                      onChange={handleInputChange} 
                      placeholder="DD/MM/YYYY"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="nguoimo">Người mở</Label>
                    <Input 
                      id="nguoimo" 
                      name="nguoimo" 
                      value={newBottle.nguoimo || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="state">Trạng thái</Label>
                    <Select 
                      value={newBottle.state || 'Còn hạn'}
                      onValueChange={(value) => setNewBottle({ ...newBottle, state: value })}
                    >
                      <SelectTrigger id="state">
                        <SelectValue placeholder="Chọn trạng thái" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Còn hạn">Còn hạn</SelectItem>
                        <SelectItem value="Cận hạn">Cận hạn</SelectItem>
                        <SelectItem value="Hết hạn">Hết hạn</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label htmlFor="note">Ghi chú</Label>
                    <Textarea 
                      id="note" 
                      name="note" 
                      value={newBottle.note || ''} 
                      onChange={handleInputChange}
                      rows={3}
                    />
                  </div>
                </div>
              </ScrollArea>
              <DialogFooter>
                <Button variant="outline" onClick={() => {
                  setIsEditingBottle(false);
                  setSelectedBottle(null);
                }}>
                  Hủy
                </Button>
                <Button type="submit" disabled={updateBottleMutation.isPending}>
                  {updateBottleMutation.isPending ? (
                    <>
                      <div className="animate-spin mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full"></div>
                      Đang lưu...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Lưu thay đổi
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Add/Duplicate Bottle Modal */}
      {(isAddingBottle || isDuplicatingBottle) && (
        <Dialog open={isAddingBottle || isDuplicatingBottle} onOpenChange={(open) => {
          if (!open) {
            setIsAddingBottle(false);
            setIsDuplicatingBottle(false);
            setNewBottle({});
          }
        }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {isAddingBottle ? "Thêm chai hóa chất mới" : "Tạo bản sao chai hóa chất"}
              </DialogTitle>
              <DialogDescription>
                {isAddingBottle 
                  ? "Nhập thông tin để thêm chai hóa chất mới vào hệ thống" 
                  : `Tạo bản sao từ chai ${selectedBottle?.name} - ${selectedBottle?.code} (Chai số ${selectedBottle?.chaiso})`
                }
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleFormSubmit}>
              <ScrollArea className="max-h-[60vh] pr-4">
                <div className="grid grid-cols-2 gap-4 py-4">
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="name">Tên hóa chất <span className="text-red-500">*</span></Label>
                    <Input 
                      id="name" 
                      name="name" 
                      value={newBottle.name || ''} 
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="code">Mã <span className="text-red-500">*</span></Label>
                    <Input 
                      id="code" 
                      name="code" 
                      value={newBottle.code || ''} 
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="chaiso">Chai số <span className="text-red-500">*</span></Label>
                    <Input 
                      id="chaiso" 
                      name="chaiso" 
                      value={newBottle.chaiso || ''} 
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="ngaynhap">Ngày nhập</Label>
                    <Input 
                      id="ngaynhap" 
                      name="ngaynhap" 
                      value={newBottle.ngaynhap || ''} 
                      onChange={handleInputChange} 
                      placeholder="DD/MM/YYYY"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="quycach">Quy cách</Label>
                    <Input 
                      id="quycach" 
                      name="quycach" 
                      value={newBottle.quycach || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="xuatxu">Xuất xứ</Label>
                    <Input 
                      id="xuatxu" 
                      name="xuatxu" 
                      value={newBottle.xuatxu || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="solo">Số lô</Label>
                    <Input 
                      id="solo" 
                      name="solo" 
                      value={newBottle.solo || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="hamluong">Hàm lượng</Label>
                    <Input 
                      id="hamluong" 
                      name="hamluong" 
                      value={newBottle.hamluong || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="hansd">Hạn sử dụng</Label>
                    <Input 
                      id="hansd" 
                      name="hansd" 
                      value={newBottle.hansd || ''} 
                      onChange={handleInputChange} 
                      placeholder="DD/MM/YYYY"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="nguoigiaohang">Người giao hàng</Label>
                    <Input 
                      id="nguoigiaohang" 
                      name="nguoigiaohang" 
                      value={newBottle.nguoigiaohang || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="nguoinhan">Người nhận</Label>
                    <Input 
                      id="nguoinhan" 
                      name="nguoinhan" 
                      value={newBottle.nguoinhan || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="ngaymo">Ngày mở</Label>
                    <Input 
                      id="ngaymo" 
                      name="ngaymo" 
                      value={newBottle.ngaymo || ''} 
                      onChange={handleInputChange} 
                      placeholder="DD/MM/YYYY"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="nguoimo">Người mở</Label>
                    <Input 
                      id="nguoimo" 
                      name="nguoimo" 
                      value={newBottle.nguoimo || ''} 
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="state">Trạng thái</Label>
                    <Select 
                      value={newBottle.state || 'Còn hạn'}
                      onValueChange={(value) => setNewBottle({ ...newBottle, state: value })}
                    >
                      <SelectTrigger id="state">
                        <SelectValue placeholder="Chọn trạng thái" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Còn hạn">Còn hạn</SelectItem>
                        <SelectItem value="Cận hạn">Cận hạn</SelectItem>
                        <SelectItem value="Hết hạn">Hết hạn</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label htmlFor="note">Ghi chú</Label>
                    <Textarea 
                      id="note" 
                      name="note" 
                      value={newBottle.note || ''} 
                      onChange={handleInputChange}
                      rows={3}
                    />
                  </div>
                </div>
              </ScrollArea>
              <DialogFooter>
                <Button variant="outline" onClick={() => {
                  setIsAddingBottle(false);
                  setIsDuplicatingBottle(false);
                  setNewBottle({});
                }}>
                  Hủy
                </Button>
                <Button type="submit" disabled={createBottleMutation.isPending}>
                  {createBottleMutation.isPending ? (
                    <>
                      <div className="animate-spin mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full"></div>
                      Đang lưu...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      {isAddingBottle ? "Thêm mới" : "Tạo bản sao"}
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xác nhận xóa</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa chai hóa chất này? Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
              Hủy
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => {
                if (bottleToDelete) {
                  deleteBottleMutation.mutate(bottleToDelete);
                }
              }}
              disabled={deleteBottleMutation.isPending}
            >
              {deleteBottleMutation.isPending ? (
                <>
                  <div className="animate-spin mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full"></div>
                  Đang xóa...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Xóa
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Usage Modal */}
      <Dialog open={showRecordUsage} onOpenChange={setShowRecordUsage}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Ghi nhận sử dụng</DialogTitle>
            <DialogDescription>
              {selectedBottle && `Ghi nhận sử dụng cho chai ${selectedBottle.name} - Chai số ${selectedBottle.chaiso}`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => {
            e.preventDefault();
            if (selectedBottle) {
              recordUsageMutation.mutate({
                bottleId: selectedBottle.id,
                usageData: usageForm
              });
            }
          }}>
            <div className="grid gap-4 py-4">
              <div>
                <Label htmlFor="request_id">Mã yêu cầu <span className="text-red-500">*</span></Label>
                <Input 
                  id="request_id" 
                  name="request_id"
                  value={usageForm.request_id}
                  onChange={(e) => setUsageForm({...usageForm, request_id: e.target.value})}
                  required
                />
              </div>
              <div>
                <Label htmlFor="usage_date">Ngày sử dụng <span className="text-red-500">*</span></Label>
                <Input 
                  id="usage_date" 
                  name="usage_date"
                  type="date"
                  value={usageForm.usage_date}
                  onChange={(e) => setUsageForm({...usageForm, usage_date: e.target.value})}
                  required
                />
              </div>
              <div>
                <Label htmlFor="used_by">Người sử dụng <span className="text-red-500">*</span></Label>
                <Input 
                  id="used_by" 
                  name="used_by"
                  value={usageForm.used_by}
                  onChange={(e) => setUsageForm({...usageForm, used_by: e.target.value})}
                  required
                />
              </div>
              <div>
                <Label htmlFor="amount">Lượng sử dụng <span className="text-red-500">*</span></Label>
                <Input 
                  id="amount" 
                  name="amount"
                  value={usageForm.amount}
                  onChange={(e) => setUsageForm({...usageForm, amount: e.target.value})}
                  required
                  placeholder="VD: 10ml, 5g"
                />
              </div>
              <div>
                <Label htmlFor="purpose">Mục đích sử dụng</Label>
                <Textarea 
                  id="purpose" 
                  name="purpose"
                  value={usageForm.purpose}
                  onChange={(e) => setUsageForm({...usageForm, purpose: e.target.value})}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setShowRecordUsage(false)}>
                Hủy
              </Button>
              <Button type="submit" disabled={recordUsageMutation.isPending}>
                {recordUsageMutation.isPending ? (
                  <>
                    <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
                    Đang lưu...
                  </>
                ) : (
                  'Lưu thông tin'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Usage History Modal */}
      <Dialog open={showUsageHistory} onOpenChange={setShowUsageHistory}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Lịch sử sử dụng</DialogTitle>
            <DialogDescription>
              {selectedBottle && `Lịch sử sử dụng của chai ${selectedBottle.name} - ${selectedBottle.code} (Chai số ${selectedBottle.chaiso})`}
            </DialogDescription>
          </DialogHeader>
          {isLoadingUsage ? (
            <div className="py-8 text-center">
              <div className="animate-spin mb-4 mx-auto w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
              <p>Đang tải dữ liệu...</p>
            </div>
          ) : usageHistory?.usages?.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã yêu cầu</TableHead>
                  <TableHead>Ngày</TableHead>
                  <TableHead>Người sử dụng</TableHead>
                  <TableHead>Lượng</TableHead>
                  <TableHead>Mục đích</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usageHistory.usages.map((usage) => (
                  <TableRow key={usage.id}>
                    <TableCell className="font-medium">{usage.requestId}</TableCell>
                    <TableCell>{usage.date}</TableCell>
                    <TableCell>{usage.usedBy}</TableCell>
                    <TableCell>{usage.amount}</TableCell>
                    <TableCell>{usage.purpose}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              <Clock className="h-8 w-8 mx-auto mb-2" />
              <p>Chưa có lịch sử sử dụng cho chai này.</p>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setShowUsageHistory(false)}>Đóng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </MainLayout>
  );
}