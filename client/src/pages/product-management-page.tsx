import React, { useState, useEffect, useId } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Link, useLocation } from 'wouter';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
import * as z from 'zod';
import { Search, Plus, Filter, Edit, Trash2, FileText, Download, Upload, ChevronDown, ChevronUp, Copy, Trash, History, Clock } from 'lucide-react';
import MainLayout from '@/components/layout/MainLayout';

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

import { insertProductSchema, Product, ActiveIngredient, ProductActiveIngredient } from '@shared/schema';

// Custom schema với audit reason
const productWithAuditSchema = insertProductSchema
  .extend({
    auditReason: z.string().min(1, { message: "Vui lòng nhập lý do thay đổi" }),
    activeIngredients: z.array(
      z.object({
        activeIngredientId: z.number(),
        quantity: z.string().optional(),
        unit: z.string().optional(),
      })
    ).optional(),
  });

type ProductWithAudit = z.infer<typeof productWithAuditSchema>;
type ProductActiveIngredientField = {
  id: string;
  activeIngredientId?: number;
  quantity?: string;
  unit?: string;
};

const ProductManagementPage = () => {
  const [activeTab, setActiveTab] = useState('products');
  const [ingredientTypeTab, setIngredientTypeTab] = useState('chemical'); // 'chemical' hoặc 'herbal'
  
  // Theo dõi và lưu lại trạng thái active tab cho tab hoạt chất
  useEffect(() => {
    const savedIngredientType = localStorage.getItem('ingredientTypeTab');
    if (savedIngredientType === 'chemical' || savedIngredientType === 'herbal') {
      setIngredientTypeTab(savedIngredientType);
    }
  }, []);
  
  // Lưu loại hoạt chất vào localStorage khi thay đổi
  useEffect(() => {
    localStorage.setItem('ingredientTypeTab', ingredientTypeTab);
  }, [ingredientTypeTab]);
  const [activeIngredients, setActiveIngredients] = useState<ActiveIngredient[]>([]);
  const [selectedActiveIngredient, setSelectedActiveIngredient] = useState<Partial<ActiveIngredient> | null>(null);
  const [showActiveIngredientForm, setShowActiveIngredientForm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [showProductForm, setShowProductForm] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterCategory, setFilterCategory] = useState("");
  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false);
  const [deleteConfirmIngredient, setDeleteConfirmIngredient] = useState<ActiveIngredient | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [showAuditTrail, setShowAuditTrail] = useState(false);
  const [selectedItemForAudit, setSelectedItemForAudit] = useState<any>(null);
  
  // Sử dụng cho form products active ingredients
  const [productActiveIngredientFields, setProductActiveIngredientFields] = useState<ProductActiveIngredientField[]>([]);
  const [filterStatus, setFilterStatus] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortColumn, setSortColumn] = useState('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [location, navigate] = useLocation();
  const { toast } = useToast();
  
  // Quản lý hiển thị của các cột
  const [visibleColumns, setVisibleColumns] = useState({
    index: true,
    name: true,
    ingredients: true,
    dosageForm: true,
    code: true,
    researcher: true,
    actions: true
  });
  const queryClient = useQueryClient();

  // Fetch products
  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ['/api/products'],
  });
  
  // Fetch product active ingredients
  const { data: productActiveIngredientsData = [], refetch: refetchProductActiveIngredients } = useQuery<ProductActiveIngredient[]>({
    queryKey: ['/api/product-active-ingredients'],
    queryFn: async () => {
      // Lấy danh sách tất cả các active ingredients của tất cả sản phẩm
      const productIds = products.map(p => p.id);
      const allIngredients: ProductActiveIngredient[] = [];
      
      // Fetch active ingredients cho từng sản phẩm
      for (const productId of productIds) {
        try {
          const response = await fetch(`/api/products/${productId}/active-ingredients`, {
            credentials: 'include'
          });
          if (response.ok) {
            const data = await response.json();
            allIngredients.push(...data);
          }
        } catch (error) {
          console.error(`Error fetching active ingredients for product ${productId}:`, error);
        }
      }
      
      return allIngredients;
    },
    enabled: products.length > 0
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
    mutationFn: async (data: any) => {
      // Dùng fetch trực tiếp để dễ debug
      const apiData = {
        ...data,
        reason: data.reason || data.auditReason || "Tạo sản phẩm mới",
        createdBy: 1 // Hardcode ID admin
      };
      
      // Đảm bảo các trường bắt buộc có giá trị
      if (!apiData.code || !apiData.name || !apiData.status) {
        throw new Error("Vui lòng nhập đầy đủ thông tin bắt buộc: Mã, Tên, Trạng thái");
      }
      
      // Đảm bảo trường createdBy luôn có giá trị
      apiData.createdBy = apiData.createdBy || 1;
      
      console.log("API data to be sent:", JSON.stringify(apiData, null, 2));
      
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiData),
        credentials: 'include'
      });
      
      console.log("API response status:", response.status);

      // Handle error responses
      if (!response.ok) {
        const text = await response.text();
        console.error("Error response:", text);
        
        // Try to parse as JSON for structured error
        try {
          const errorJson = JSON.parse(text);
          
          // Kiểm tra lỗi mã sản phẩm trùng lặp
          if (errorJson.details && errorJson.details.includes && 
              errorJson.details.includes("UNIQUE constraint failed: products.code")) {
            throw new Error("Mã sản phẩm đã tồn tại. Vui lòng chọn mã khác.");
          } else if (errorJson.details && errorJson.details.includes && 
                     errorJson.details.includes("SQLITE_CONSTRAINT_UNIQUE")) {
            throw new Error("Mã sản phẩm đã tồn tại. Vui lòng chọn mã khác.");
          }
          
          throw new Error(errorJson.message || "Unknown error");
        } catch (e) {
          // If not JSON or already an Error, use that
          if (e instanceof Error) {
            throw e;
          }
          // If not JSON and not already an Error, use text as error
          throw new Error(`Error ${response.status}: ${text}`);
        }
      }
      
      // If response is OK, parse JSON
      return await response.json();
    },
    onSuccess: (data) => {
      console.log("Product created successfully:", data);
      toast({
        title: "Sản phẩm đã được tạo thành công",
        description: "Sản phẩm mới đã được thêm vào hệ thống",
        variant: "default",
      });
      setShowProductForm(false);
      // Làm mới danh sách sản phẩm và hoạt chất
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      refetchProductActiveIngredients();
    },
    onError: (error: Error) => {
      console.error("Error creating product:", error);
      toast({
        title: "Lỗi khi tạo sản phẩm",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Update product mutation
  const updateProductMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: any }) => {
      const response = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        credentials: 'include'
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `Failed to update product: ${response.status}`);
      }
      
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Sản phẩm đã được cập nhật",
        description: "Thông tin sản phẩm đã được cập nhật thành công",
        variant: "default",
      });
      setShowProductForm(false);
      // Làm mới danh sách sản phẩm và hoạt chất
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      refetchProductActiveIngredients();
    },
    onError: (error: Error) => {
      console.error("Error updating product:", error);
      toast({
        title: "Lỗi khi cập nhật sản phẩm",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: async (data: { id: number, reason: string }) => {
      console.log("Deleting product with data:", data);
      const response = await fetch(`/api/products/${data.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: data.reason }),
        credentials: 'include'
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `Failed to delete product: ${response.status}`);
      }
      
      return true;
    },
    onSuccess: () => {
      toast({
        title: "Sản phẩm đã được xóa",
        description: "Sản phẩm đã được xóa khỏi hệ thống",
        variant: "default",
      });
      setShowDeleteConfirm(false);
      setSelectedProduct(null);
      // Làm mới danh sách sản phẩm và hoạt chất
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      refetchProductActiveIngredients();
    },
    onError: (error: Error) => {
      console.error("Error deleting product:", error);
      toast({
        title: "Lỗi khi xóa sản phẩm",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Form for adding/editing products
  const form = useForm<ProductWithAudit>({
    resolver: zodResolver(productWithAuditSchema),
    defaultValues: {
      code: "",
      name: "",
      status: "draft",
      registrationNumber: "",
      dosageForm: "",
      categoryId: undefined,
      description: "",
      auditReason: ""
    }
  });

  // Handle form submission
  const onSubmit = (data: ProductWithAudit) => {
    console.log("Form submitted with data:", data);
    console.log("Active ingredients:", productActiveIngredientFields);
    
    try {
      // Kiểm tra dữ liệu bắt buộc
      if (!data.code || !data.name || !data.status) {
        toast({
          title: "Thiếu thông tin",
          description: "Vui lòng nhập đầy đủ mã, tên và trạng thái sản phẩm",
          variant: "destructive",
        });
        return;
      }
      
      // Kiểm tra lý do audit
      if (!data.auditReason) {
        toast({
          title: "Thiếu thông tin",
          description: "Vui lòng nhập lý do thay đổi",
          variant: "destructive",
        });
        return;
      }

      if (selectedProduct) {
        // Cập nhật sản phẩm đã có
        const apiData = {
          ...data,
          reason: data.auditReason,
          researcherId: data.researcherId || null,
          qualityManagerId: data.qualityManagerId || null,
          categoryId: data.categoryId || null,
          activeIngredients: productActiveIngredientFields
        };
        console.log("Sending data to update product:", apiData);
        updateProductMutation.mutate({ 
          id: selectedProduct.id, 
          data: apiData 
        });
      } else {
        // Tạo sản phẩm mới bằng mutation
        const apiData = {
          ...data,
          reason: data.auditReason,
          createdBy: 1, // Hardcode tạm thời
          researcherId: data.researcherId || null,
          qualityManagerId: data.qualityManagerId || null,
          categoryId: data.categoryId || null,
          activeIngredients: productActiveIngredientFields,
          status: data.status || "draft" // Đảm bảo status luôn có giá trị
        };
        console.log("Sending data to create product:", apiData);
        createProductMutation.mutate(apiData);
      }
    } catch (error) {
      console.error("Caught error during submit:", error);
      toast({
        title: "Lỗi",
        description: "Có lỗi xảy ra khi xử lý form",
        variant: "destructive",
      });
    }
  };

  // Reset form when selected product changes
  useEffect(() => {
    if (selectedProduct) {
      // 1. Reset form cho thông tin cơ bản sản phẩm
      form.reset({
        code: selectedProduct.code,
        name: selectedProduct.name,
        status: selectedProduct.status,
        registrationNumber: selectedProduct.registrationNumber || "",
        dosageForm: selectedProduct.dosageForm || "",
        categoryId: selectedProduct.categoryId,
        description: selectedProduct.description || "",
        researcherId: selectedProduct.researcherId,
        qualityManagerId: selectedProduct.qualityManagerId,
        auditReason: ""
      });

      // 2. Load thông tin hoạt chất của sản phẩm
      const loadProductActiveIngredients = async () => {
        try {
          const response = await fetch(`/api/products/${selectedProduct.id}/active-ingredients`);
          if (response.ok) {
            const data = await response.json();
            console.log("Loaded active ingredients for product:", data);
            
            // Chuyển đổi dữ liệu API thành dạng phù hợp cho form
            const formattedIngredients = data.map((item: any) => ({
              id: `ai-${item.id}`,
              activeIngredientId: item.activeIngredientId,
              quantity: item.quantity?.toString() || '',
              unit: item.unit || ''
            }));
            
            // Cập nhật state với thông tin hoạt chất
            setProductActiveIngredientFields(formattedIngredients);
          }
        } catch (error) {
          console.error("Error loading product active ingredients:", error);
          toast({
            title: "Lỗi",
            description: "Không thể tải thông tin hoạt chất của sản phẩm",
            variant: "destructive",
          });
        }
      };
      
      loadProductActiveIngredients();
    } else {
      // Reset form và hoạt chất khi tạo sản phẩm mới
      form.reset({
        code: "",
        name: "",
        status: "draft",
        registrationNumber: "",
        dosageForm: "",
        categoryId: undefined,
        description: "",
        researcherId: undefined,
        qualityManagerId: undefined,
        auditReason: ""
      });
      setProductActiveIngredientFields([]);
    }
  }, [selectedProduct, form, toast]);

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const renderSortIcon = (column: string) => {
    if (sortColumn !== column) return <ChevronDown className="h-4 w-4 text-gray-400" />;
    
    return sortDirection === 'asc' 
      ? <ChevronUp className="h-4 w-4 text-blue-600" />
      : <ChevronDown className="h-4 w-4 text-blue-600" />;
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
  
  // Fetch users - thêm query để lấy danh sách người dùng
  const { data: users = [] } = useQuery<any[]>({
    queryKey: ['/api/users'],
  });
  
  // Hàm lấy tên đầy đủ của NCV từ danh sách user 
  const getResearcherName = (researcherId?: number | null) => {
    if (!researcherId) return "—";
    
    const researcher = users.find(user => user.id === researcherId);
    return researcher ? researcher.fullName : "—";
  };
  
  // Hàm lấy tên đầy đủ của KNV từ danh sách user
  const getQualityManagerName = (qualityManagerId?: number | null) => {
    if (!qualityManagerId) return "—";
    
    const manager = users.find(user => user.id === qualityManagerId);
    return manager ? manager.fullName : "—";
  };
  
  // Xử lý thêm hoạt chất vào form
  const addActiveIngredient = () => {
    setProductActiveIngredientFields([
      ...productActiveIngredientFields,
      {
        id: `ai-${Date.now()}`,
        activeIngredientId: undefined,
        quantity: '',
        unit: ''
      }
    ]);
  };
  
  // Xử lý xóa hoạt chất khỏi form
  const removeActiveIngredient = (index: number) => {
    const updatedFields = [...productActiveIngredientFields];
    updatedFields.splice(index, 1);
    setProductActiveIngredientFields(updatedFields);
  };
  
  // Xử lý thay đổi giá trị hoạt chất
  const handleActiveIngredientChange = (index: number, field: string, value: any) => {
    const updatedFields = [...productActiveIngredientFields];
    updatedFields[index] = {
      ...updatedFields[index],
      [field]: value
    };
    setProductActiveIngredientFields(updatedFields);
  };
  
  // Mở form để thêm hoạt chất mới
  const handleAddActiveIngredient = () => {
    setSelectedActiveIngredient({
      id: 0,
      name: '',
      code: '',
      manufacturer: '',
      testingStandard: '',
      casNumber: null,
      molecularFormula: null,
      molecularWeight: null,
      standardId: null,
      description: null,
      properties: null,
      createdAt: new Date(),
      updatedAt: null
    });
    setShowActiveIngredientForm(true);
  };
  
  // Fetch active ingredients whenever needed
  const fetchActiveIngredients = async () => {
    try {
      const response = await fetch('/api/active-ingredients');
      if (!response.ok) {
        throw new Error('Failed to fetch active ingredients');
      }
      const data = await response.json();
      console.log("Loaded active ingredients:", data);
      setActiveIngredients(data);
    } catch (error) {
      console.error('Error fetching active ingredients:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách hoạt chất",
        variant: "destructive",
      });
    }
  };
  
  // Hàm làm mới danh sách hoạt chất
  const refetchActiveIngredients = () => fetchActiveIngredients();
  
  // Mutation để xóa hoạt chất
  const deleteActiveIngredientMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: number, reason: string }) => {
      const response = await fetch(`/api/active-ingredients/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
        credentials: 'include'
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Không thể xóa hoạt chất');
      }
      
      return await response.json();
    },
    onSuccess: () => {
      // Đóng hộp thoại xác nhận
      setShowDeleteConfirmDialog(false);
      setDeleteConfirmIngredient(null);
      setDeleteReason('');
      
      // Hiển thị thông báo thành công
      toast({
        title: "Đã xóa hoạt chất",
        description: "Hoạt chất đã được xóa thành công",
        variant: "default",
      });
      
      // Cập nhật danh sách hoạt chất
      refetchActiveIngredients();
    },
    onError: (error: any) => {
      toast({
        title: "Lỗi",
        description: error.message || "Không thể xóa hoạt chất",
        variant: "destructive",
      });
    }
  });

  // Load active ingredients when tab is active or when product form is shown
  useEffect(() => {
    if (activeTab === 'active-ingredients' || showProductForm) {
      fetchActiveIngredients();
    }
  }, [activeTab, showProductForm, toast]);
  
  // Add load active ingredients immediately
  useEffect(() => {
    fetchActiveIngredients();
  }, []);
  
  // Thêm effect để tải lại danh sách hoạt chất của sản phẩm sau khi cập nhật
  useEffect(() => {
    if (products.length > 0) {
      refetchProductActiveIngredients();
    }
  }, [products, refetchProductActiveIngredients]);

  return (
    <MainLayout>
      <div className="container p-6 mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quản lý sản phẩm</h1>
            <p className="text-gray-500 mt-1">Quản lý thông tin sản phẩm và hoạt chất</p>
          </div>
        
        <div className="flex gap-2">
          <Button 
            variant={activeTab === 'products' ? "default" : "outline"}
            onClick={() => setActiveTab('products')}
          >
            Sản phẩm
          </Button>
          <Button 
            variant={activeTab === 'active-ingredients' ? "default" : "outline"}
            onClick={() => setActiveTab('active-ingredients')}
          >
            Hoạt chất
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
              
              <Button 
                onClick={() => {
                  if (activeTab === 'products') {
                    setSelectedProduct(null);
                    setShowProductForm(true);
                  } else if (activeTab === 'active-ingredients') {
                    setSelectedActiveIngredient(null);
                    setShowActiveIngredientForm(true);
                  }
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                <span className="text-sm">
                  {activeTab === 'products' ? 'Thêm sản phẩm mới' : 
                   activeTab === 'active-ingredients' ? 'Thêm hoạt chất mới' : 
                   'Thêm mới'}
                </span>
              </Button>
            </div>
          </div>
          
          {filterOpen && (
            <div className="mt-4 pt-4 border-t">
              {/* Create a filter form using useForm */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                    Danh mục
                  </label>
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger>
                      <SelectValue placeholder="Tất cả danh mục" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả danh mục</SelectItem>
                      <SelectItem value="1">Thuốc viên</SelectItem>
                      <SelectItem value="2">Thuốc nước</SelectItem>
                      <SelectItem value="3">Thuốc bôi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                    Trạng thái
                  </label>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="Tất cả trạng thái" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả trạng thái</SelectItem>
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
      
      {/* Content */}
      <Card>
        {activeTab === 'products' && (
          <div>
            {productsLoading ? (
              <CardContent className="p-10 text-center">
                <p>Đang tải dữ liệu...</p>
              </CardContent>
            ) : sortedProducts.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[60px]">TT</TableHead>
                    <TableHead>
                      <div 
                        className="flex items-center cursor-pointer"
                        onClick={() => handleSort('name')}
                      >
                        Tên sản phẩm {renderSortIcon('name')}
                      </div>
                    </TableHead>
                    <TableHead>Thành phần</TableHead>
                    <TableHead>
                      <div 
                        className="flex items-center cursor-pointer"
                        onClick={() => handleSort('dosageForm')}
                      >
                        Dạng bào chế {renderSortIcon('dosageForm')}
                      </div>
                    </TableHead>
                    <TableHead>
                      <div 
                        className="flex items-center cursor-pointer"
                        onClick={() => handleSort('code')}
                      >
                        Mã sản phẩm {renderSortIcon('code')}
                      </div>
                    </TableHead>
                    <TableHead>
                      <div 
                        className="flex items-center cursor-pointer"
                        onClick={() => handleSort('researcherId')}
                      >
                        Nghiên cứu viên phụ trách {renderSortIcon('researcherId')}
                      </div>
                    </TableHead>

                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedProducts.map((product, index) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">{index + 1}</TableCell>
                      <TableCell>{product.name}</TableCell>
                      <TableCell>
                        {productActiveIngredientsData
                          .filter(pai => pai.productId === product.id)
                          .map(pai => {
                            const ingredient = activeIngredients.find(ai => ai.id === pai.activeIngredientId);
                            if (ingredient) {
                              // Hiển thị đầy đủ thông tin: tên + hàm lượng + đơn vị
                              return `${ingredient.name} ${pai.quantity || ''} ${pai.unit || ''}`;
                            }
                            return '';
                          })
                          .filter(Boolean)
                          .join('; ') || '—'}
                      </TableCell>
                      <TableCell>{product.dosageForm || '—'}</TableCell>
                      <TableCell>{product.code}</TableCell>
                      <TableCell>{getResearcherName(product.researcherId)}</TableCell>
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
                            onClick={() => navigate(`/products/${product.id}`)}
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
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
          </div>
        )}
        
        {activeTab === 'active-ingredients' && (
          <CardContent className="p-10">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold">Quản lý hoạt chất</h3>
              
              <div className="flex gap-2">
                <Button 
                  variant={ingredientTypeTab === 'chemical' ? "default" : "outline"}
                  onClick={() => setIngredientTypeTab('chemical')}
                >
                  Hóa dược
                </Button>
                <Button 
                  variant={ingredientTypeTab === 'herbal' ? "default" : "outline"}
                  onClick={() => setIngredientTypeTab('herbal')}
                >
                  Dược liệu
                </Button>
              </div>
            </div>
            
            {/* Lọc hoạt chất theo loại đã chọn */}
            {activeIngredients.filter(ingredient => ingredient.type === ingredientTypeTab).length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã</TableHead>
                    <TableHead>Tên hoạt chất</TableHead>
                    {ingredientTypeTab === 'chemical' ? (
                      <>
                        <TableHead>Số CAS</TableHead>
                        <TableHead>Công thức phân tử</TableHead>
                        <TableHead>Khối lượng phân tử</TableHead>
                      </>
                    ) : (
                      <>
                        <TableHead>Tên Latin</TableHead>
                        <TableHead>Nguồn gốc</TableHead>
                      </>
                    )}
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeIngredients
                    .filter(ingredient => ingredient.type === ingredientTypeTab)
                    .map(ingredient => (
                    <TableRow key={ingredient.id}>
                      <TableCell className="font-medium">{ingredient.code}</TableCell>
                      <TableCell>{ingredient.name}</TableCell>
                      
                      {ingredientTypeTab === 'chemical' ? (
                        <>
                          <TableCell>{ingredient.casNumber || "—"}</TableCell>
                          <TableCell className="font-mono">{ingredient.molecularFormula || "—"}</TableCell>
                          <TableCell>{ingredient.molecularWeight ? `${ingredient.molecularWeight} g/mol` : "—"}</TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell>{ingredient.latinName || ingredient.latin_name || "Chưa có tên Latin"}</TableCell>
                          <TableCell>{ingredient.manufacturer || "—"}</TableCell>
                        </>
                      )}
                      
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => {
                              // Always pass full object including type and latinName
                              setSelectedActiveIngredient({ ...ingredient });
                              setShowActiveIngredientForm(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => {
                              // Duplicate the ingredient
                              const newIngredient = { 
                                ...ingredient,
                                id: undefined,
                                code: `${ingredient.code}_COPY`,
                                name: `${ingredient.name} (Sao chép)` 
                              };
                              setSelectedActiveIngredient(newIngredient);
                              setShowActiveIngredientForm(true);
                            }}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="text-red-500 hover:text-red-700" 
                            onClick={() => {
                              setDeleteConfirmIngredient(ingredient);
                              setShowDeleteConfirmDialog(true);
                            }}
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                          
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={async () => {
                              try {
                                setSelectedItemForAudit({
                                  id: ingredient.id,
                                  type: 'active_ingredient',
                                  name: ingredient.name
                                });
                                
                                // Fetch audit logs
                                const response = await fetch(`/api/active-ingredients/${ingredient.id}/audit-logs`, {
                                  credentials: 'include'
                                });
                                
                                if (response.ok) {
                                  const data = await response.json();
                                  setAuditLogs(data);
                                  setShowAuditTrail(true);
                                } else {
                                  toast({
                                    title: "Lỗi",
                                    description: "Không thể lấy lịch sử thay đổi",
                                    variant: "destructive",
                                  });
                                }
                              } catch (error) {
                                console.error("Error fetching audit logs:", error);
                                toast({
                                  title: "Lỗi",
                                  description: "Không thể lấy lịch sử thay đổi",
                                  variant: "destructive",
                                });
                              }
                            }}
                          >
                            <History className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-10">
                <p>Không có {ingredientTypeTab === 'chemical' ? 'hóa dược' : 'dược liệu'} nào. Hãy thêm mới.</p>
                <Button 
                  onClick={() => {
                    setSelectedActiveIngredient({
                      type: ingredientTypeTab,
                      code: '',
                      name: '',
                      manufacturer: '',
                      testingStandard: '',
                      description: '',
                    });
                    setShowActiveIngredientForm(true);
                  }}  
                  className="mt-4"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Thêm {ingredientTypeTab === 'chemical' ? 'hóa dược' : 'dược liệu'}
                </Button>
              </div>
            )}
          </CardContent>
        )}

        {activeTab === 'formulations' && (
          <CardContent className="p-10 text-center">
            <p>Tính năng quản lý công thức đang được phát triển.</p>
            <p className="mt-2 text-gray-500">Vui lòng quay lại sau.</p>
          </CardContent>
        )}
        
        {activeTab === 'standards' && (
          <CardContent className="p-10 text-center">
            <p>Tính năng quản lý tiêu chuẩn đang được phát triển.</p>
            <p className="mt-2 text-gray-500">Vui lòng quay lại sau.</p>
          </CardContent>
        )}
      </Card>
      
      {/* Product Form Dialog */}
      <Dialog open={showProductForm} onOpenChange={setShowProductForm}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedProduct ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm mới"}</DialogTitle>
            <DialogDescription>
              {selectedProduct 
                ? "Cập nhật thông tin cho sản phẩm đã chọn." 
                : "Điền thông tin để tạo sản phẩm mới."}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                        <Input placeholder="Nhập số đăng ký" {...field} value={field.value || ""} />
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
                        <Input placeholder="Nhập dạng bào chế" {...field} value={field.value || ""} />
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

                <FormField
                  control={form.control}
                  name="researcherId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nghiên cứu viên phụ trách</FormLabel>
                      <Select
                        onValueChange={(value) => field.onChange(parseInt(value))}
                        value={field.value?.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn nghiên cứu viên phụ trách" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {users.map((user: any) => (
                            <SelectItem key={user.id} value={user.id.toString()}>
                              {user.fullName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div>
                <div className="mb-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium">Hoạt chất</h3>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleAddActiveIngredient()}
                      className="flex items-center"
                    >
                      <Plus className="h-4 w-4 mr-1" /> Tạo hoạt chất mới
                    </Button>
                  </div>
                  
                  <div className="border rounded-md">
                    {productActiveIngredientFields.length > 0 ? (
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="bg-gray-50 text-left text-sm font-medium text-gray-600">
                            <th className="px-4 py-2 border-b">Hoạt chất</th>
                            <th className="px-4 py-2 border-b w-[120px]">Số lượng</th>
                            <th className="px-4 py-2 border-b w-[100px]">Đơn vị</th>
                            <th className="px-4 py-2 border-b w-[80px] text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody>
                          {productActiveIngredientFields.map((field, index) => (
                            <tr key={field.id} className="border-b last:border-b-0">
                              <td className="px-4 py-3">
                                <Select
                                  onValueChange={(value) => handleActiveIngredientChange(index, 'activeIngredientId', parseInt(value))}
                                  value={field.activeIngredientId?.toString() || ""}
                                >
                                  <SelectTrigger className="border-0 shadow-none focus:ring-0 p-0">
                                    <SelectValue placeholder="Chọn hoạt chất" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {activeIngredients && activeIngredients.length > 0 ? (
                                      activeIngredients.map(ingredient => (
                                        <SelectItem key={ingredient.id} value={ingredient.id.toString()}>
                                          {ingredient.name}
                                        </SelectItem>
                                      ))
                                    ) : (
                                      <div className="px-2 py-2 text-sm">Không có hoạt chất</div>
                                    )}
                                  </SelectContent>
                                </Select>
                              </td>
                              <td className="px-4 py-3">
                                <Input
                                  placeholder="Số lượng"
                                  className="border-0 shadow-none focus:ring-0 p-0"
                                  value={field.quantity || ""}
                                  onChange={(e) => handleActiveIngredientChange(index, 'quantity', e.target.value)}
                                />
                              </td>
                              <td className="px-4 py-3">
                                <Select
                                  onValueChange={(value) => handleActiveIngredientChange(index, 'unit', value)}
                                  value={field.unit || ""}
                                >
                                  <SelectTrigger className="border-0 shadow-none focus:ring-0 p-0">
                                    <SelectValue placeholder="Đơn vị" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="mg">mg</SelectItem>
                                    <SelectItem value="g">g</SelectItem>
                                    <SelectItem value="%">%</SelectItem>
                                  </SelectContent>
                                </Select>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeActiveIngredient(index)}
                                  className="h-8 w-8 p-0"
                                >
                                  <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div className="text-center py-4 text-gray-500">
                        Chưa có hoạt chất nào được thêm vào sản phẩm này
                      </div>
                    )}
                    <div className="flex justify-center p-3 border-t">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => addActiveIngredient()}
                        className="flex items-center"
                      >
                        <Plus className="h-4 w-4 mr-1" /> Thêm hoạt chất
                      </Button>
                    </div>
                  </div>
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
                          className="min-h-[100px]"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="auditReason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lý do thay đổi</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Nhập lý do thay đổi"
                        className="min-h-[60px]"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Thông tin này sẽ được lưu vào nhật ký kiểm toán.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowProductForm(false)}
                >
                  Hủy
                </Button>
                <Button 
                  type="button"
                  disabled={createProductMutation.isPending || updateProductMutation.isPending}
                  onClick={() => {
                    console.log("Submit button clicked", form.getValues());
                    const formValues = form.getValues();
                    
                    // Basic validation
                    if (!formValues.code || !formValues.name || !formValues.auditReason) {
                      toast({
                        title: "Thiếu thông tin",
                        description: "Vui lòng điền đầy đủ mã, tên sản phẩm và lý do thay đổi",
                        variant: "destructive",
                      });
                      return;
                    }
                    
                    // Directly call onSubmit with current form values
                    onSubmit(formValues);
                  }}
                >
                  {createProductMutation.isPending || updateProductMutation.isPending ? (
                    "Đang lưu..."
                  ) : (
                    selectedProduct ? "Cập nhật" : "Tạo mới"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Xác nhận xóa</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa sản phẩm <span className="font-semibold">{selectedProduct?.name}</span>? Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
              Lý do xóa
            </label>
            <Textarea 
              placeholder="Vui lòng nhập lý do xóa sản phẩm này"
              className="mt-2 min-h-[80px]"
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
            />
            <p className="text-sm text-muted-foreground mt-1">
              Thông tin này sẽ được lưu vào nhật ký kiểm toán
            </p>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteConfirm(false);
                setDeleteReason("");
              }}
            >
              Hủy
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!deleteReason.trim()) {
                  toast({
                    title: "Thiếu thông tin",
                    description: "Vui lòng nhập lý do xóa sản phẩm",
                    variant: "destructive",
                  });
                  return;
                }
                
                if (selectedProduct) {
                  deleteProductMutation.mutate({
                    id: selectedProduct.id,
                    reason: deleteReason.trim()
                  });
                }
              }}
              disabled={deleteProductMutation.isPending}
            >
              {deleteProductMutation.isPending ? "Đang xóa..." : "Xóa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Active Ingredient Delete Confirm Dialog */}
      <Dialog open={showDeleteConfirmDialog} onOpenChange={setShowDeleteConfirmDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Xác nhận xóa hoạt chất</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa hoạt chất này? Hành động này không thể được hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <h4 className="font-medium">Thông tin hoạt chất:</h4>
              <p><span className="font-medium">Mã:</span> {deleteConfirmIngredient?.code}</p>
              <p><span className="font-medium">Tên:</span> {deleteConfirmIngredient?.name}</p>
              <p><span className="font-medium">Loại:</span> {deleteConfirmIngredient?.type === 'herbal' ? 'Dược liệu' : 'Hóa dược'}</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Lý do xóa</label>
              <Textarea 
                placeholder="Nhập lý do xóa hoạt chất này" 
                className="min-h-[80px]"
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteConfirmDialog(false);
                setDeleteConfirmIngredient(null);
                setDeleteReason('');
              }}
            >
              Hủy
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!deleteReason.trim()) {
                  toast({
                    title: "Thiếu thông tin",
                    description: "Vui lòng nhập lý do xóa hoạt chất",
                    variant: "destructive",
                  });
                  return;
                }
                
                if (deleteConfirmIngredient) {
                  deleteActiveIngredientMutation.mutate({
                    id: deleteConfirmIngredient.id,
                    reason: deleteReason.trim()
                  });
                }
              }}
              disabled={deleteActiveIngredientMutation.isPending}
            >
              {deleteActiveIngredientMutation.isPending ? "Đang xóa..." : "Xóa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Audit Trail Dialog */}
      <Dialog open={showAuditTrail} onOpenChange={setShowAuditTrail}>
        <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Lịch sử thay đổi</DialogTitle>
            <DialogDescription>
              Lịch sử các thay đổi đã được thực hiện trên {selectedItemForAudit?.type === 'active_ingredient' ? 'hoạt chất' : 'mục'} này.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {auditLogs.length > 0 ? (
              <div className="space-y-4">
                {auditLogs.map((log, index) => (
                  <div key={index} className="border p-4 rounded-md bg-gray-50">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium">
                          {log.action === 'CREATE' && 'Tạo mới'}
                          {log.action === 'UPDATE' && 'Cập nhật'}
                          {log.action === 'DELETE' && 'Xóa'}
                        </p>
                        <p className="text-sm text-gray-500">
                          Người thực hiện: {log.username || log.userId}
                        </p>
                      </div>
                      <p className="text-sm text-gray-500">
                        {new Date(log.createdAt).toLocaleString('vi-VN')}
                      </p>
                    </div>
                    
                    <div className="mt-2">
                      <p className="text-sm font-medium">Lý do:</p>
                      <p className="text-sm">{log.details?.reason || log.details?.auditReason || "Không có lý do"}</p>
                    </div>
                    
                    {log.action === 'UPDATE' && log.details?.before && log.details?.after && (
                      <div className="mt-2 space-y-2">
                        <p className="text-sm font-medium">Các thay đổi:</p>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div className="p-2 bg-red-50 rounded">
                            <p className="font-medium">Trước:</p>
                            <pre className="whitespace-pre-wrap text-xs">{JSON.stringify(log.details.before, null, 2)}</pre>
                          </div>
                          <div className="p-2 bg-green-50 rounded">
                            <p className="font-medium">Sau:</p>
                            <pre className="whitespace-pre-wrap text-xs">{JSON.stringify(log.details.after, null, 2)}</pre>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {log.action === 'DELETE' && log.details?.deletedIngredient && (
                      <div className="mt-2">
                        <p className="text-sm font-medium">Đối tượng đã xóa:</p>
                        <pre className="whitespace-pre-wrap text-xs bg-red-50 p-2 rounded">{JSON.stringify(log.details.deletedIngredient, null, 2)}</pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p>Không có lịch sử thay đổi nào.</p>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowAuditTrail(false);
                setSelectedItemForAudit(null);
                setAuditLogs([]);
              }}
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Active Ingredient Form Dialog */}
      <Dialog open={showActiveIngredientForm} onOpenChange={setShowActiveIngredientForm}>
        <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedActiveIngredient?.id 
                ? `Cập nhật ${selectedActiveIngredient?.type === 'herbal' ? 'dược liệu' : 'hóa dược'}`
                : `Thêm ${selectedActiveIngredient?.type === 'herbal' ? 'dược liệu' : 'hóa dược'} mới`}
            </DialogTitle>
            <DialogDescription>
              {selectedActiveIngredient?.id
                ? `Cập nhật thông tin cho ${selectedActiveIngredient?.type === 'herbal' ? 'dược liệu' : 'hóa dược'} đã chọn.`
                : `Điền thông tin để tạo ${selectedActiveIngredient?.type === 'herbal' ? 'dược liệu' : 'hóa dược'} mới.`}
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-4 py-4">
            <div className="space-y-4 mb-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Loại hoạt chất</label>
                <Select 
                  value={selectedActiveIngredient?.type || ingredientTypeTab}
                  onValueChange={(value) => {
                    setSelectedActiveIngredient(prev => ({
                      ...(prev ?? { code: '', name: '', manufacturer: '', testingStandard: '', description: '', type: 'chemical' }),
                      type: value
                    }));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn loại hoạt chất" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="chemical">Hóa dược</SelectItem>
                    <SelectItem value="herbal">Đông dược</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Mã hoạt chất</label>
                <Input 
                  placeholder="Nhập mã hoạt chất" 
                  value={selectedActiveIngredient?.code ?? ''}
                  disabled={false}
                  onChange={(e) => setSelectedActiveIngredient(prev => ({...(prev ?? {type: 'chemical', code: '', name: ''}), code: e.target.value}))}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Tên hoạt chất</label>
                <Input 
                  placeholder="Nhập tên hoạt chất" 
                  value={selectedActiveIngredient?.name ?? ''}
                  disabled={false}
                  onChange={(e) => setSelectedActiveIngredient(prev => ({...(prev ?? {type: 'chemical', code: '', name: ''}), name: e.target.value}))}
                />
              </div>
              
              {selectedActiveIngredient?.type === "herbal" && (
                <div className="space-y-2 col-span-2">
                  <label className="text-sm font-medium">Tên Latin <span className="text-xs text-red-500">(bắt buộc với đông dược)</span></label>
                  <Input 
                    placeholder="Nhập tên Latin của loài" 
                    value={selectedActiveIngredient?.latinName || selectedActiveIngredient?.latin_name || ''}
                    disabled={false}
                    onChange={(e) => setSelectedActiveIngredient(prev => ({...(prev ?? {type: 'herbal', code: '', name: ''}), latinName: e.target.value, latin_name: e.target.value}))}
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-medium">{selectedActiveIngredient?.type === "herbal" ? "Nguồn gốc xuất xứ" : "Nhà sản xuất"}</label>
                <Input 
                  placeholder={selectedActiveIngredient?.type === "herbal" ? "Nguồn gốc xuất xứ của đông dược" : "Nhập nhà sản xuất"} 
                  value={selectedActiveIngredient?.manufacturer ?? ''}
                  disabled={false}
                  onChange={(e) => setSelectedActiveIngredient(prev => ({...(prev ?? {type: selectedActiveIngredient?.type || ingredientTypeTab, code: '', name: ''}), manufacturer: e.target.value}))}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Tiêu chuẩn kiểm nghiệm</label>
                <Input 
                  placeholder="VD: USP, BP, EP..." 
                  value={selectedActiveIngredient?.testingStandard ?? ''}
                  disabled={false}
                  onChange={(e) => setSelectedActiveIngredient(prev => ({...(prev ?? {type: 'chemical', code: '', name: ''}), testingStandard: e.target.value}))}
                />
              </div>
              
              {selectedActiveIngredient?.type === "chemical" ? (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Số CAS</label>
                    <Input 
                      placeholder="Nhập số CAS" 
                      value={selectedActiveIngredient?.casNumber ?? ''}
                      disabled={false}
                      onChange={(e) => setSelectedActiveIngredient(prev => ({...(prev ?? {type: 'chemical', code: '', name: ''}), casNumber: e.target.value}))}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Công thức phân tử</label>
                    <Input 
                      placeholder="Nhập công thức phân tử" 
                      value={selectedActiveIngredient?.molecularFormula ?? ''}
                      disabled={false}
                      onChange={(e) => setSelectedActiveIngredient(prev => ({...(prev ?? {type: 'chemical', code: '', name: ''}), molecularFormula: e.target.value}))}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Khối lượng phân tử</label>
                    <Input 
                      type="number"
                      placeholder="Nhập khối lượng phân tử" 
                      value={selectedActiveIngredient?.molecularWeight ?? ''}
                      disabled={false}
                      onChange={(e) => setSelectedActiveIngredient(prev => ({...(prev ?? {type: 'chemical', code: '', name: ''}), molecularWeight: e.target.value ? parseFloat(e.target.value) : null}))}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Tên Latin</label>
                    <Input 
                      placeholder="Nhập tên Latin" 
                      value={selectedActiveIngredient?.latinName || ''}
                      disabled={false}
                      onChange={(e) => setSelectedActiveIngredient(prev => ({
                        ...(prev ?? {type: 'herbal', code: '', name: ''}), 
                        latinName: e.target.value
                      }))}
                    />
                  </div>
                </>
              )}
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Tiêu chuẩn</label>
                <Input 
                  placeholder="Nhập mã tiêu chuẩn"
                  value={selectedActiveIngredient?.standardId ?? ''}
                  disabled={false}
                  onChange={(e) => setSelectedActiveIngredient(prev => ({...(prev ?? {type: 'chemical', code: '', name: ''}), standardId: e.target.value ? parseInt(e.target.value) : null}))}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Mô tả</label>
              <Textarea 
                placeholder="Nhập mô tả hoạt chất" 
                className="min-h-[100px]"
                value={selectedActiveIngredient?.description ?? ''}
                disabled={false}
                onChange={(e) => setSelectedActiveIngredient(prev => ({...(prev ?? {type: 'chemical', code: '', name: ''}), description: e.target.value}))}
              />
            </div>
          </form>
          
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowActiveIngredientForm(false)}
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={() => {
                const saveActiveIngredient = async () => {
                  try {
                    if (!selectedActiveIngredient?.code || !selectedActiveIngredient?.name) {
                      toast({
                        title: "Thiếu thông tin",
                        description: "Vui lòng nhập đầy đủ mã và tên hoạt chất",
                        variant: "destructive",
                      });
                      return;
                    }
                    
                    // Kiểm tra bắt buộc tên Latin cho dược liệu
                    if (selectedActiveIngredient.type === 'herbal' && 
                        !selectedActiveIngredient.latinName) {
                      toast({
                        title: "Thiếu thông tin",
                        description: "Vui lòng nhập tên Latin cho dược liệu",
                        variant: "destructive",
                      });
                      return;
                    }
                    
                    // Yêu cầu nhập lý do thực hiện thao tác
                    const operationType = selectedActiveIngredient?.id ? "cập nhật" : "tạo mới";
                    const reason = window.prompt(`Nhập lý do ${operationType} hoạt chất này (bắt buộc):`);
                    
                    if (!reason) {
                      toast({
                        title: "Thiếu thông tin",
                        description: "Vui lòng nhập lý do cho mục đích kiểm toán",
                        variant: "destructive",
                      });
                      return;
                    }
                    
                    if (selectedActiveIngredient?.id) {
                      // Update existing ingredient
                      const updatePayload = {
                            ...selectedActiveIngredient,
                            type: selectedActiveIngredient.type || 'chemical',
                            latinName: selectedActiveIngredient.type === 'herbal' ? selectedActiveIngredient.latinName || selectedActiveIngredient.latin_name || '' : undefined,
                            latin_name: selectedActiveIngredient.type === 'herbal' ? selectedActiveIngredient.latinName || selectedActiveIngredient.latin_name || '' : undefined,
                            reason: reason
                          };
                          console.log('UPDATE ACTIVE INGREDIENT PAYLOAD:', updatePayload);
                          await fetch(`/api/active-ingredients/${selectedActiveIngredient.id}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(updatePayload),
                            credentials: 'include'
                          });
                      toast({
                        title: "Cập nhật thành công",
                        description: `${selectedActiveIngredient.type === 'herbal' ? 'Dược liệu' : 'Hóa dược'} đã được cập nhật thành công`,
                        variant: "default",
                      });
                    } else {
                      // Create new ingredient
                      const createPayload = {
                            ...selectedActiveIngredient,
                            type: selectedActiveIngredient.type || 'chemical',
                            latinName: selectedActiveIngredient.type === 'herbal' ? selectedActiveIngredient.latinName || selectedActiveIngredient.latin_name || '' : undefined,
                            latin_name: selectedActiveIngredient.type === 'herbal' ? selectedActiveIngredient.latinName || selectedActiveIngredient.latin_name || '' : undefined,
                            reason: reason
                          };
                          console.log('CREATE ACTIVE INGREDIENT PAYLOAD:', createPayload);
                          await fetch('/api/active-ingredients', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(createPayload),
                            credentials: 'include'
                          });
                      toast({
                        title: "Tạo mới thành công",
                        description: `${selectedActiveIngredient.type === 'herbal' ? 'Dược liệu' : 'Hóa dược'} mới đã được tạo thành công`,
                        variant: "default",
                      });
                    }
                    
                    // Refresh data and close form
                    const response = await fetch('/api/active-ingredients');
                    if (response.ok) {
                      const data = await response.json();
                      setActiveIngredients(data);
                    }
                    
                    setShowActiveIngredientForm(false);
                    setSelectedActiveIngredient(null);
                    
                  } catch (error) {
                    console.error("Error saving active ingredient:", error);
                    
                    // Kiểm tra lỗi trùng mã
                    const errorMessage = error.toString();
                    if (errorMessage.includes('UNIQUE constraint failed') || 
                        errorMessage.includes('SQLITE_CONSTRAINT_UNIQUE')) {
                      toast({
                        title: "Lỗi mã trùng lặp",
                        description: "Mã hoạt chất đã tồn tại, vui lòng chọn mã khác",
                        variant: "destructive",
                      });
                    } else {
                      toast({
                        title: "Lỗi",
                        description: "Không thể lưu hoạt chất",
                        variant: "destructive",
                      });
                    }
                  }
                };
                
                saveActiveIngredient();
              }}
            >
              {selectedActiveIngredient?.id ? "Cập nhật" : "Tạo mới"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </MainLayout>
  );
};

export default ProductManagementPage;