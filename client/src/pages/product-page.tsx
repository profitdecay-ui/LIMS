import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Search, Plus, Filter, Edit, Trash2, FileText, Download, Upload } from 'lucide-react';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { AuditReasonDialog } from "@/components/dialogs/AuditReasonDialog";

import { insertProductSchema, Product } from '@shared/schema';

// Schemas for product operations
const createProductSchema = insertProductSchema;
const updateProductSchema = insertProductSchema;

type ProductWithAudit = z.infer<typeof updateProductSchema>;
type CreateProduct = z.infer<typeof createProductSchema>;

interface ActiveIngredient {
  id: number;
  code: string;
  name: string;
  casNumber?: string;
  molecularFormula?: string;
  molecularWeight?: number;
  description?: string;
}

interface ProductIngredient {
  activeIngredientId: number;
  name: string;
  quantity: number;
  unit: string;
}

const ProductPage = () => {
  const [activeIngredients, setActiveIngredients] = useState<ActiveIngredient[]>([]);
  const [showProductForm, setShowProductForm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  
  // New ingredient state
  const [selectedIngredient, setSelectedIngredient] = useState<number>(0);
  const [quantity, setQuantity] = useState<string>("");
  const [unit, setUnit] = useState<string>("mg");
  
  // Active ingredient form state
  const [showActiveIngredientForm, setShowActiveIngredientForm] = useState(false);
  const [newIngredientData, setNewIngredientData] = useState({
    code: '',
    name: '',
    casNumber: '',
    molecularFormula: '',
    molecularWeight: '',
    description: ''
  });
  
  // Product ingredients
  const [productIngredients, setProductIngredients] = useState<ProductIngredient[]>([]);
  
  // Search and filter state
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortColumn, setSortColumn] = useState('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch products
  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ['/api/products'],
  });

  // Form for adding/editing products
  const form = useForm<ProductWithAudit>({
    resolver: zodResolver(selectedProduct ? updateProductSchema : createProductSchema),
    defaultValues: {
      code: "",
      name: "",
      status: "draft",
      registrationNumber: "",
      dosageForm: "",
      categoryId: undefined,
      description: ""
    }
  });

  // Filter and sort products
  const filteredProducts = products.filter(product => {
    const matchesSearch = 
      searchTerm === "" || 
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      product.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()));
      
    const matchesCategory = filterCategory === "" || (product.categoryId?.toString() === filterCategory);
    const matchesStatus = filterStatus === "" || product.status === filterStatus;
    
    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Sort the filtered products
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    let aValue = a[sortColumn as keyof Product];
    let bValue = b[sortColumn as keyof Product];
    
    // Handle nullish values
    if (aValue === null || aValue === undefined) aValue = '';
    if (bValue === null || bValue === undefined) bValue = '';
    
    // Compare based on sort direction
    const comparison = String(aValue).localeCompare(String(bValue));
    return sortDirection === 'asc' ? comparison : -comparison;
  });

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: async (data: ProductWithAudit & { reason?: string }) => {
      // Thêm active ingredients vào dữ liệu
      const productData = {
        ...data,
        activeIngredients: productIngredients
      };
      
      console.log("Gửi dữ liệu lên server:", productData);
      
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData)
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Lỗi khi tạo sản phẩm');
      }
      
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Sản phẩm đã được tạo thành công",
        description: "Sản phẩm mới đã được thêm vào hệ thống",
        variant: "default",
      });
      setShowProductForm(false);
      setProductIngredients([]);
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Lỗi khi tạo sản phẩm",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Update product mutation
  const updateProductMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: ProductWithAudit & { reason?: string, activeIngredients?: ProductIngredient[] } }) => {
      // Thêm active ingredients vào dữ liệu
      const productData = {
        ...data,
        activeIngredients: productIngredients
      };
      
      const response = await apiRequest('PUT', `/api/products/${id}`, productData);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Sản phẩm đã được cập nhật",
        description: "Thông tin sản phẩm đã được cập nhật thành công",
        variant: "default",
      });
      setShowProductForm(false);
      setProductIngredients([]);
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Lỗi khi cập nhật sản phẩm",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest('DELETE', `/api/products/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Sản phẩm đã được xóa",
        description: "Sản phẩm đã được xóa khỏi hệ thống",
        variant: "default",
      });
      setShowDeleteConfirm(false);
      setSelectedProduct(null);
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Lỗi khi xóa sản phẩm",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Audit reason dialog state
  const [showAuditDialog, setShowAuditDialog] = useState(false);
  const [auditDialogTitle, setAuditDialogTitle] = useState('');
  const [auditCallback, setAuditCallback] = useState<((reason: string) => void) | null>(null);
  
  // Handle form submission
  const onSubmit = async (data: any) => {
    // Kiểm tra xem đã thêm hoạt chất cho sản phẩm chưa
    if (productIngredients.length === 0) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng thêm ít nhất một hoạt chất cho sản phẩm",
        variant: "destructive",
      });
      return;
    }
    
    console.log("Form submitted, asking for reason");
    
    // Chuẩn bị dữ liệu form cùng với active ingredients
    const formData = {
      ...data,
      activeIngredients: productIngredients
    };
    
    // Sử dụng native alert để yêu cầu lý do
    const promptMessage = selectedProduct 
      ? "Nhập lý do thay đổi sản phẩm (bắt buộc):" 
      : "Nhập lý do tạo mới sản phẩm (bắt buộc):";
    
    const reason = prompt(promptMessage);
    console.log("User entered reason:", reason);
    
    if (!reason) {
      toast({
        title: "Thao tác bị hủy",
        description: "Bạn chưa nhập lý do cho thao tác này",
        variant: "destructive",
      });
      return;
    }
    
    try {
      if (selectedProduct) {
        console.log("Updating product with reason:", reason);
        const response = await fetch(`/api/products/${selectedProduct.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ ...formData, reason })
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Lỗi khi cập nhật sản phẩm');
        }
        
        toast({
          title: "Thành công",
          description: "Sản phẩm đã được cập nhật",
        });
      } else {
        console.log("Creating product with reason:", reason);
        const response = await fetch('/api/products', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ ...formData, reason })
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Lỗi khi tạo sản phẩm');
        }
        
        toast({
          title: "Thành công",
          description: "Sản phẩm đã được tạo thành công",
        });
      }
      
      // Đóng form và làm mới danh sách sản phẩm
      setShowProductForm(false);
      // Reload sản phẩm
      window.location.reload();
    } catch (error) {
      console.error("Error submitting form:", error);
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Đã xảy ra lỗi",
        variant: "destructive",
      });
    }
  };
  
  // Fetch active ingredients
  useEffect(() => {
    const fetchActiveIngredients = async () => {
      try {
        const response = await fetch('/api/active-ingredients');
        if (!response.ok) {
          throw new Error('Failed to fetch active ingredients');
        }
        const data = await response.json();
        setActiveIngredients(data);
      } catch (error) {
        console.error('Error fetching active ingredients:', error);
      }
    };
    
    fetchActiveIngredients();
  }, []);

  // Reset form when selected product changes
  useEffect(() => {
    if (selectedProduct) {
      form.reset({
        code: selectedProduct.code,
        name: selectedProduct.name,
        status: selectedProduct.status,
        registrationNumber: selectedProduct.registrationNumber || "",
        dosageForm: selectedProduct.dosageForm || "",
        categoryId: selectedProduct.categoryId,
        description: selectedProduct.description || ""
      });
      
      // Load active ingredients if available
      if (selectedProduct.activeIngredients && Array.isArray(selectedProduct.activeIngredients)) {
        setProductIngredients(selectedProduct.activeIngredients);
      } else {
        setProductIngredients([]);
      }
    } else {
      form.reset({
        code: "",
        name: "",
        status: "draft",
        registrationNumber: "",
        dosageForm: "",
        categoryId: undefined,
        description: ""
      });
      setProductIngredients([]);
    }
  }, [selectedProduct, form]);

  const handleAddIngredient = () => {
    if (!selectedIngredient || !quantity || !unit) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng chọn hoạt chất, nhập số lượng và đơn vị",
        variant: "destructive",
      });
      return;
    }
    
    const ingredient = activeIngredients.find(ing => ing.id === selectedIngredient);
    if (!ingredient) return;
    
    // Check if ingredient already exists
    if (productIngredients.some(ing => ing.activeIngredientId === selectedIngredient)) {
      toast({
        title: "Hoạt chất đã tồn tại",
        description: "Hoạt chất này đã được thêm vào sản phẩm",
        variant: "destructive",
      });
      return;
    }
    
    const newIngredient = {
      activeIngredientId: ingredient.id,
      name: ingredient.name,
      quantity: parseFloat(quantity),
      unit: unit
    };
    
    setProductIngredients([...productIngredients, newIngredient]);
    setSelectedIngredient(0);
    setQuantity("");
  };
  
  const handleRemoveIngredient = (index: number) => {
    const newIngredients = [...productIngredients];
    newIngredients.splice(index, 1);
    setProductIngredients(newIngredients);
  };
  
  // Tạo mới hoạt chất
  const handleCreateIngredient = async () => {
    try {
      if (!newIngredientData.code || !newIngredientData.name) {
        toast({
          title: "Thiếu thông tin",
          description: "Vui lòng nhập mã và tên hoạt chất",
          variant: "destructive",
        });
        return;
      }
      
      // Gọi Modal hỏi lý do (đơn giản bằng prompt)
      const reason = window.prompt("Nhập lý do tạo hoạt chất mới (bắt buộc):");
      if (!reason) {
        toast({
          title: "Bị hủy",
          description: "Bạn chưa nhập lý do nên thao tác bị hủy",
          variant: "destructive",
        });
        return;
      }
      
      try {
        const response = await fetch('/api/active-ingredients', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            code: newIngredientData.code,
            name: newIngredientData.name,
            casNumber: newIngredientData.casNumber || null,
            molecularFormula: newIngredientData.molecularFormula || null,
            molecularWeight: newIngredientData.molecularWeight ? parseFloat(newIngredientData.molecularWeight) : null,
            description: newIngredientData.description || null,
            reason: reason
          }),
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Lỗi khi tạo hoạt chất');
        }
        
        const newIngredient = await response.json();
        
        // Add to active ingredients list
        setActiveIngredients([...activeIngredients, newIngredient]);
        
        // Select the new ingredient
        setSelectedIngredient(newIngredient.id);
        
        // Reset form
        setNewIngredientData({
          code: '',
          name: '',
          casNumber: '',
          molecularFormula: '',
          molecularWeight: '',
          description: ''
        });
        
        setShowActiveIngredientForm(false);
        
        toast({
          title: "Thành công",
          description: "Hoạt chất đã được tạo thành công",
        });
      } catch (error) {
        toast({
          title: "Lỗi",
          description: error instanceof Error ? error.message : "Lỗi khi tạo hoạt chất",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Lỗi khi tạo hoạt chất",
        variant: "destructive",
      });
    }
  };

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const renderStatusBadge = (status: string) => {
    switch(status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800">Đang sử dụng</Badge>;
      case 'inactive':
        return <Badge className="bg-gray-100 text-gray-800">Không sử dụng</Badge>;
      case 'draft':
        return <Badge className="bg-blue-100 text-blue-800">Bản nháp</Badge>;
      case 'development':
        return <Badge className="bg-yellow-100 text-yellow-800">Đang phát triển</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="container p-6 mx-auto">
      {/* Audit Reason Dialog */}
      <AuditReasonDialog
        isOpen={showAuditDialog}
        title={auditDialogTitle}
        onClose={() => setShowAuditDialog(false)}
        onConfirm={(reason) => {
          if (auditCallback) {
            auditCallback(reason);
            setShowAuditDialog(false);
          }
        }}
      />
      
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý sản phẩm</h1>
          <p className="text-gray-500 mt-1">Quản lý thông tin sản phẩm và hoạt chất</p>
        </div>
        
        <div className="flex gap-2">
          <Button 
            onClick={() => {
              setSelectedProduct(null);
              setShowProductForm(true);
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            <span className="text-sm">Thêm sản phẩm</span>
          </Button>
        </div>
      </div>
      
      {/* Toolbar */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex justify-between items-center">
            <div className="flex gap-2 items-center">
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-3 text-gray-400" />
                <Input
                  placeholder="Tìm kiếm..."
                  className="pl-9 w-64"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              <Button 
                variant="outline"
                onClick={() => setFilterOpen(!filterOpen)}
                className="p-2"
              >
                <Filter className="h-4 w-4 mr-2" />
                <span className="text-sm">Lọc</span>
              </Button>
            </div>
            
            <div className="flex gap-2">
              <Button variant="outline" className="p-2">
                <Upload className="h-4 w-4 mr-2" />
                <span className="text-sm">Import</span>
              </Button>
              
              <Button variant="outline" className="p-2">
                <Download className="h-4 w-4 mr-2" />
                <span className="text-sm">Export</span>
              </Button>
            </div>
          </div>
          
          {filterOpen && (
            <div className="mt-4 pt-4 border-t">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <FormLabel>Danh mục</FormLabel>
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger>
                      <SelectValue placeholder="Tất cả danh mục" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Tất cả danh mục</SelectItem>
                      <SelectItem value="1">Thuốc viên</SelectItem>
                      <SelectItem value="2">Thuốc nước</SelectItem>
                      <SelectItem value="3">Thuốc bôi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <FormLabel>Trạng thái</FormLabel>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="Tất cả trạng thái" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Tất cả trạng thái</SelectItem>
                      <SelectItem value="active">Đang sử dụng</SelectItem>
                      <SelectItem value="inactive">Không sử dụng</SelectItem>
                      <SelectItem value="draft">Bản nháp</SelectItem>
                      <SelectItem value="development">Đang phát triển</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="flex justify-end mt-4">
                <Button 
                  variant="outline" 
                  className="mr-2"
                  onClick={() => {
                    setFilterCategory("");
                    setFilterStatus("");
                  }}
                >
                  Đặt lại
                </Button>
                <Button onClick={() => setFilterOpen(false)}>
                  Áp dụng
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Products Table */}
      <Card>
        {productsLoading ? (
          <CardContent className="p-10 text-center">
            <p>Đang tải dữ liệu...</p>
          </CardContent>
        ) : sortedProducts.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[150px]">
                  <div 
                    className="flex items-center cursor-pointer"
                    onClick={() => handleSort('code')}
                  >
                    Mã sản phẩm
                  </div>
                </TableHead>
                <TableHead>
                  <div 
                    className="flex items-center cursor-pointer"
                    onClick={() => handleSort('name')}
                  >
                    Tên sản phẩm
                  </div>
                </TableHead>
                <TableHead>
                  <div 
                    className="flex items-center cursor-pointer"
                    onClick={() => handleSort('dosageForm')}
                  >
                    Dạng bào chế
                  </div>
                </TableHead>
                <TableHead>
                  <div 
                    className="flex items-center cursor-pointer"
                    onClick={() => handleSort('status')}
                  >
                    Trạng thái
                  </div>
                </TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedProducts.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="font-medium">
                    <div>{product.code}</div>
                    <div className="text-xs text-gray-500">{product.registrationNumber}</div>
                  </TableCell>
                  <TableCell>{product.name}</TableCell>
                  <TableCell>{product.dosageForm}</TableCell>
                  <TableCell>{renderStatusBadge(product.status)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end space-x-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => {
                          setSelectedProduct(product);
                          setShowProductForm(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => {
                          setSelectedProduct(product);
                          setShowDeleteConfirm(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <CardContent className="p-10 text-center">
            <p>Không có sản phẩm nào. Hãy tạo sản phẩm mới.</p>
            <Button 
              onClick={() => {
                setSelectedProduct(null);
                setShowProductForm(true);
              }}
              className="mt-4"
            >
              <Plus className="h-4 w-4 mr-2" />
              Thêm sản phẩm
            </Button>
          </CardContent>
        )}
      </Card>
      
      {/* Product Form Dialog */}
      <Dialog open={showProductForm} onOpenChange={setShowProductForm}>
        <DialogContent className="sm:max-w-[630px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedProduct ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm mới"}</DialogTitle>
            <DialogDescription>
              {selectedProduct 
                ? "Cập nhật thông tin cho sản phẩm đã chọn." 
                : "Điền thông tin để tạo sản phẩm mới."}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mã sản phẩm</FormLabel>
                      <FormControl>
                        <Input placeholder="Nhập mã sản phẩm" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tên sản phẩm</FormLabel>
                      <FormControl>
                        <Input placeholder="Nhập tên sản phẩm" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="registrationNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Số đăng ký</FormLabel>
                      <FormControl>
                        <Input placeholder="Nhập số đăng ký" value={field.value || ''} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="dosageForm"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dạng bào chế</FormLabel>
                      <FormControl>
                        <Input placeholder="Nhập dạng bào chế" value={field.value || ''} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="categoryId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Danh mục</FormLabel>
                      <Select
                        onValueChange={(value) => field.onChange(parseInt(value))}
                        value={field.value?.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn danh mục" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="1">Thuốc viên</SelectItem>
                          <SelectItem value="2">Thuốc nước</SelectItem>
                          <SelectItem value="3">Thuốc bôi</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Trạng thái</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn trạng thái" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="draft">Bản nháp</SelectItem>
                          <SelectItem value="active">Đang sử dụng</SelectItem>
                          <SelectItem value="inactive">Không sử dụng</SelectItem>
                          <SelectItem value="development">Đang phát triển</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mô tả</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Nhập mô tả sản phẩm"
                        className="min-h-[60px]"
                        value={field.value || ''}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div>
                <div className="flex justify-between items-center mb-2">
                  <Label className="text-base">Hoạt chất</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowActiveIngredientForm(true)}
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Tạo hoạt chất mới
                  </Button>
                </div>
                
                <div className="border rounded-md p-3">
                  {/* List of added ingredients */}
                  {productIngredients.length > 0 ? (
                    <div className="mb-3">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-2 py-1 text-left">Hoạt chất</th>
                            <th className="px-2 py-1 text-left">Số lượng</th>
                            <th className="px-2 py-1 text-left">Đơn vị</th>
                            <th className="px-2 py-1 text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody>
                          {productIngredients.map((ing, index) => (
                            <tr key={index} className="border-t">
                              <td className="px-2 py-1">{ing.name}</td>
                              <td className="px-2 py-1">{ing.quantity}</td>
                              <td className="px-2 py-1">{ing.unit}</td>
                              <td className="px-2 py-1 text-right">
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  onClick={() => handleRemoveIngredient(index)}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-2 text-gray-500 text-sm">
                      Chưa có hoạt chất nào. Vui lòng thêm hoạt chất cho sản phẩm.
                    </div>
                  )}
                  
                  {/* Add ingredient form */}
                  <div className="grid grid-cols-3 gap-2 items-end mt-2">
                    <div>
                      <Label htmlFor="active-ingredient" className="text-xs">Hoạt chất</Label>
                      <Select
                        value={selectedIngredient.toString()}
                        onValueChange={(value) => setSelectedIngredient(parseInt(value))}
                      >
                        <SelectTrigger id="active-ingredient">
                          <SelectValue placeholder="Chọn hoạt chất" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeIngredients.map((ingredient) => (
                            <SelectItem key={ingredient.id} value={ingredient.id.toString()}>
                              {ingredient.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label htmlFor="quantity" className="text-xs">Số lượng</Label>
                      <Input
                        id="quantity"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        type="number"
                        placeholder="Số lượng"
                      />
                    </div>
                    
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <Label htmlFor="unit" className="text-xs">Đơn vị</Label>
                        <Select
                          value={unit}
                          onValueChange={setUnit}
                        >
                          <SelectTrigger id="unit">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="mg">mg</SelectItem>
                            <SelectItem value="g">g</SelectItem>
                            <SelectItem value="mcg">mcg</SelectItem>
                            <SelectItem value="ml">ml</SelectItem>
                            <SelectItem value="%">%</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <Button 
                        type="button"
                        onClick={handleAddIngredient}
                      >
                        Thêm
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowProductForm(false)}>Hủy</Button>
                <Button type="submit">{selectedProduct ? "Cập nhật" : "Tạo mới"}</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Active Ingredient Form Dialog */}
      <Dialog open={showActiveIngredientForm} onOpenChange={setShowActiveIngredientForm}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Thêm hoạt chất mới</DialogTitle>
            <DialogDescription>
              Điền thông tin để tạo hoạt chất mới.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="new-ingredient-code">Mã hoạt chất</Label>
                <Input
                  id="new-ingredient-code"
                  value={newIngredientData.code}
                  onChange={(e) => setNewIngredientData({...newIngredientData, code: e.target.value})}
                  placeholder="Ví dụ: PAR"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="new-ingredient-name">Tên hoạt chất</Label>
                <Input
                  id="new-ingredient-name"
                  value={newIngredientData.name}
                  onChange={(e) => setNewIngredientData({...newIngredientData, name: e.target.value})}
                  placeholder="Ví dụ: Paracetamol"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="new-ingredient-cas">Số CAS</Label>
                <Input
                  id="new-ingredient-cas"
                  value={newIngredientData.casNumber}
                  onChange={(e) => setNewIngredientData({...newIngredientData, casNumber: e.target.value})}
                  placeholder="Ví dụ: 103-90-2"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="new-ingredient-formula">Công thức phân tử</Label>
                <Input
                  id="new-ingredient-formula"
                  value={newIngredientData.molecularFormula}
                  onChange={(e) => setNewIngredientData({...newIngredientData, molecularFormula: e.target.value})}
                  placeholder="Ví dụ: C8H9NO2"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="new-ingredient-weight">Khối lượng phân tử</Label>
                <Input
                  id="new-ingredient-weight"
                  type="number"
                  value={newIngredientData.molecularWeight}
                  onChange={(e) => setNewIngredientData({...newIngredientData, molecularWeight: e.target.value})}
                  placeholder="Ví dụ: 151.16"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="new-ingredient-description">Mô tả</Label>
              <Textarea
                id="new-ingredient-description"
                value={newIngredientData.description}
                onChange={(e) => setNewIngredientData({...newIngredientData, description: e.target.value})}
                placeholder="Mô tả thêm về hoạt chất"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowActiveIngredientForm(false)}>Hủy</Button>
            <Button type="button" onClick={handleCreateIngredient}>Tạo hoạt chất</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Xác nhận xóa sản phẩm</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa sản phẩm này không? Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>Hủy</Button>
            <Button 
              variant="destructive" 
              onClick={() => {
                if (selectedProduct) {
                  // Hiển thị dialog nhập lý do audit
                  setAuditDialogTitle("Nhập lý do xóa sản phẩm (bắt buộc)");
                  setAuditCallback(() => (reason: string) => {
                    const id = selectedProduct.id;
                    
                    // Add reason before deleting
                    fetch(`/api/products/${id}/audit`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ action: 'delete', reason })
                    }).then(() => {
                      deleteProductMutation.mutate(id);
                    });
                  });
                  setShowAuditDialog(true);
                }
              }}
            >
              Xóa sản phẩm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProductPage;
