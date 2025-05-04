import React, { useState, useEffect } from "react";
import { Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Edit, Save, Plus, Trash2, Filter } from "lucide-react";
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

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

// Simplified chemical type
type Chemical = {
  id: number;
  name: string;
  code: string;
};

// Bottle type
type Bottle = {
  id: number;
  chemical_id: number;
  chaiso: string;
  ngaymo?: string;
  nguoimo?: string;
  state?: string;
  note?: string;
  chemiName?: string;
  chemiCode?: string;
};

export default function BottleManagementPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedChemical, setSelectedChemical] = useState<Chemical | null>(null);
  const [selectedBottle, setSelectedBottle] = useState<Bottle | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingBottle, setIsAddingBottle] = useState(false);
  const [newBottle, setNewBottle] = useState<Partial<Bottle>>({});
  const [bottlesForChemical, setBottlesForChemical] = useState<Bottle[]>([]);
  const [nextBottleNumber, setNextBottleNumber] = useState<string>("");
  
  // Fetch chemicals data
  const { data: chemicals = [], isLoading: isLoadingChemicals } = useQuery({
    queryKey: ['/api/chemicals'],
    queryFn: async () => {
      const response = await fetch('/api/chemicals');
      if (!response.ok) {
        throw new Error('Lỗi khi tải dữ liệu hóa chất');
      }
      return response.json();
    }
  });
  
  // Fetch bottles for selected chemical
  useEffect(() => {
    if (selectedChemical) {
      // Mock implementation for bottles - in a real app, this would be an API call
      const mockBottles = Array.from({ length: 5 }, (_, i) => ({
        id: i + 1,
        chemical_id: selectedChemical.id,
        chaiso: `${643 + i}`,
        ngaymo: new Date(2024, 3, 10 + i).toISOString(),
        nguoimo: ["Ngọc", "Mơ", "Hương"][Math.floor(Math.random() * 3)],
        state: "Còn hạn",
        note: "",
        chemiName: selectedChemical.name,
        chemiCode: selectedChemical.code
      }));
      
      setBottlesForChemical(mockBottles);
      
      // Calculate next bottle number
      const bottleNumbers = mockBottles.map(b => parseInt(b.chaiso, 10));
      setNextBottleNumber((Math.max(...bottleNumbers, 0) + 1).toString());
    } else {
      setBottlesForChemical([]);
      setNextBottleNumber("");
    }
  }, [selectedChemical]);
  
  // Update bottle mutation (mock implementation)
  const updateBottleMutation = useMutation({
    mutationFn: async (data: Bottle) => {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // In a real application, this would be a fetch call to update the bottle
      return { ...data };
    },
    onSuccess: () => {
      toast({
        title: 'Thành công',
        description: 'Thông tin chai đã được cập nhật thành công',
      });
      
      // In a real application, we would refetch bottles data
      if (selectedChemical) {
        // Simulate refetching data
        setBottlesForChemical(prev => 
          prev.map(bottle => 
            bottle.id === selectedBottle?.id ? { ...selectedBottle } : bottle
          )
        );
      }
      
      setIsEditing(false);
    },
    onError: (error) => {
      toast({
        title: 'Lỗi',
        description: `Không thể cập nhật chai hóa chất: ${error.message}`,
        variant: 'destructive',
      });
    },
  });
  
  // Add bottle mutation (mock implementation)
  const addBottleMutation = useMutation({
    mutationFn: async (data: Partial<Bottle>) => {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // In a real application, this would be a fetch call to create a new bottle
      const newBottleData = {
        id: Math.floor(Math.random() * 1000),
        chemical_id: selectedChemical!.id,
        chaiso: data.chaiso || nextBottleNumber,
        ngaymo: data.ngaymo,
        nguoimo: data.nguoimo,
        state: data.state || "Còn hạn",
        note: data.note || "",
        chemiName: selectedChemical!.name,
        chemiCode: selectedChemical!.code
      };
      
      return newBottleData as Bottle;
    },
    onSuccess: (data) => {
      toast({
        title: 'Thành công',
        description: 'Chai hóa chất mới đã được thêm thành công',
      });
      
      // In a real application, we would refetch bottles data
      setBottlesForChemical(prev => [...prev, data]);
      
      // Update next bottle number
      setNextBottleNumber((parseInt(data.chaiso, 10) + 1).toString());
      
      // Close dialog
      setIsAddingBottle(false);
      
      // Clear form data
      setNewBottle({});
    },
    onError: (error) => {
      toast({
        title: 'Lỗi',
        description: `Không thể thêm chai hóa chất mới: ${error.message}`,
        variant: 'destructive',
      });
    },
  });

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
  
  // Helper function to format dates for input fields (YYYY-MM-DD)
  const formatDateForInput = (dateString: string) => {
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
  };
  
  // Handle form submission for updating a bottle
  const handleSaveBottleInfo = () => {
    if (!selectedBottle) return;
    
    const updatedBottle = {
      ...selectedBottle,
      ngaymo: (document.getElementById('open-date') as HTMLInputElement).value,
      nguoimo: (document.getElementById('opener') as HTMLInputElement).value,
      note: (document.getElementById('note') as HTMLTextAreaElement).value,
      state: (document.querySelector('[data-radix-select-value]') as HTMLElement)?.textContent || selectedBottle.state,
    };
    
    updateBottleMutation.mutate(updatedBottle as Bottle);
  };
  
  // Handle form submission for adding a new bottle
  const handleAddBottle = () => {
    if (!selectedChemical) return;
    
    const bottleData = {
      chemical_id: selectedChemical.id,
      chaiso: newBottle.chaiso || nextBottleNumber,
      ngaymo: newBottle.ngaymo,
      nguoimo: newBottle.nguoimo,
      state: newBottle.state || "Còn hạn",
      note: newBottle.note
    };
    
    addBottleMutation.mutate(bottleData);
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

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex items-center mb-6">
        <Link href="/inventory">
          <Button variant="outline" size="sm" className="mr-4">
            <ChevronLeft className="h-4 w-4 mr-1" /> Quay lại
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Quản lý chai hóa chất</h1>
          <p className="text-muted-foreground">Quản lý thông tin về các chai hóa chất trong phòng thí nghiệm</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Chemicals list panel */}
        <div className="md:col-span-1">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-lg">Danh sách hóa chất</CardTitle>
              <CardDescription>Chọn một hóa chất để xem chai</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <Input placeholder="Tìm kiếm hóa chất..." />
              </div>
              <div className="max-h-[60vh] overflow-y-auto space-y-2">
                {chemicals.map((chemical: Chemical) => (
                  <div 
                    key={chemical.id} 
                    className={`p-3 rounded-md cursor-pointer transition-colors ${
                      selectedChemical?.id === chemical.id ? 'bg-primary/20' : 'hover:bg-muted/50'
                    }`}
                    onClick={() => {
                      setSelectedChemical(chemical);
                      setSelectedBottle(null);
                      setIsEditing(false);
                    }}
                  >
                    <div className="font-medium">{chemical.name}</div>
                    <div className="text-sm text-muted-foreground">Mã: {chemical.code}</div>
                    <div className="flex justify-between items-center mt-1">
                      <Badge variant="outline">
                        {bottlesForChemical.length > 0 && selectedChemical?.id === chemical.id 
                          ? `${bottlesForChemical.length} chai` 
                          : 'Đang tải...'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bottles list and details panel */}
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="text-lg">
                  {selectedChemical ? (
                    <span>Chai hóa chất: {selectedChemical.name} ({selectedChemical.code})</span>
                  ) : (
                    <span>Chọn một hóa chất để xem danh sách chai</span>
                  )}
                </CardTitle>
                {selectedChemical && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => {
                      setIsAddingBottle(true);
                      setNewBottle({ chaiso: nextBottleNumber });
                    }}
                  >
                    <Plus className="h-4 w-4 mr-1" /> Thêm chai
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {selectedChemical ? (
                <>
                  {bottlesForChemical.length > 0 ? (
                    <div className="space-y-6">
                      {/* Bottles table */}
                      <div className="border rounded-md overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-[80px]">Chai số</TableHead>
                              <TableHead>Ngày mở</TableHead>
                              <TableHead>Người mở</TableHead>
                              <TableHead>Trạng thái</TableHead>
                              <TableHead className="text-right">Thao tác</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {bottlesForChemical.map((bottle) => (
                              <TableRow 
                                key={bottle.id}
                                className={`cursor-pointer ${selectedBottle?.id === bottle.id ? 'bg-muted/50' : ''}`}
                                onClick={() => {
                                  setSelectedBottle(bottle);
                                  setIsEditing(false);
                                }}
                              >
                                <TableCell className="font-medium">{bottle.chaiso}</TableCell>
                                <TableCell>{bottle.ngaymo ? formatDate(bottle.ngaymo) : '-'}</TableCell>
                                <TableCell>{bottle.nguoimo || '-'}</TableCell>
                                <TableCell>
                                  <Badge variant={bottle.state === 'Quá hạn' ? 'destructive' : 'outline'}>
                                    {bottle.state || 'Còn hạn'}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedBottle(bottle);
                                      setIsEditing(true);
                                    }}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                      
                      {/* Selected bottle details */}
                      {selectedBottle && (
                        <Card>
                          <CardHeader>
                            <div className="flex justify-between items-center">
                              <CardTitle className="text-base">
                                Chi tiết chai số {selectedBottle.chaiso}
                              </CardTitle>
                              {!isEditing && (
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  onClick={() => setIsEditing(true)}
                                >
                                  <Edit className="h-4 w-4 mr-1" /> Chỉnh sửa
                                </Button>
                              )}
                            </div>
                          </CardHeader>
                          <CardContent>
                            {isEditing ? (
                              // Edit form
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <Label htmlFor="open-date">Ngày mở</Label>
                                    <Input 
                                      id="open-date" 
                                      type="date"
                                      defaultValue={selectedBottle.ngaymo ? formatDateForInput(selectedBottle.ngaymo) : ''}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label htmlFor="opener">Người mở</Label>
                                    <Input 
                                      id="opener" 
                                      placeholder="Nhập tên người mở"
                                      defaultValue={selectedBottle.nguoimo || ''}
                                    />
                                  </div>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <Label htmlFor="status">Trạng thái</Label>
                                    <Select defaultValue={selectedBottle.state || 'Còn hạn'}>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Chọn trạng thái" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="Còn hạn">Còn hạn</SelectItem>
                                        <SelectItem value="Quá hạn">Quá hạn</SelectItem>
                                        <SelectItem value="Đã sử dụng hết">Đã sử dụng hết</SelectItem>
                                        <SelectItem value="Đã loại bỏ">Đã loại bỏ</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div>
                                    <div className="h-9"></div>
                                  </div>
                                </div>
                                
                                <div className="space-y-2">
                                  <Label htmlFor="note">Ghi chú</Label>
                                  <Textarea 
                                    id="note" 
                                    placeholder="Nhập ghi chú về chai hóa chất"
                                    rows={3}
                                    defaultValue={selectedBottle.note || ''}
                                  />
                                </div>
                                
                                <div className="flex justify-end space-x-2 pt-4">
                                  <Button 
                                    variant="outline" 
                                    onClick={() => setIsEditing(false)}
                                  >
                                    Hủy
                                  </Button>
                                  <Button 
                                    onClick={handleSaveBottleInfo}
                                    disabled={updateBottleMutation.isPending}
                                  >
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
                                </div>
                              </div>
                            ) : (
                              // Display view
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                  <div>
                                    <h3 className="text-sm font-medium mb-2">Thông tin chai</h3>
                                    <div className="bg-muted/20 p-4 rounded-md space-y-2">
                                      <p><span className="font-medium">Chai số:</span> {selectedBottle.chaiso}</p>
                                      <p><span className="font-medium">Ngày mở:</span> {selectedBottle.ngaymo ? formatDate(selectedBottle.ngaymo) : 'Chưa mở'}</p>
                                      <p><span className="font-medium">Người mở:</span> {selectedBottle.nguoimo || '-'}</p>
                                      <p>
                                        <span className="font-medium">Trạng thái:</span> 
                                        <Badge className="ml-2" variant={selectedBottle.state === 'Quá hạn' ? 'destructive' : 'outline'}>
                                          {selectedBottle.state || 'Còn hạn'}
                                        </Badge>
                                      </p>
                                    </div>
                                  </div>
                                </div>
                                
                                <div>
                                  <h3 className="text-sm font-medium mb-2">Ghi chú</h3>
                                  <div className="bg-muted/20 p-4 rounded-md min-h-[120px]">
                                    {selectedBottle.note || 'Không có ghi chú'}
                                  </div>
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <p className="text-muted-foreground mb-4">Không có chai nào cho hóa chất này.</p>
                      <Button 
                        onClick={() => {
                          setIsAddingBottle(true);
                          setNewBottle({ chaiso: "1" });
                        }}
                      >
                        <Plus className="h-4 w-4 mr-1" /> Thêm chai mới
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">Vui lòng chọn một hóa chất từ danh sách bên trái để xem và quản lý thông tin chai.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add new bottle dialog */}
      <Dialog open={isAddingBottle} onOpenChange={setIsAddingBottle}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thêm chai hóa chất mới</DialogTitle>
            <DialogDescription>
              {selectedChemical ? `Thêm chai mới cho ${selectedChemical.name} (${selectedChemical.code})` : ''}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-bottle-number">Chai số</Label>
              <Input 
                id="new-bottle-number" 
                placeholder="Nhập số chai"
                value={newBottle.chaiso || nextBottleNumber}
                onChange={(e) => setNewBottle({...newBottle, chaiso: e.target.value})}
              />
              <p className="text-xs text-muted-foreground">Số đề xuất: {nextBottleNumber}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="new-open-date">Ngày mở</Label>
                <Input 
                  id="new-open-date" 
                  type="date"
                  onChange={(e) => setNewBottle({...newBottle, ngaymo: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-opener">Người mở</Label>
                <Input 
                  id="new-opener" 
                  placeholder="Nhập tên người mở"
                  onChange={(e) => setNewBottle({...newBottle, nguoimo: e.target.value})}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="new-status">Trạng thái</Label>
              <Select 
                defaultValue="Còn hạn"
                onValueChange={(value) => setNewBottle({...newBottle, state: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Còn hạn">Còn hạn</SelectItem>
                  <SelectItem value="Quá hạn">Quá hạn</SelectItem>
                  <SelectItem value="Đã sử dụng hết">Đã sử dụng hết</SelectItem>
                  <SelectItem value="Đã loại bỏ">Đã loại bỏ</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="new-note">Ghi chú</Label>
              <Textarea 
                id="new-note" 
                placeholder="Nhập ghi chú về chai hóa chất"
                rows={3}
                onChange={(e) => setNewBottle({...newBottle, note: e.target.value})}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsAddingBottle(false)}
            >
              Hủy
            </Button>
            <Button 
              onClick={handleAddBottle}
              disabled={addBottleMutation.isPending}
            >
              {addBottleMutation.isPending ? (
                <>
                  <div className="animate-spin h-4 w-4 border-t-2 border-b-2 border-current rounded-full mr-2"></div>
                  Đang thêm...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-1" /> Thêm chai
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}