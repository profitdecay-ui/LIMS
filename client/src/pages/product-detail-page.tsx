import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'wouter';
import { Beaker, FlaskConical, FileText, ChevronDown, ChevronUp, CheckCircle2, Circle, XCircle, Calendar, CalendarDays, Plus, Edit, Trash2, Save, Factory } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from '@/lib/queryClient';
import * as z from 'zod';

type Formulation = {
  id: number;
  productId: number;
  version: string;
  name: string;
  code: string;
  effectiveDate: string | null;
  expiryDate: string | null;
  status: string;
  description: string | null;
  createdBy: number;
  createdAt: string;
  ingredients?: FormulationIngredient[];
};

type FormulationIngredient = {
  id: number;
  formulationId: number;
  type: string;
  itemId: number;
  quantity: number;
  actualQuantity?: number | null;
  unit: string;
  function: string | null;
  itemName?: string; // Added for display purposes
};

type ActiveIngredient = {
  id: number;
  name: string;
  code: string;
  description: string | null;
  properties: any;
  createdAt: string;
  updatedAt: string | null;
  manufacturer: string;
  testingStandard: string;
};

type ProductActiveIngredient = {
  id: number;
  productId: number;
  activeIngredientId: number;
  quantity: number | null;
  unit: string | null;
  activeIngredient?: ActiveIngredient;
};

type ProductionBatch = {
  id: number;
  batchNumber: string;
  formulationId: number;
  productionDate: string;
  expiryDate: string | null;
  quantity: number;
  unit: string;
  status: string;
  manufacturingSite: string | null;
  notes: string | null;
  createdBy: number;
  createdAt: string;
};

type Product = {
  id: number;
  code: string;
  name: string;
  sequence: number | null;
  registrationNumber: string | null;
  dosageForm: string | null;
  categoryId: number | null;
  description: string | null;
  attributes: any;
  status: string;
  createdAt: string;
  createdBy: number;
  activeIngredients?: ProductActiveIngredient[];
  formulations?: Formulation[];
};

// Schema for ingredient
const ingredientSchema = z.object({
  type: z.string(),
  itemId: z.number().optional(),
  quantity: z.number().min(0, "Số lượng phải lớn hơn 0"),
  actualQuantity: z.number().min(0, "Số lượng thực tế phải lớn hơn 0").nullable().optional(),
  unit: z.string().min(1, "Vui lòng nhập đơn vị"),
  function: z.string().optional(),
  itemName: z.string().min(1, "Vui lòng nhập tên thành phần").optional(),
  manufacturer: z.string().optional(),
  standard: z.string().optional(),
  formulationId: z.number().optional(),
});

type Ingredient = z.infer<typeof ingredientSchema>;

// Schema for formulation
const formulationSchema = z.object({
  productId: z.number(),
  version: z.string().min(1, "Vui lòng nhập phiên bản"),
  name: z.string().min(1, "Vui lòng nhập tên công thức"),
  code: z.string().min(1, "Vui lòng nhập mã công thức"),
  status: z.string().default("draft"),
  description: z.string().optional(),
  effectiveDate: z.string().nullable().optional(),
  expiryDate: z.string().nullable().optional(),
  auditReason: z.string().min(1, "Vui lòng nhập lý do thay đổi"),
});

// Schema for production batch
const productionBatchSchema = z.object({
  formulationId: z.number(),
  batchNumber: z.string().min(1, "Vui lòng nhập số lô"),
  batchType: z.string().default("production"), // 'production', 'stability', 'research', 'pilot'
  productionDate: z.string().min(1, "Vui lòng chọn ngày sản xuất"),
  expiryDate: z.string().nullable().optional(),
  quantity: z.number().min(0, "Số lượng phải lớn hơn 0"),
  unit: z.string().min(1, "Vui lòng nhập đơn vị"),
  status: z.string().default("pending"),
  manufacturingSite: z.string().optional(),
  notes: z.string().optional(),
  auditReason: z.string().min(1, "Vui lòng nhập lý do tạo lô"),
  
  // Stability study specific fields (optional, only used when batchType is 'stability')
  stabilityStudy: z.object({
    studyCode: z.string().optional(),
    studyType: z.string().optional(), // 'accelerated', 'intermediate', 'long_term'
    storageConditions: z.string().optional(), // '30C/65%RH', '40C/75%RH', etc.
    timepoints: z.array(z.number()).optional() // [1, 3, 6, 9, 12, 18, 24, 36] months
  }).optional()
});

type FormulationFormValues = z.infer<typeof formulationSchema>;
type ProductionBatchFormValues = z.infer<typeof productionBatchSchema>;

const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [selectedTab, setSelectedTab] = useState('overview');
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [selectedFormulation, setSelectedFormulation] = useState<Formulation | null>(null);
  const [showFormulationDialog, setShowFormulationDialog] = useState(false);
  const [showIngredientDialog, setShowIngredientDialog] = useState(false);
  const [showBatchDialog, setShowBatchDialog] = useState(false);
  const [temporaryIngredients, setTemporaryIngredients] = useState<Ingredient[]>([]);
  const [currentIngredient, setCurrentIngredient] = useState<Ingredient | null>(null);
  const [currentBatch, setCurrentBatch] = useState<ProductionBatch | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch product data
  const { data: product, isLoading: productLoading } = useQuery<Product>({
    queryKey: ['/api/products', parseInt(id)],
    queryFn: async () => {
      const response = await fetch(`/api/products/${id}`);
      if (!response.ok) {
        throw new Error('Failed to fetch product');
      }
      return response.json();
    },
    enabled: !!id,
  });

  // Fetch formulations for this product
  const { data: formulations = [], isLoading: formulationsLoading } = useQuery<Formulation[]>({
    queryKey: ['/api/formulations/product', parseInt(id)],
    queryFn: async () => {
      const response = await fetch(`/api/products/${id}/formulations`);
      if (!response.ok) {
        throw new Error('Failed to fetch formulations');
      }
      return response.json();
    },
    enabled: !!id,
  });

  // Fetch active ingredients for this product
  const { data: productActiveIngredients = [], isLoading: ingredientsLoading } = useQuery<ProductActiveIngredient[]>({
    queryKey: ['/api/products', parseInt(id), 'active-ingredients'],
    queryFn: async () => {
      const response = await fetch(`/api/products/${id}/active-ingredients`);
      if (!response.ok) {
        throw new Error('Failed to fetch active ingredients');
      }
      return response.json();
    },
    enabled: !!id,
  });
  
  // Fetch standards for this product
  const { data: standards = [], isLoading: standardsLoading } = useQuery({
    queryKey: ['/api/products', parseInt(id), 'standards'],
    queryFn: async () => {
      const response = await fetch(`/api/products/${id}/standards`);
      if (!response.ok) {
        throw new Error('Failed to fetch standards');
      }
      return response.json();
    },
    enabled: !!id,
  });
  
  // Fetch all active ingredients for the ingredient form
  const { data: allActiveIngredients = [] } = useQuery<ActiveIngredient[]>({
    queryKey: ['/api/active-ingredients'],
    enabled: showIngredientDialog,
  });
  
  // Fetch batches for the selected formulation
  const { data: batches = [], isLoading: batchesLoading, refetch: refetchBatches } = useQuery<ProductionBatch[]>({
    queryKey: ['/api/batches', selectedFormulation?.id],
    queryFn: async () => {
      if (!selectedFormulation) return [];
      const response = await fetch(`/api/formulations/${selectedFormulation.id}/batches`);
      if (!response.ok) {
        throw new Error('Failed to fetch batches');
      }
      return response.json();
    },
    enabled: !!selectedFormulation?.id
  });
  
  // Form setup for formulation
  const formulationForm = useForm<FormulationFormValues>({
    resolver: zodResolver(formulationSchema),
    defaultValues: {
      productId: parseInt(id),
      version: "1.0",
      name: "",
      code: "",
      status: "draft",
      description: "",
      effectiveDate: null,
      expiryDate: null,
      auditReason: ""
    }
  });
  
  // Form setup for ingredient
  const ingredientForm = useForm<Ingredient>({
    resolver: zodResolver(ingredientSchema),
    defaultValues: {
      type: "excipient", // Default to excipient
      itemId: undefined,
      quantity: undefined,
      actualQuantity: undefined,
      unit: "",
      function: "",
      itemName: "",
      manufacturer: "",
      standard: ""
    }
  });
  
  // Form setup for production batch
  const batchForm = useForm<ProductionBatchFormValues>({
    resolver: zodResolver(productionBatchSchema),
    defaultValues: {
      formulationId: undefined,
      batchNumber: "",
      batchType: "production", // Default to production
      productionDate: new Date().toISOString().split('T')[0],
      expiryDate: null,
      quantity: undefined,
      unit: "kg",
      status: "pending",
      manufacturingSite: "",
      notes: "",
      auditReason: "Tạo lô sản xuất mới",
      stabilityStudy: {
        studyCode: "",
        studyType: "accelerated",
        storageConditions: "40C/75%RH",
        timepoints: [1, 3, 6]
      }
    }
  });
  
  // Create batch mutation
  const createBatchMutation = useMutation({
    mutationFn: async (data: ProductionBatchFormValues) => {
      return await apiRequest('/api/batches', {
        method: 'POST',
        data
      });
    },
    onSuccess: () => {
      toast({
        title: "Lô sản xuất đã được tạo thành công",
        variant: "default",
      });
      setShowBatchDialog(false);
      if (selectedFormulation) {
        refetchBatches();
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Lỗi khi tạo lô sản xuất",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Update batch mutation
  const updateBatchMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: Partial<ProductionBatchFormValues> }) => {
      return await apiRequest(`/api/batches/${id}`, {
        method: 'PUT',
        data
      });
    },
    onSuccess: () => {
      toast({
        title: "Lô sản xuất đã được cập nhật",
        variant: "default", 
      });
      if (selectedFormulation) {
        refetchBatches();
      }
      setShowBatchDialog(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Lỗi khi cập nhật lô sản xuất",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Update formulation status mutation
  const updateFormulationStatusMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: { status: string, auditReason: string } }) => {
      return apiRequest(`/api/formulations/${id}`, {
        method: 'PUT',
        data
      });
    },
    onSuccess: () => {
      toast({
        title: "Trạng thái công thức đã được cập nhật",
        variant: "default",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/formulations/product', parseInt(id)] });
    },
    onError: (error: Error) => {
      toast({
        title: "Lỗi khi cập nhật trạng thái công thức",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Handle view standard detail
  const handleViewStandard = (standardId: number) => {
    // Navigate to standard detail page
    window.location.href = `/standards/${standardId}`;
  };

  // Handle batch form submission
  const onSubmitBatch = (data: ProductionBatchFormValues) => {
    if (currentBatch) {
      // Update existing batch
      updateBatchMutation.mutate({
        id: currentBatch.id,
        data
      });
      setCurrentBatch(null);
    } else {
      // Create new batch
      createBatchMutation.mutate(data);
    }
  };

  // Create formulation mutation
  const createFormulationMutation = useMutation({
    mutationFn: async (data: FormulationFormValues & { ingredients: Ingredient[] }) => {
      // First create the formulation
      const { ingredients: ingredientsList, ...formulationData } = data;
      const response = await apiRequest('/api/formulations', {
        method: 'POST',
        data: formulationData
      });
      const newFormulation = response;
      
      // Then add ingredients
      if (ingredientsList.length > 0) {
        for (const ingredient of ingredientsList) {
          const ingredientData = {
            ...ingredient,
            formulationId: newFormulation.id
          };
          await apiRequest('/api/formulation-ingredients', {
            method: 'POST',
            data: ingredientData
          });
        }
      }
      
      return newFormulation;
    },
    onSuccess: () => {
      toast({
        title: "Công thức đã được tạo thành công",
        variant: "default",
      });
      setShowFormulationDialog(false);
      setTemporaryIngredients([]);
      queryClient.invalidateQueries({ queryKey: ['/api/formulations/product', parseInt(id)] });
    },
    onError: (error: Error) => {
      toast({
        title: "Lỗi khi tạo công thức",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Handle formulation form submission
  const onSubmitFormulation = (data: FormulationFormValues) => {
    // Tìm tất cả các hoạt chất hiện có trong temporaryIngredients
    const existingActiveIngredientIds = temporaryIngredients
      .filter(ing => ing.type === 'active')
      .map(ing => ing.itemId);
    
    // Lấy các hoạt chất từ sản phẩm mà chưa được thêm vào (nếu chưa bị người dùng chỉnh sửa)
    const newActiveIngredients: Ingredient[] = productActiveIngredients
      .filter(pai => !existingActiveIngredientIds.includes(pai.activeIngredientId))
      .map(pai => ({
        type: 'active',
        itemId: pai.activeIngredientId,
        quantity: pai.quantity || 0,
        actualQuantity: pai.quantity || null, // Mặc định bằng lượng lý thuyết, người dùng có thể thay đổi sau
        unit: pai.unit || 'mg',
        function: 'Hoạt chất chính',
        itemName: pai.activeIngredient?.name,
        manufacturer: '',  // Để trống cho người dùng nhập sau
        standard: ''       // Để trống cho người dùng nhập sau
      }));
    
    // Combine active ingredients and temporarily added excipients
    createFormulationMutation.mutate({
      ...data,
      ingredients: [...newActiveIngredients, ...temporaryIngredients]
    });
  };

  // Handle ingredient form submission
  const onSubmitIngredient = (data: Ingredient) => {
    if (currentIngredient) {
      // Edit existing ingredient
      setTemporaryIngredients(prev => 
        prev.map(ing => ing === currentIngredient ? { ...data } : ing)
      );
    } else {
      // Add new ingredient
      setTemporaryIngredients(prev => [...prev, data]);
    }
    
    setShowIngredientDialog(false);
    setCurrentIngredient(null);
    ingredientForm.reset();
  };

  const toggleExpand = (itemType: string, itemId: number) => {
    setExpandedItems(prev => ({
      ...prev,
      [`${itemType}-${itemId}`]: !prev[`${itemType}-${itemId}`]
    }));
  };

  const isExpanded = (itemType: string, itemId: number) => {
    return !!expandedItems[`${itemType}-${itemId}`];
  };

  const getStatusIcon = (status: string) => {
    if (status === 'active' || status === 'approved') {
      return <CheckCircle2 className="h-5 w-5 text-green-500" />;
    } else if (status === 'deprecated' || status === 'discontinued') {
      return <XCircle className="h-5 w-5 text-gray-400" />;
    } else if (status === 'draft') {
      return <Circle className="h-5 w-5 text-blue-500" />;
    } else {
      return <Circle className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'active':
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'draft':
        return 'bg-blue-100 text-blue-800';
      case 'deprecated':
      case 'discontinued':
        return 'bg-gray-100 text-gray-800';
      case 'in-progress':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('vi-VN');
    } catch (e) {
      console.error("Invalid date format:", dateString, e);
      return 'N/A';
    }
  };

  // Sort formulations by version descending (newest first)
  const sortedFormulations = [...(formulations || [])].sort((a, b) => {
    // Convert versions to numbers if possible
    const versionA = parseFloat(a.version) || 0;
    const versionB = parseFloat(b.version) || 0;
    return versionB - versionA;
  });

  if (productLoading || formulationsLoading || ingredientsLoading) {
    return <div className="p-8 text-center">Đang tải thông tin sản phẩm...</div>;
  }

  if (!product) {
    return <div className="p-8 text-center">Không tìm thấy sản phẩm</div>;
  }

  return (
    <div className="bg-gray-50 p-6">
      {/* Product Header */}
      <div className="p-6 border-b bg-blue-50 rounded-t-lg mb-6 shadow">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-blue-800">{product.name}</h1>
            <p className="text-sm text-gray-600">
              Mã sản phẩm: {product.code} {product.registrationNumber && `| SĐK: ${product.registrationNumber}`} 
              {product.dosageForm && `| Dạng bào chế: ${product.dosageForm}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge className={getStatusBadgeClass(product.status)}>
              {product.status === 'active' ? 'Đang hoạt động' : 
               product.status === 'draft' ? 'Bản nháp' : 
               product.status === 'deprecated' ? 'Đã ngừng' : product.status}
            </Badge>
            <Badge variant="outline">Ngày tạo: {formatDate(product.createdAt)}</Badge>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="mb-6" value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="overview">Tổng quan</TabsTrigger>
          <TabsTrigger value="formulations">Công thức ({sortedFormulations.length})</TabsTrigger>
          <TabsTrigger value="timeline">Timeline phát triển</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Thông tin chung</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Mã sản phẩm</p>
                    <p className="font-medium">{product.code}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Tên sản phẩm</p>
                    <p className="font-medium">{product.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Ngày tạo</p>
                    <p className="font-medium">
                      {product.createdAt 
                        ? new Date(product.createdAt).toLocaleDateString('vi-VN') 
                        : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Số đăng ký</p>
                    <p className="font-medium">{product.registrationNumber || 'Chưa có'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Dạng bào chế</p>
                    <p className="font-medium">{product.dosageForm || 'Chưa xác định'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Trạng thái</p>
                    <p className="font-medium">{product.status}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Công thức hiện tại</p>
                    <p className="font-medium">
                      {sortedFormulations.length > 0 ? 
                        `v${sortedFormulations[0].version}` : 
                        'Chưa có công thức'}
                    </p>
                  </div>
                </div>

                {product.description && (
                  <div className="mt-4">
                    <p className="text-sm text-gray-500 mb-1">Mô tả</p>
                    <p>{product.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Hoạt chất</CardTitle>
              </CardHeader>
              <CardContent>
                {productActiveIngredients && productActiveIngredients.length > 0 ? (
                  <div className="space-y-4">
                    {productActiveIngredients.map(pai => (
                      <div key={pai.id} className="border rounded-lg p-3">
                        <p className="font-medium text-blue-700">{pai.activeIngredient?.name || 'Không xác định'}</p>
                        <div className="mt-1 text-sm text-gray-500 grid grid-cols-2">
                          <span>Mã: {pai.activeIngredient?.code}</span>
                          <span>
                            {pai.quantity && pai.unit ? 
                              `${pai.quantity} ${pai.unit}` : 
                              'Chưa thiết lập liều lượng'}
                          </span>
                        </div>
                        {pai.activeIngredient?.description && (
                          <p className="text-sm mt-2">{pai.activeIngredient.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-gray-500">
                    Chưa có thông tin hoạt chất
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Formulations Tab */}
        <TabsContent value="formulations">
          <div className="mb-4 flex justify-between items-center">
            <h3 className="text-lg font-medium">Quản lý công thức sản xuất</h3>
            <div className="flex gap-2">
              <Button variant="outline">
                <FileText className="h-4 w-4 mr-2" />
                Import
              </Button>
              <Button variant="outline">
                <FileText className="h-4 w-4 mr-2" />
                Export
              </Button>
              <Button 
                onClick={() => {
                  setSelectedFormulation(null);
                  setTemporaryIngredients([]);
                  formulationForm.reset({
                    productId: parseInt(id),
                    version: "1.0",
                    name: product.name,
                    code: `${product.code}-F1`,
                    status: "draft",
                    description: "",
                    effectiveDate: null,
                    expiryDate: null,
                    auditReason: "Tạo công thức mới"
                  });
                  setShowFormulationDialog(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Tạo công thức mới
              </Button>
            </div>
          </div>

          {sortedFormulations.length > 0 ? (
            <div className="space-y-6">
              {sortedFormulations.map(formulation => (
                <Card key={formulation.id} className={formulation.status === 'active' ? 'border-green-300' : ''}>
                  <CardHeader className="pb-2">
                    <div className="flex justify-between">
                      <div className="flex items-center gap-2">
                        <FlaskConical className="h-5 w-5 text-blue-600" />
                        <CardTitle className="flex items-center">
                          Công thức v{formulation.version}
                          <Badge className={`ml-2 ${getStatusBadgeClass(formulation.status)}`}>
                            {formulation.status === 'active' ? 'Đang sử dụng' : 
                             formulation.status === 'draft' ? 'Bản nháp' : 
                             formulation.status === 'deprecated' ? 'Đã thay thế' : formulation.status}
                          </Badge>
                        </CardTitle>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            // Clone công thức
                            setSelectedFormulation(formulation);
                            
                            // Tạo bản sao tất cả thành phần
                            if (formulation.ingredients && formulation.ingredients.length > 0) {
                              const clonedIngredients = formulation.ingredients
                                .filter(ing => ing.type === 'excipient')
                                .map(ing => ({
                                  type: ing.type,
                                  itemId: ing.itemId,
                                  quantity: ing.quantity,
                                  actualQuantity: ing.actualQuantity,
                                  unit: ing.unit,
                                  function: ing.function || '',
                                  itemName: ing.itemName || `Item ${ing.itemId}`
                                }));
                              
                              setTemporaryIngredients(clonedIngredients);
                            }
                            
                            // Điền form với dữ liệu từ công thức, nhưng với phiên bản mới
                            const versionParts = formulation.version.split('.');
                            const majorVersion = parseInt(versionParts[0]) || 1;
                            const minorVersion = parseInt(versionParts[1] || '0') || 0;
                            const newVersion = `${majorVersion}.${minorVersion + 1}`;
                            
                            formulationForm.reset({
                              productId: formulation.productId,
                              version: newVersion,
                              name: formulation.name,
                              code: formulation.code,
                              status: 'draft', // Phiên bản mới luôn là bản nháp
                              description: formulation.description || "",
                              effectiveDate: null,
                              expiryDate: null,
                              auditReason: `Tạo phiên bản mới từ v${formulation.version}`
                            });
                            
                            setShowFormulationDialog(true);
                          }}
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Nhân bản
                        </Button>
                        {formulation.status !== 'active' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              if (confirm("Đặt công thức này làm phiên bản hiện tại?")) {
                                // Đánh dấu tất cả các công thức khác là 'deprecated'
                                // và chuyển công thức này thành 'active'
                                updateFormulationStatusMutation.mutate({
                                  id: formulation.id,
                                  data: {
                                    status: 'active',
                                    auditReason: "Đặt làm công thức hiện tại"
                                  }
                                });
                              }
                            }}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedFormulation(formulation);
                            batchForm.reset({
                              formulationId: formulation.id,
                              batchNumber: `${formulation.code}-B${new Date().getTime().toString().slice(-4)}`,
                              productionDate: new Date().toISOString().split('T')[0],
                              expiryDate: null,
                              quantity: undefined,
                              unit: "kg",
                              status: "pending",
                              manufacturingSite: "",
                              notes: "",
                              auditReason: "Tạo lô sản xuất mới"
                            });
                            setShowBatchDialog(true);
                          }}
                        >
                          <Factory className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleExpand('formulation', formulation.id)}
                        >
                          {isExpanded('formulation', formulation.id) ? 
                            <ChevronUp className="h-4 w-4" /> : 
                            <ChevronDown className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                    <CardDescription>
                      Mã: {formulation.code} | Ngày tạo: {formatDate(formulation.createdAt)}
                    </CardDescription>
                  </CardHeader>
                  
                  {isExpanded('formulation', formulation.id) && (
                    <CardContent>
                      {formulation.description && (
                        <div className="mb-4">
                          <p className="text-sm text-gray-500">Mô tả</p>
                          <p>{formulation.description}</p>
                        </div>
                      )}
                      
                      <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                        <div>
                          <p className="text-gray-500">Ngày hiệu lực</p>
                          <p className="font-medium">{formatDate(formulation.effectiveDate)}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Ngày hết hạn</p>
                          <p className="font-medium">{formatDate(formulation.expiryDate)}</p>
                        </div>
                      </div>
                      
                      <div className="mt-4">
                        <h4 className="font-medium mb-2">Thành phần</h4>
                        {formulation.ingredients && formulation.ingredients.length > 0 ? (
                          <div className="max-h-[400px] overflow-y-auto">
                          <table className="w-full text-sm">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tên</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Loại</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Lượng</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tác dụng</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                              {formulation.ingredients.map(ingredient => (
                                <tr key={ingredient.id}>
                                  <td className="px-4 py-2">{ingredient.itemName || 'Không xác định'}</td>
                                  <td className="px-4 py-2">
                                    <Badge variant="outline">
                                      {ingredient.type === 'active' ? 'Hoạt chất' : 
                                       ingredient.type === 'excipient' ? 'Tá dược' : ingredient.type}
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-2">
                                    {ingredient.quantity} {ingredient.unit}
                                    {ingredient.actualQuantity && ingredient.actualQuantity !== ingredient.quantity && (
                                      <span className="text-xs text-gray-500 block">
                                        Thực tế: {ingredient.actualQuantity} {ingredient.unit}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-2">{ingredient.function || '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          </div>
                        ) : (
                          <div className="text-center py-4 text-gray-500 border rounded">
                            Chưa có thông tin về thành phần
                          </div>
                        )}
                      </div>

                      {/* Hiển thị các lô sản xuất nếu công thức này đang được chọn */}
                      {formulation.id === selectedFormulation?.id && (
                        <div className="mt-6">
                          <div className="flex justify-between items-center mb-2">
                            <h4 className="font-medium">Lô sản xuất</h4>
                            <Button 
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                batchForm.reset({
                                  formulationId: formulation.id,
                                  batchNumber: `${formulation.code}-B${new Date().getTime().toString().slice(-4)}`,
                                  productionDate: new Date().toISOString().split('T')[0],
                                  expiryDate: null,
                                  quantity: undefined,
                                  unit: "kg",
                                  status: "pending",
                                  manufacturingSite: "",
                                  notes: "",
                                  auditReason: "Tạo lô sản xuất mới"
                                });
                                setShowBatchDialog(true);
                              }}
                            >
                              <Plus className="h-4 w-4 mr-1" /> Tạo lô mới
                            </Button>
                          </div>
                          
                          {batchesLoading ? (
                            <div className="text-center py-4 text-gray-500 border rounded">
                              Đang tải dữ liệu lô sản xuất...
                            </div>
                          ) : batches && batches.length > 0 ? (
                            <div className="max-h-[300px] overflow-y-auto border rounded">
                              <table className="w-full text-sm">
                                <thead className="bg-gray-50 sticky top-0">
                                  <tr>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Số lô</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Loại</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ngày SX</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hạn dùng</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Số lượng</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng thái</th>
                                    <th className="px-4 py-2 text-xs font-medium text-gray-500 uppercase tracking-wider">Thao tác</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                  {batches.map(batch => (
                                    <tr key={batch.id}>
                                      <td className="px-4 py-2 font-medium">{batch.batchNumber}</td>
                                      <td className="px-4 py-2">
                                        <Badge variant={(batch as any).batchType === 'stability' ? 'default' : 
                                                (batch as any).batchType === 'research' ? 'secondary' :
                                                (batch as any).batchType === 'pilot' ? 'outline' : 'outline'}>
                                          {(batch as any).batchType === 'production' ? 'Sản xuất' : 
                                           (batch as any).batchType === 'stability' ? 'Độ ổn định' :
                                           (batch as any).batchType === 'research' ? 'Nghiên cứu' :
                                           (batch as any).batchType === 'pilot' ? 'Pilot' : 'Sản xuất'}
                                        </Badge>
                                      </td>
                                      <td className="px-4 py-2">{formatDate(batch.productionDate)}</td>
                                      <td className="px-4 py-2">{formatDate(batch.expiryDate)}</td>
                                      <td className="px-4 py-2">{batch.quantity} {batch.unit}</td>
                                      <td className="px-4 py-2">
                                        <Badge className={
                                          batch.status === 'completed' ? 'bg-green-100 text-green-800' : 
                                          batch.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                                          batch.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                          'bg-yellow-100 text-yellow-800'
                                        }>
                                          {batch.status === 'completed' ? 'Hoàn thành' : 
                                          batch.status === 'in-progress' ? 'Đang SX' :
                                          batch.status === 'cancelled' ? 'Đã hủy' :
                                          'Chờ xử lý'}
                                        </Badge>
                                      </td>
                                      <td className="px-4 py-2 text-right">
                                        <Button 
                                          variant="ghost" 
                                          size="sm"
                                          className="h-7 w-7 p-0"
                                          onClick={() => {
                                            setCurrentBatch(batch);
                                            batchForm.reset({
                                              formulationId: batch.formulationId,
                                              batchNumber: batch.batchNumber,
                                              productionDate: batch.productionDate ? new Date(batch.productionDate).toISOString().split('T')[0] : '',
                                              expiryDate: batch.expiryDate ? new Date(batch.expiryDate).toISOString().split('T')[0] : null,
                                              quantity: batch.quantity,
                                              unit: batch.unit,
                                              status: batch.status,
                                              manufacturingSite: batch.manufacturingSite || '',
                                              notes: batch.notes || '',
                                              auditReason: "Cập nhật thông tin lô sản xuất"
                                            });
                                            setShowBatchDialog(true);
                                          }}
                                        >
                                          <Edit className="h-4 w-4" />
                                        </Button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <div className="text-center py-4 text-gray-500 border rounded">
                              Chưa có lô sản xuất nào được tạo
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <FlaskConical className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <h3 className="text-lg font-medium text-gray-700 mb-1">Chưa có công thức</h3>
                  <p className="text-gray-500">Sản phẩm này chưa có công thức nào được tạo</p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Timeline Tab */}
        <TabsContent value="timeline">
          <Card>
            <CardHeader>
              <CardTitle>Timeline phát triển sản phẩm</CardTitle>
              <CardDescription>Lịch sử các thay đổi và cập nhật của sản phẩm</CardDescription>
            </CardHeader>
            <CardContent>
              {sortedFormulations.length > 0 ? (
                <div className="relative">
                  {/* Vertical timeline line */}
                  <div className="absolute top-0 left-7 bottom-0 w-0.5 bg-gray-200"></div>
                  
                  {/* Timeline items */}
                  <div className="space-y-8">
                    {sortedFormulations.map((formulation, index) => (
                      <div key={formulation.id} className="relative">
                        {/* Timeline icon */}
                        <div className="absolute left-5 transform -translate-x-1/2 mt-1.5">
                          <div className="rounded-full h-5 w-5 flex items-center justify-center bg-blue-100">
                            <FlaskConical className="h-3 w-3 text-blue-600" />
                          </div>
                        </div>
                        
                        {/* Timeline content */}
                        <div className="ml-12">
                          <div className={`bg-white p-4 rounded-lg border shadow-sm ${
                            formulation.status === 'active' ? 'border-green-300' : ''
                          }`}>
                            {/* Header with date and version */}
                            <div className="flex justify-between items-center mb-2">
                              <div className="flex items-center gap-1 text-gray-500 text-sm">
                                <CalendarDays className="h-4 w-4" />
                                {formatDate(formulation.createdAt)}
                              </div>
                              <Badge className="bg-blue-100 text-blue-800">
                                Công thức v{formulation.version}
                              </Badge>
                            </div>
                            
                            <h3 className="text-lg font-medium mb-1 flex items-center gap-2">
                              {getStatusIcon(formulation.status)}
                              {formulation.name || `Công thức v${formulation.version}`}
                            </h3>
                            
                            {formulation.description && (
                              <p className="text-gray-700 mb-3">{formulation.description}</p>
                            )}
                            
                            {index < sortedFormulations.length - 1 && (
                              <div className="flex items-start gap-3 mt-3 pt-3 border-t">
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => toggleExpand('changes', formulation.id)}
                                >
                                  {isExpanded('changes', formulation.id) ? 
                                    <span className="flex items-center gap-1">
                                      <ChevronUp className="h-4 w-4" /> Ẩn thay đổi
                                    </span> : 
                                    <span className="flex items-center gap-1">
                                      <ChevronDown className="h-4 w-4" /> Xem thay đổi
                                    </span>
                                  }
                                </Button>
                              </div>
                            )}
                            
                            {isExpanded('changes', formulation.id) && index < sortedFormulations.length - 1 && (
                              <div className="mt-3 bg-gray-50 p-3 rounded border text-sm">
                                <h4 className="font-medium mb-2">Thay đổi từ phiên bản trước:</h4>
                                <p className="italic text-gray-600">
                                  Đây là nơi hiển thị những thay đổi giữa phiên bản này và phiên bản trước đó.
                                  Dữ liệu sẽ được điền khi có thông tin thay đổi.
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    {/* Standards timeline items */}
                    {standards && standards.length > 0 && standards.map((standard: any) => (
                      <div key={`standard-${standard.id}`} className="relative">
                        <div className="absolute left-5 transform -translate-x-1/2 mt-1.5">
                          <div className="rounded-full h-5 w-5 flex items-center justify-center bg-purple-100">
                            <FileText className="h-3 w-3 text-purple-600" />
                          </div>
                        </div>
                        
                        <div className="ml-12">
                          <div className="bg-white p-4 rounded-lg border shadow-sm border-purple-200">
                            <div className="flex justify-between items-center mb-2">
                              <div className="flex items-center gap-1 text-gray-500 text-sm">
                                <CalendarDays className="h-4 w-4" />
                                {standard.createdAt ? formatDate(standard.createdAt) : new Date().toLocaleDateString()}
                              </div>
                              <Badge className="bg-purple-100 text-purple-800">
                                Tiêu chuẩn v{standard.version}
                              </Badge>
                            </div>
                            
                            <h3 className="text-lg font-medium mb-1 flex items-center gap-2">
                              {standard.name || `Tiêu chuẩn ${standard.code}`}
                            </h3>
                            
                            {standard.description && (
                              <p className="text-gray-700 mb-2">{standard.description}</p>
                            )}

                            <div className="flex flex-wrap gap-2 mt-2">
                              {standard.formulationIds && standard.formulationIds.length > 0 && (
                                <div className="text-sm text-gray-600">
                                  <span className="font-medium">Áp dụng cho: </span>
                                  {standard.formulationIds.length} công thức
                                </div>
                              )}
                              
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleViewStandard(standard.id)}
                                className="ml-auto"
                              >
                                Xem chi tiết
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    {/* Product creation timeline item */}
                    <div className="relative">
                      <div className="absolute left-5 transform -translate-x-1/2 mt-1.5">
                        <div className="rounded-full h-5 w-5 flex items-center justify-center bg-green-100">
                          <Calendar className="h-3 w-3 text-green-600" />
                        </div>
                      </div>
                      
                      <div className="ml-12">
                        <div className="bg-white p-4 rounded-lg border shadow-sm">
                          <div className="flex items-center gap-1 text-gray-500 text-sm mb-2">
                            <CalendarDays className="h-4 w-4" />
                            {formatDate(product.createdAt)}
                          </div>
                          
                          <h3 className="text-lg font-medium">Tạo sản phẩm</h3>
                          <p className="text-gray-700">Sản phẩm được tạo lần đầu</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <h3 className="text-lg font-medium text-gray-700 mb-1">Chưa có dữ liệu timeline</h3>
                  <p className="text-gray-500">Sản phẩm chưa có lịch sử thay đổi nào</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      {/* Formulation Dialog */}
      <Dialog open={showFormulationDialog} onOpenChange={setShowFormulationDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedFormulation ? 'Chỉnh sửa công thức' : 'Tạo công thức mới'}</DialogTitle>
            <DialogDescription>
              {selectedFormulation 
                ? 'Chỉnh sửa thông tin công thức sản xuất'
                : 'Nhập thông tin chi tiết cho công thức sản xuất mới'}
            </DialogDescription>
          </DialogHeader>
          
          <Form {...formulationForm}>
            <form onSubmit={formulationForm.handleSubmit(onSubmitFormulation)} className="space-y-4">
              <FormField
                control={formulationForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tên công thức</FormLabel>
                    <FormControl>
                      <Input placeholder="Nhập tên công thức" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={formulationForm.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mã công thức</FormLabel>
                      <FormControl>
                        <Input placeholder="Nhập mã công thức" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={formulationForm.control}
                  name="version"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phiên bản</FormLabel>
                      <FormControl>
                        <Input placeholder="Ví dụ: 1.0, 2.0, etc." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={formulationForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mô tả</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Mô tả về công thức (không bắt buộc)" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={formulationForm.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Trạng thái</FormLabel>
                      <FormControl>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn trạng thái" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="draft">Bản nháp</SelectItem>
                            <SelectItem value="active">Đang sử dụng</SelectItem>
                            <SelectItem value="deprecated">Không sử dụng</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="mt-4">
                <div className="flex justify-between mb-2">
                  <h4 className="font-medium">Tá dược</h4>
                  <Button 
                    type="button"
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      ingredientForm.reset({
                        type: "excipient",
                        itemName: "",
                        quantity: 0,
                        unit: "mg",
                        function: "",
                        manufacturer: "",
                        standard: ""
                      });
                      setCurrentIngredient(null);
                      setShowIngredientDialog(true);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Thêm tá dược
                  </Button>
                </div>
                
                {/* Hiển thị hoạt chất của sản phẩm + tá dược tạm thời */}
                {productActiveIngredients.length === 0 && temporaryIngredients.length === 0 ? (
                  <div className="text-center p-4 border rounded text-gray-500">
                    Chưa có thành phần nào. Thêm tá dược vào công thức.
                  </div>
                ) : (
                  <div className="border rounded-lg overflow-hidden">
                    <div style={{ maxHeight: 'calc(100vh - 400px)', overflowY: 'auto' }}>
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50 sticky top-0">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tên</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Loại</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Lượng</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">NSX</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tiêu chuẩn</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tác dụng</th>
                            <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {/* Hiển thị hoạt chất */}
                          {productActiveIngredients.map(pai => (
                            <tr key={pai.id} className="bg-blue-50">
                              <td className="px-4 py-2 font-medium">{pai.activeIngredient?.name || 'Không xác định'}</td>
                              <td className="px-4 py-2">
                                <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                                  Hoạt chất
                                </Badge>
                              </td>
                              <td className="px-4 py-2">{pai.quantity || 0} {pai.unit || 'mg'}</td>
                              <td className="px-4 py-2">{pai.activeIngredient?.manufacturer || 'N/A'}</td>
                              <td className="px-4 py-2">{pai.activeIngredient?.testingStandard || 'N/A'}</td>
                              <td className="px-4 py-2">Hoạt chất chính</td>
                              <td className="px-4 py-2 text-right">
                                <div className="flex justify-end gap-1">
                                  <Button 
                                    type="button"
                                    variant="ghost" 
                                    size="icon" 
                                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                    onClick={() => {
                                      const activeIngredient: Ingredient = {
                                        type: 'active',
                                        itemId: pai.activeIngredientId,
                                        quantity: pai.quantity || 0,
                                        actualQuantity: pai.quantity || 0,
                                        unit: pai.unit || 'mg',
                                        function: 'Hoạt chất chính',
                                        itemName: pai.activeIngredient?.name,
                                        manufacturer: pai.activeIngredient?.manufacturer || '',
                                        standard: pai.activeIngredient?.testingStandard || ''
                                      };
                                      setCurrentIngredient(activeIngredient);
                                      ingredientForm.reset(activeIngredient);
                                      setShowIngredientDialog(true);
                                    }}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          
                          {/* Hiển thị tá dược tạm thời */}
                          {temporaryIngredients.map((ingredient, index) => (
                            <tr key={index}>
                              <td className="px-4 py-2">{ingredient.itemName}</td>
                              <td className="px-4 py-2">
                                <Badge variant="outline">
                                  Tá dược
                                </Badge>
                              </td>
                              <td className="px-4 py-2">
                                {ingredient.quantity} {ingredient.unit}
                                {ingredient.actualQuantity && ingredient.actualQuantity !== ingredient.quantity && (
                                  <span className="text-xs text-gray-500 block">
                                    Thực tế: {ingredient.actualQuantity} {ingredient.unit}
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-2">{ingredient.manufacturer || 'N/A'}</td>
                              <td className="px-4 py-2">{ingredient.standard || 'N/A'}</td>
                              <td className="px-4 py-2">{ingredient.function || '-'}</td>
                              <td className="px-4 py-2 text-right">
                                <div className="flex justify-end gap-1">
                                  <Button 
                                    type="button"
                                    variant="ghost" 
                                    size="icon" 
                                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                    onClick={() => {
                                      setCurrentIngredient(ingredient);
                                      ingredientForm.reset(ingredient);
                                      setShowIngredientDialog(true);
                                    }}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button 
                                    type="button"
                                    variant="ghost" 
                                    size="icon" 
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => {
                                      setTemporaryIngredients(temporaryIngredients.filter((_, i) => i !== index));
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
              
              <FormField
                control={formulationForm.control}
                name="auditReason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lý do thay đổi</FormLabel>
                    <FormControl>
                      <Input placeholder="Lý do tạo hoặc thay đổi công thức" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowFormulationDialog(false)}
                >
                  Hủy
                </Button>
                <Button type="submit" disabled={createFormulationMutation.isPending}>
                  {createFormulationMutation.isPending ? 'Đang lưu...' : 'Lưu công thức'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Ingredient Dialog */}
      <Dialog open={showIngredientDialog} onOpenChange={setShowIngredientDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {currentIngredient?.type === 'active' 
                ? 'Chỉnh sửa thông tin hoạt chất' 
                : currentIngredient 
                  ? 'Sửa tá dược' 
                  : 'Thêm tá dược mới'
              }
            </DialogTitle>
            <DialogDescription>
              {currentIngredient?.type === 'active' 
                ? 'Cập nhật thông tin chi tiết cho hoạt chất (Tên và hàm lượng lý thuyết được lấy từ sản phẩm)'
                : 'Nhập thông tin chi tiết cho tá dược'
              }
            </DialogDescription>
          </DialogHeader>
          
          <Form {...ingredientForm}>
            <form onSubmit={ingredientForm.handleSubmit(onSubmitIngredient)} className="space-y-4">
              <FormField
                control={ingredientForm.control}
                name="itemName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tên {currentIngredient?.type === 'active' ? 'hoạt chất' : 'tá dược'}</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder={`Nhập tên ${currentIngredient?.type === 'active' ? 'hoạt chất' : 'tá dược'}`} 
                        {...field} 
                        disabled={currentIngredient?.type === 'active'} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={ingredientForm.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Số lượng lý thuyết</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="Nhập số lượng lý thuyết" 
                          {...field}
                          onChange={e => field.onChange(parseFloat(e.target.value))}
                          disabled={currentIngredient?.type === 'active'} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={ingredientForm.control}
                  name="actualQuantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Số lượng thực tế</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="Nhập số lượng thực tế" 
                          value={field.value || ''}
                          onChange={e => field.onChange(e.target.value ? parseFloat(e.target.value) : null)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={ingredientForm.control}
                  name="unit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Đơn vị</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Ví dụ: mg, g, ml" 
                          {...field} 
                          disabled={currentIngredient?.type === 'active'} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={ingredientForm.control}
                  name="function"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tác dụng</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Ví dụ: Chất độn, chất liên kết, ..." 
                          {...field} 
                          disabled={currentIngredient?.type === 'active'}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={ingredientForm.control}
                name="manufacturer"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nhà sản xuất</FormLabel>
                    <FormControl>
                      <Input placeholder="Nhập tên nhà sản xuất..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={ingredientForm.control}
                name="standard"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tiêu chuẩn</FormLabel>
                    <FormControl>
                      <Input placeholder="Nhập tiêu chuẩn..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowIngredientDialog(false)}
                >
                  Hủy
                </Button>
                <Button type="submit">
                  {currentIngredient ? 'Cập nhật' : 'Thêm tá dược'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Production Batch Dialog */}
      <Dialog open={showBatchDialog} onOpenChange={setShowBatchDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {currentBatch ? 'Cập nhật lô sản xuất' : 'Tạo lô sản xuất mới'}
            </DialogTitle>
            <DialogDescription>
              Nhập thông tin chi tiết lô sản xuất
            </DialogDescription>
          </DialogHeader>
          <Form {...batchForm}>
            <form onSubmit={batchForm.handleSubmit(onSubmitBatch)} className="space-y-4 pt-4">
              <FormField
                control={batchForm.control}
                name="batchNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Số lô</FormLabel>
                    <FormControl>
                      <Input placeholder="Nhập số lô..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={batchForm.control}
                  name="productionDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ngày sản xuất</FormLabel>
                      <FormControl>
                        <Input 
                          type="date" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={batchForm.control}
                  name="expiryDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ngày hết hạn</FormLabel>
                      <FormControl>
                        <Input 
                          type="date" 
                          {...field} 
                          value={field.value || ''} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={batchForm.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Số lượng</FormLabel>
                      <FormControl>
                        <Input 
                          type="number"
                          min={0}
                          step={0.001}
                          placeholder="Nhập số lượng..."
                          {...field}
                          onChange={(e) => {
                            const value = parseFloat(e.target.value);
                            field.onChange(isNaN(value) ? undefined : value);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={batchForm.control}
                  name="unit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Đơn vị</FormLabel>
                      <FormControl>
                        <Input placeholder="kg, lít, viên..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={batchForm.control}
                name="batchType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Loại lô</FormLabel>
                    <Select
                      defaultValue={field.value}
                      onValueChange={(value) => {
                        field.onChange(value);
                        // Auto-generate study code if stability
                        if (value === "stability") {
                          const formulationCode = selectedFormulation?.code || "";
                          const date = new Date().toISOString().slice(2, 10).replace(/-/g, "");
                          batchForm.setValue("stabilityStudy.studyCode", `${formulationCode}-S${date}`);
                        }
                      }}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn loại lô" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="production">Lô sản xuất</SelectItem>
                        <SelectItem value="stability">Nghiên cứu độ ổn định</SelectItem>
                        <SelectItem value="research">Nghiên cứu phát triển</SelectItem>
                        <SelectItem value="pilot">Lô pilot</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={batchForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trạng thái</FormLabel>
                    <Select
                      defaultValue={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn trạng thái" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="pending">Đang chờ</SelectItem>
                        <SelectItem value="in-progress">Đang sản xuất</SelectItem>
                        <SelectItem value="completed">Hoàn thành</SelectItem>
                        <SelectItem value="cancelled">Đã hủy</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={batchForm.control}
                name="manufacturingSite"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Địa điểm sản xuất</FormLabel>
                    <FormControl>
                      <Input placeholder="Nhà máy, phân xưởng..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={batchForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ghi chú</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Nhập ghi chú nếu có..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {/* Stability study specific fields */}
              {batchForm.watch("batchType") === "stability" && (
                <div className="p-4 border rounded-md bg-blue-50 space-y-3">
                  <div className="font-medium text-blue-700">Thông tin nghiên cứu độ ổn định</div>
                  
                  <FormField
                    control={batchForm.control}
                    name="stabilityStudy.studyCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Mã nghiên cứu</FormLabel>
                        <FormControl>
                          <Input placeholder="Nhập mã nghiên cứu độ ổn định..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={batchForm.control}
                    name="stabilityStudy.studyType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Loại nghiên cứu</FormLabel>
                        <Select
                          defaultValue={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Chọn loại nghiên cứu" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="accelerated">Tăng tốc (40°C/75%RH)</SelectItem>
                            <SelectItem value="intermediate">Trung gian (30°C/65%RH)</SelectItem>
                            <SelectItem value="long_term">Dài hạn (25°C/60%RH)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={batchForm.control}
                    name="stabilityStudy.storageConditions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Điều kiện bảo quản</FormLabel>
                        <FormControl>
                          <Input placeholder="Nhiệt độ/Độ ẩm..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div>
                    <Label>Mốc thời gian (tháng)</Label>
                    <div className="grid grid-cols-4 gap-2 mt-1">
                      {[1, 3, 6, 9, 12, 18, 24, 36].map((month) => (
                        <div key={month} className="flex items-center space-x-2">
                          <Checkbox 
                            id={`month-${month}`}
                            checked={(batchForm.watch("stabilityStudy.timepoints") || []).includes(month)}
                            onCheckedChange={(checked) => {
                              const currentTimepoints = batchForm.watch("stabilityStudy.timepoints") || [];
                              if (checked) {
                                batchForm.setValue("stabilityStudy.timepoints", [...currentTimepoints, month].sort((a, b) => a - b));
                              } else {
                                batchForm.setValue("stabilityStudy.timepoints", currentTimepoints.filter(tp => tp !== month));
                              }
                            }}
                          />
                          <label
                            htmlFor={`month-${month}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            {month}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              
              <FormField
                control={batchForm.control}
                name="auditReason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lý do tạo lô</FormLabel>
                    <FormControl>
                      <Input placeholder="Nhập lý do tạo lô..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowBatchDialog(false)}
                >
                  Hủy
                </Button>
                <Button type="submit">
                  {currentBatch ? 'Cập nhật' : 'Tạo lô sản xuất'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProductDetailPage;