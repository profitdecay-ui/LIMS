import React, { useState, useEffect } from "react";
import { Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  ChevronLeft, Edit, Save, Plus, Trash2, Search, Filter, FileText, 
  AlertCircle, AlertTriangle, Download, QrCode, Eye, X
} from "lucide-react";
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import QRCode from 'qrcode.react';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";

// Simplified chemical type
type Chemical = {
  id: number;
  name: string;
  code: string;
  casno?: string;
  luuyphanloai?: string;
  grade?: string;
  soluong?: string;
  donvi?: string;
  hansd?: string;
  ngaynhap?: string;
  nhacungcap?: string;
  xuatxu?: string;
  solo?: string;
  ghichu?: string;
};

// Define a combined type that includes all data for a chemical bottle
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

export default function ChemicalsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  
  // For bottle management
  const [selectedBottle, setSelectedBottle] = useState<ChemicalBottle | null>(null);
  const [isEditingBottle, setIsEditingBottle] = useState(false);
  const [isAddingBottle, setIsAddingBottle] = useState(false);
  const [newBottle, setNewBottle] = useState<Partial<ChemicalBottle>>({});
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrCodeValue, setQrCodeValue] = useState("");
  const [qrCodeTitle, setQrCodeTitle] = useState("");
  
  // For table columns visibility
  const [visibleColumns, setVisibleColumns] = useState({
    name: true,
    code: true,
    ngaynhap: true,
    quycach: true,
    xuatxu: true,
    solo: true,
    hamluong: true,
    hansd: true,
    nguoigiaohang: true,
    nguoinhan: true,
    chaiso: true,
    ngaymo: true,
    maqr: true
  });
  
  // Fetch chemicals data
  const { data: chemicals = [], isLoading: isLoadingChemicals, error: chemicalsError } = useQuery({
    queryKey: ['/api/chemicals'],
    queryFn: async () => {
      const response = await fetch('/api/chemicals');
      if (!response.ok) {
        throw new Error('Lỗi khi tải dữ liệu hóa chất');
      }
      return response.json();
    }
  });
  
  // Mock data for the chemical bottles
  const [allChemicalBottles, setAllChemicalBottles] = useState<ChemicalBottle[]>([
    {
      id: 1,
      name: "Acetonitril",
      code: "002S",
      ngaynhap: "27/09/2024",
      quycach: "4",
      xuatxu: "Fisher",
      solo: "N32203",
      hamluong: "99,99",
      hansd: "2/3/2026",
      nguoigiaohang: "Mơ",
      nguoinhan: "Ngọc",
      chaiso: "643",
      ngaymo: "19/11/2024",
      state: "Còn hạn"
    },
    {
      id: 2,
      name: "Acetonitril",
      code: "002S",
      ngaynhap: "27/09/2024",
      quycach: "4",
      xuatxu: "Fisher",
      solo: "N32203", 
      hamluong: "99,99",
      hansd: "2/3/2026",
      nguoigiaohang: "Mơ",
      nguoinhan: "Ngọc",
      chaiso: "644",
      ngaymo: "03/10/2024",
      state: "Còn hạn"
    },
    {
      id: 3,
      name: "Acetonitril",
      code: "002S", 
      ngaynhap: "27/09/2024",
      quycach: "4",
      xuatxu: "Fisher",
      solo: "N32203",
      hamluong: "99,99",
      hansd: "2/3/2026",
      nguoigiaohang: "Mơ",
      nguoinhan: "Ngọc",
      chaiso: "645",
      ngaymo: "23/10/2024",
      state: "Còn hạn"
    },
    {
      id: 4,
      name: "Acetonitril",
      code: "002S",
      ngaynhap: "27/09/2024",
      quycach: "4",
      xuatxu: "Fisher",
      solo: "N32203",
      hamluong: "99,99",
      hansd: "2/3/2026",
      nguoigiaohang: "Mơ",
      nguoinhan: "Ngọc",
      chaiso: "646",
      ngaymo: "10/10/2024",
      state: "Còn hạn"
    },
    {
      id: 5,
      name: "Acetonitril",
      code: "002S",
      ngaynhap: "27/09/2024",
      quycach: "4", 
      xuatxu: "Fisher",
      solo: "N32203",
      hamluong: "99,99",
      hansd: "2/3/2026",
      nguoigiaohang: "Mơ",
      nguoinhan: "Ngọc",
      chaiso: "647",
      ngaymo: "09/10/2024",
      state: "Còn hạn"
    },
    {
      id: 6,
      name: "Acetonitril",
      code: "002S",
      ngaynhap: "27/09/2024",
      quycach: "4",
      xuatxu: "Fisher",
      solo: "N32203",
      hamluong: "99,99",
      hansd: "2/3/2026",
      nguoigiaohang: "Mơ",
      nguoinhan: "Ngọc",
      chaiso: "648",
      ngaymo: "15/11/2024",
      state: "Còn hạn"
    },
    {
      id: 7,
      name: "Acetonitril",
      code: "002S",
      ngaynhap: "29/10/2024",
      quycach: "4",
      xuatxu: "Fisher",
      solo: "N32203",
      hamluong: "99,99",
      hansd: "2/3/2026",
      nguoigiaohang: "Mơ",
      nguoinhan: "Ngọc",
      chaiso: "649",
      ngaymo: "01/11/2024",
      state: "Còn hạn"
    },
    {
      id: 8,
      name: "Acetonitril",
      code: "002S",
      ngaynhap: "29/10/2024",
      quycach: "4",
      xuatxu: "Fisher",
      solo: "N32203",
      hamluong: "99,99",
      hansd: "2/3/2026",
      nguoigiaohang: "Mơ",
      nguoinhan: "Ngọc",
      chaiso: "650",
      ngaymo: "12/11/2024",
      state: "Còn hạn"
    },
    {
      id: 9,
      name: "Acetonitril",
      code: "002S",
      ngaynhap: "29/10/2024",
      quycach: "4",
      xuatxu: "Fisher",
      solo: "N32203",
      hamluong: "99,99",
      hansd: "2/3/2026",
      nguoigiaohang: "Mơ",
      nguoinhan: "Ngọc",
      chaiso: "651",
      ngaymo: "06/11/2024",
      state: "Còn hạn"
    },
    // Add other chemicals with different names and codes
    {
      id: 10,
      name: "Methanol",
      code: "003S",
      ngaynhap: "15/10/2024",
      quycach: "5",
      xuatxu: "Merck",
      solo: "M45678",
      hamluong: "99,8",
      hansd: "15/10/2026",
      nguoigiaohang: "Hà",
      nguoinhan: "Yến",
      chaiso: "701",
      ngaymo: "20/10/2024",
      state: "Còn hạn"
    },
    {
      id: 11,
      name: "Methanol",
      code: "003S",
      ngaynhap: "15/10/2024",
      quycach: "5",
      xuatxu: "Merck",
      solo: "M45678",
      hamluong: "99,8",
      hansd: "15/10/2026",
      nguoigiaohang: "Hà",
      nguoinhan: "Yến",
      chaiso: "702",
      ngaymo: "25/10/2024",
      state: "Còn hạn"
    }
  ]);
  
  // Filter chemical bottles based on search term and tab
  const filteredChemicalBottles = allChemicalBottles.filter(bottle => {
    const matchesSearch = 
      bottle.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      bottle.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      bottle.chaiso?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (activeTab === "all") return matchesSearch;
    
    // Filter by category if needed
    // if (activeTab === "solvents" && isSolvent(bottle)) return matchesSearch;
    
    return matchesSearch;
  });
  
  // Get the next bottle number
  const getNextBottleNumber = () => {
    if (filteredChemicalBottles.length === 0) return "1";
    const bottleNumbers = filteredChemicalBottles.map(b => parseInt(b.chaiso, 10));
    return (Math.max(...bottleNumbers) + 1).toString();
  };
  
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
  
  // Add bottle mutation (mock implementation)
  const addBottleMutation = useMutation({
    mutationFn: async (data: Partial<ChemicalBottle>) => {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // In a real application, this would be a fetch call to create a new bottle
      const newBottleData: ChemicalBottle = {
        id: Math.floor(Math.random() * 1000),
        name: data.name || "New Chemical",
        code: data.code || "NEW",
        chaiso: data.chaiso || getNextBottleNumber(),
        ngaynhap: data.ngaynhap,
        quycach: data.quycach,
        xuatxu: data.xuatxu,
        solo: data.solo,
        hamluong: data.hamluong,
        hansd: data.hansd,
        nguoigiaohang: data.nguoigiaohang,
        nguoinhan: data.nguoinhan,
        ngaymo: data.ngaymo,
        nguoimo: data.nguoimo,
        state: data.state || "Còn hạn",
        note: data.note || "",
      };
      
      return newBottleData;
    },
    onSuccess: (data) => {
      toast({
        title: 'Thành công',
        description: 'Chai hóa chất mới đã được thêm thành công',
      });
      
      // Add new bottle to the list
      setAllChemicalBottles(prev => [...prev, data]);
      
      // Close dialog
      setIsAddingBottle(false);
      
      // Clear form data
      setNewBottle({});
    },
    onError: (error) => {
      toast({
        title: 'Lỗi',
        description: `Không thể thêm chai hóa chất mới: ${error}`,
        variant: 'destructive',
      });
    },
  });
  
  // Update bottle mutation (mock implementation)
  const updateBottleMutation = useMutation({
    mutationFn: async (data: ChemicalBottle) => {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 500));
      return { ...data };
    },
    onSuccess: (updatedBottle) => {
      toast({
        title: 'Thành công',
        description: 'Thông tin chai đã được cập nhật thành công',
      });
      
      // Update bottle in the list
      setAllChemicalBottles(prev => 
        prev.map(bottle => 
          bottle.id === updatedBottle.id ? updatedBottle : bottle
        )
      );
      
      // Close edit mode
      setIsEditingBottle(false);
    },
    onError: (error) => {
      toast({
        title: 'Lỗi',
        description: `Không thể cập nhật chai hóa chất: ${error}`,
        variant: 'destructive',
      });
    },
  });
  
  // Handle form submission for adding a new bottle
  const handleAddBottle = () => {
    addBottleMutation.mutate(newBottle);
  };
  
  // Handle form submission for updating a bottle
  const handleUpdateBottle = () => {
    if (!selectedBottle) return;
    updateBottleMutation.mutate(selectedBottle);
  };

  if (isLoadingChemicals) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-primary rounded-full mx-auto mb-4"></div>
          <p>Đang tải dữ liệu hóa chất...</p>
        </div>
      </div>
    );
  }

  if (chemicalsError) {
    return (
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
        
        <Card className="bg-destructive/10">
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertCircle className="h-5 w-5 mr-2" /> Lỗi tải dữ liệu
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p>Không thể tải dữ liệu hóa chất. Vui lòng thử lại sau hoặc liên hệ quản trị viên.</p>
            <Button className="mt-4" onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/chemicals'] })}>
              Thử lại
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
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
            placeholder="Tìm kiếm hóa chất theo tên, mã hoặc chai số..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="w-full md:w-auto">
            <Filter className="h-4 w-4 mr-2" /> Lọc
          </Button>
          <Button variant="default" className="w-full md:w-auto" onClick={() => setIsAddingBottle(true)}>
            <Plus className="h-4 w-4 mr-2" /> Thêm chai
          </Button>
        </div>
      </div>
      
      {/* Tabs and main content */}
      <Tabs defaultValue="all" className="w-full" onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 lg:grid-cols-5 mb-6">
          <TabsTrigger value="all">Tất cả hóa chất</TabsTrigger>
          <TabsTrigger value="solvents">Dung môi</TabsTrigger>
          <TabsTrigger value="acids">Axit</TabsTrigger>
          <TabsTrigger value="bases">Bazơ</TabsTrigger>
          <TabsTrigger value="other">Khác</TabsTrigger>
        </TabsList>
        
        <TabsContent value="all" className="mt-0">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-lg">Danh sách chai hóa chất</CardTitle>
                  <CardDescription>Tìm thấy {filteredChemicalBottles.length} chai</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Xuất Excel
                  </Button>
                  <Button variant="default" size="sm" onClick={() => setIsAddingBottle(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Thêm chai
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Column visibility controls */}
              <div className="flex justify-end mb-4">
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4 mr-2" />
                  Hiển thị cột
                </Button>
              </div>

              {/* Main data table */}
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {visibleColumns.name && (
                        <TableHead>Tên</TableHead>
                      )}
                      {visibleColumns.code && (
                        <TableHead>Mã</TableHead>
                      )}
                      {visibleColumns.ngaynhap && (
                        <TableHead>Ngày nhập</TableHead>
                      )}
                      {visibleColumns.quycach && (
                        <TableHead>Quy cách</TableHead>
                      )}
                      {visibleColumns.xuatxu && (
                        <TableHead>Xuất xứ</TableHead>
                      )}
                      {visibleColumns.solo && (
                        <TableHead>Số lô</TableHead>
                      )}
                      {visibleColumns.hamluong && (
                        <TableHead>Hàm lượng</TableHead>
                      )}
                      {visibleColumns.hansd && (
                        <TableHead>HD</TableHead>
                      )}
                      {visibleColumns.nguoigiaohang && (
                        <TableHead>Người giao hàng</TableHead>
                      )}
                      {visibleColumns.nguoinhan && (
                        <TableHead>Người nhận</TableHead>
                      )}
                      {visibleColumns.chaiso && (
                        <TableHead>Chai số</TableHead>
                      )}
                      {visibleColumns.ngaymo && (
                        <TableHead>Ngày mở</TableHead>
                      )}
                      {visibleColumns.maqr && (
                        <TableHead>Mã QR</TableHead>
                      )}
                      <TableHead>Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredChemicalBottles.length > 0 ? (
                      filteredChemicalBottles.map((bottle) => (
                        <TableRow key={bottle.id}>
                          {visibleColumns.name && (
                            <TableCell>{bottle.name}</TableCell>
                          )}
                          {visibleColumns.code && (
                            <TableCell>{bottle.code}</TableCell>
                          )}
                          {visibleColumns.ngaynhap && (
                            <TableCell>{bottle.ngaynhap || '-'}</TableCell>
                          )}
                          {visibleColumns.quycach && (
                            <TableCell>{bottle.quycach || '-'}</TableCell>
                          )}
                          {visibleColumns.xuatxu && (
                            <TableCell>{bottle.xuatxu || '-'}</TableCell>
                          )}
                          {visibleColumns.solo && (
                            <TableCell>{bottle.solo || '-'}</TableCell>
                          )}
                          {visibleColumns.hamluong && (
                            <TableCell>{bottle.hamluong || '-'}</TableCell>
                          )}
                          {visibleColumns.hansd && (
                            <TableCell>{bottle.hansd || '-'}</TableCell>
                          )}
                          {visibleColumns.nguoigiaohang && (
                            <TableCell>{bottle.nguoigiaohang || '-'}</TableCell>
                          )}
                          {visibleColumns.nguoinhan && (
                            <TableCell>{bottle.nguoinhan || '-'}</TableCell>
                          )}
                          {visibleColumns.chaiso && (
                            <TableCell>{bottle.chaiso}</TableCell>
                          )}
                          {visibleColumns.ngaymo && (
                            <TableCell>{bottle.ngaymo || '-'}</TableCell>
                          )}
                          {visibleColumns.maqr && (
                            <TableCell>
                              <div className="flex items-center">
                                <span className="mr-2">HC_{bottle.name}-{bottle.chaiso}</span>
                                <Button variant="ghost" size="icon" onClick={() => handleShowQRCode(bottle)}>
                                  <QrCode className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          )}
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon" onClick={() => {
                                setSelectedBottle(bottle);
                                setIsEditingBottle(false);
                              }}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => {
                                setSelectedBottle(bottle);
                                setIsEditingBottle(true);
                              }}>
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={14} className="text-center py-10">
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
        </TabsContent>
        
        {/* Other tab contents */}
        <TabsContent value="solvents">
          <Card>
            <CardContent className="py-10">
              <div className="text-center text-muted-foreground">
                <AlertTriangle className="mx-auto h-8 w-8 mb-2" />
                <p>Đang phát triển tính năng này.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="acids">
          <Card>
            <CardContent className="py-10">
              <div className="text-center text-muted-foreground">
                <AlertTriangle className="mx-auto h-8 w-8 mb-2" />
                <p>Đang phát triển tính năng này.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="bases">
          <Card>
            <CardContent className="py-10">
              <div className="text-center text-muted-foreground">
                <AlertTriangle className="mx-auto h-8 w-8 mb-2" />
                <p>Đang phát triển tính năng này.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="other">
          <Card>
            <CardContent className="py-10">
              <div className="text-center text-muted-foreground">
                <AlertTriangle className="mx-auto h-8 w-8 mb-2" />
                <p>Đang phát triển tính năng này.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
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
              <QRCode value={qrCodeValue} size={200} />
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
      
      {/* Add bottle dialog */}
      <Dialog open={isAddingBottle} onOpenChange={setIsAddingBottle}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Thêm chai hóa chất mới</DialogTitle>
            <DialogDescription>
              Nhập thông tin chi tiết về chai hóa chất mới
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="chemical-name">Tên hóa chất</Label>
                <Input 
                  id="chemical-name"
                  value={newBottle.name || ''}
                  onChange={(e) => setNewBottle({...newBottle, name: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="chemical-code">Mã hóa chất</Label>
                <Input 
                  id="chemical-code"
                  value={newBottle.code || ''}
                  onChange={(e) => setNewBottle({...newBottle, code: e.target.value})}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bottle-number">Chai số</Label>
                <Input 
                  id="bottle-number"
                  value={newBottle.chaiso || getNextBottleNumber()}
                  onChange={(e) => setNewBottle({...newBottle, chaiso: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="entry-date">Ngày nhập</Label>
                <Input 
                  id="entry-date"
                  type="date"
                  value={newBottle.ngaynhap || ''}
                  onChange={(e) => setNewBottle({...newBottle, ngaynhap: e.target.value})}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="packaging">Quy cách</Label>
                <Input 
                  id="packaging"
                  value={newBottle.quycach || ''}
                  onChange={(e) => setNewBottle({...newBottle, quycach: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="origin">Xuất xứ</Label>
                <Input 
                  id="origin"
                  value={newBottle.xuatxu || ''}
                  onChange={(e) => setNewBottle({...newBottle, xuatxu: e.target.value})}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="lot-number">Số lô</Label>
                <Input 
                  id="lot-number"
                  value={newBottle.solo || ''}
                  onChange={(e) => setNewBottle({...newBottle, solo: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="concentration">Hàm lượng</Label>
                <Input 
                  id="concentration"
                  value={newBottle.hamluong || ''}
                  onChange={(e) => setNewBottle({...newBottle, hamluong: e.target.value})}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expiry-date">Hạn dùng</Label>
                <Input 
                  id="expiry-date"
                  type="date"
                  value={newBottle.hansd || ''}
                  onChange={(e) => setNewBottle({...newBottle, hansd: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="open-date">Ngày mở</Label>
                <Input 
                  id="open-date"
                  type="date"
                  value={newBottle.ngaymo || ''}
                  onChange={(e) => setNewBottle({...newBottle, ngaymo: e.target.value})}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="delivery-person">Người giao hàng</Label>
                <Input 
                  id="delivery-person"
                  value={newBottle.nguoigiaohang || ''}
                  onChange={(e) => setNewBottle({...newBottle, nguoigiaohang: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="recipient">Người nhận</Label>
                <Input 
                  id="recipient"
                  value={newBottle.nguoinhan || ''}
                  onChange={(e) => setNewBottle({...newBottle, nguoinhan: e.target.value})}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="opener">Người mở</Label>
              <Input 
                id="opener"
                value={newBottle.nguoimo || ''}
                onChange={(e) => setNewBottle({...newBottle, nguoimo: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="state">Trạng thái</Label>
              <Select 
                onValueChange={(value) => setNewBottle({...newBottle, state: value})}
                defaultValue={newBottle.state || "Còn hạn"}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Còn hạn">Còn hạn</SelectItem>
                  <SelectItem value="Hết hạn">Hết hạn</SelectItem>
                  <SelectItem value="Đã sử dụng">Đã sử dụng</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="note">Ghi chú</Label>
              <Textarea 
                id="note"
                value={newBottle.note || ''}
                onChange={(e) => setNewBottle({...newBottle, note: e.target.value})}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => {
              setIsAddingBottle(false);
              setNewBottle({});
            }}>
              Hủy
            </Button>
            <Button type="button" onClick={handleAddBottle} disabled={addBottleMutation.isPending}>
              {addBottleMutation.isPending ? (
                <>
                  <div className="animate-spin h-4 w-4 border-t-2 border-b-2 border-current rounded-full mr-2"></div>
                  Đang thêm...
                </>
              ) : (
                'Thêm chai'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* View/Edit bottle dialog */}
      <Dialog open={!!selectedBottle} onOpenChange={(open) => {
        if (!open) {
          setSelectedBottle(null);
          setIsEditingBottle(false);
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {isEditingBottle ? 'Chỉnh sửa thông tin chai' : 'Thông tin chi tiết chai'}
            </DialogTitle>
            <DialogDescription>
              {selectedBottle?.name} (Chai số {selectedBottle?.chaiso})
            </DialogDescription>
          </DialogHeader>
          {selectedBottle && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-chemical-name">Tên hóa chất</Label>
                  <Input 
                    id="edit-chemical-name"
                    value={selectedBottle.name}
                    onChange={(e) => setSelectedBottle({...selectedBottle, name: e.target.value})}
                    disabled={!isEditingBottle}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-chemical-code">Mã hóa chất</Label>
                  <Input 
                    id="edit-chemical-code"
                    value={selectedBottle.code}
                    onChange={(e) => setSelectedBottle({...selectedBottle, code: e.target.value})}
                    disabled={!isEditingBottle}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-bottle-number">Chai số</Label>
                  <Input 
                    id="edit-bottle-number"
                    value={selectedBottle.chaiso}
                    onChange={(e) => setSelectedBottle({...selectedBottle, chaiso: e.target.value})}
                    disabled={!isEditingBottle}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-entry-date">Ngày nhập</Label>
                  <Input 
                    id="edit-entry-date"
                    type="date"
                    value={formatDateForInput(selectedBottle.ngaynhap || '')}
                    onChange={(e) => setSelectedBottle({...selectedBottle, ngaynhap: e.target.value})}
                    disabled={!isEditingBottle}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-packaging">Quy cách</Label>
                  <Input 
                    id="edit-packaging"
                    value={selectedBottle.quycach || ''}
                    onChange={(e) => setSelectedBottle({...selectedBottle, quycach: e.target.value})}
                    disabled={!isEditingBottle}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-origin">Xuất xứ</Label>
                  <Input 
                    id="edit-origin"
                    value={selectedBottle.xuatxu || ''}
                    onChange={(e) => setSelectedBottle({...selectedBottle, xuatxu: e.target.value})}
                    disabled={!isEditingBottle}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-lot-number">Số lô</Label>
                  <Input 
                    id="edit-lot-number"
                    value={selectedBottle.solo || ''}
                    onChange={(e) => setSelectedBottle({...selectedBottle, solo: e.target.value})}
                    disabled={!isEditingBottle}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-concentration">Hàm lượng</Label>
                  <Input 
                    id="edit-concentration"
                    value={selectedBottle.hamluong || ''}
                    onChange={(e) => setSelectedBottle({...selectedBottle, hamluong: e.target.value})}
                    disabled={!isEditingBottle}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-expiry-date">Hạn dùng</Label>
                  <Input 
                    id="edit-expiry-date"
                    type="date"
                    value={formatDateForInput(selectedBottle.hansd || '')}
                    onChange={(e) => setSelectedBottle({...selectedBottle, hansd: e.target.value})}
                    disabled={!isEditingBottle}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-open-date">Ngày mở</Label>
                  <Input 
                    id="edit-open-date"
                    type="date"
                    value={formatDateForInput(selectedBottle.ngaymo || '')}
                    onChange={(e) => setSelectedBottle({...selectedBottle, ngaymo: e.target.value})}
                    disabled={!isEditingBottle}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-delivery-person">Người giao hàng</Label>
                  <Input 
                    id="edit-delivery-person"
                    value={selectedBottle.nguoigiaohang || ''}
                    onChange={(e) => setSelectedBottle({...selectedBottle, nguoigiaohang: e.target.value})}
                    disabled={!isEditingBottle}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-recipient">Người nhận</Label>
                  <Input 
                    id="edit-recipient"
                    value={selectedBottle.nguoinhan || ''}
                    onChange={(e) => setSelectedBottle({...selectedBottle, nguoinhan: e.target.value})}
                    disabled={!isEditingBottle}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-opener">Người mở</Label>
                <Input 
                  id="edit-opener"
                  value={selectedBottle.nguoimo || ''}
                  onChange={(e) => setSelectedBottle({...selectedBottle, nguoimo: e.target.value})}
                  disabled={!isEditingBottle}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-state">Trạng thái</Label>
                <Select 
                  onValueChange={(value) => setSelectedBottle({...selectedBottle, state: value})}
                  defaultValue={selectedBottle.state || "Còn hạn"}
                  disabled={!isEditingBottle}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Còn hạn">Còn hạn</SelectItem>
                    <SelectItem value="Hết hạn">Hết hạn</SelectItem>
                    <SelectItem value="Đã sử dụng">Đã sử dụng</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-note">Ghi chú</Label>
                <Textarea 
                  id="edit-note"
                  value={selectedBottle.note || ''}
                  onChange={(e) => setSelectedBottle({...selectedBottle, note: e.target.value})}
                  disabled={!isEditingBottle}
                />
              </div>
              
              {!isEditingBottle && (
                <div className="flex justify-center mt-2">
                  <Button variant="outline" onClick={() => handleShowQRCode(selectedBottle)}>
                    <QrCode className="h-4 w-4 mr-2" />
                    Xem mã QR
                  </Button>
                </div>
              )}
            </div>
          )}
          
          <DialogFooter>
            {isEditingBottle ? (
              <>
                <Button type="button" variant="secondary" onClick={() => setIsEditingBottle(false)}>
                  Hủy
                </Button>
                <Button type="button" onClick={handleUpdateBottle} disabled={updateBottleMutation.isPending}>
                  {updateBottleMutation.isPending ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-t-2 border-b-2 border-current rounded-full mr-2"></div>
                      Đang lưu...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-1" /> Lưu thông tin
                    </>
                  )}
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="secondary" onClick={() => {
                  setSelectedBottle(null);
                }}>
                  Đóng
                </Button>
                <Button type="button" onClick={() => setIsEditingBottle(true)}>
                  <Edit className="h-4 w-4 mr-1" /> Chỉnh sửa
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Helper function to format dates for input fields (YYYY-MM-DD)
function formatDateForInput(dateString: string): string {
  if (!dateString) return '';
  
  // If it's in ISO format
  if (dateString.includes('T')) {
    return format(new Date(dateString), 'yyyy-MM-dd');
  }
  
  // If it's in dd/mm/yyyy format
  const parts = dateString.split('/');
  if (parts.length === 3) {
    // Parse as dd/mm/yyyy
    const [day, month, year] = parts;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  
  // Try to parse other formats
  try {
    const date = new Date(dateString);
    if (!isNaN(date.getTime())) {
      return format(date, 'yyyy-MM-dd');
    }
  } catch (e) {
    // ignore parse errors
  }
  
  return dateString;
}