import React, { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Search, Plus, Edit, Trash2, FileText, ChevronDown, ChevronRight, FlaskConical, CheckCircle, XCircle, Save, Info, Beaker, AlertTriangle } from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";

import { 
  insertFormulationSchema, 
  insertFormulationIngredientSchema,
  Product, 
  Formulation,
  FormulationIngredient,
  ActiveIngredient
} from '@shared/schema';

// Custom schema with audit reason
const formulationWithAuditSchema = insertFormulationSchema
  .extend({
    auditReason: z.string().min(1, { message: "Vui lòng nhập lý do thay đổi" })
  });

type FormulationWithAudit = z.infer<typeof formulationWithAuditSchema>;

// Schema for ingredient
const ingredientSchema = insertFormulationIngredientSchema
  .extend({
    itemName: z.string().optional(),
    manufacturer: z.string().optional(),
    batchNumber: z.string().optional(),
    amountAdded: z.number().optional().nullable().default(null), // Make nullable with default null
    amountUnit: z.string().optional().default("mg"), // Default to mg 
    originCountry: z.string().optional(),
    productActiveIngredientId: z.number().optional()
  })
  .refine(data => {
    // If it's an active ingredient, it must have an itemId
    if (data.type === 'active' && !data.itemId) {
      return false;
    }
    // If it's an excipient, it must have an itemName
    if (data.type === 'excipient' && !data.itemName) {
      return false;
    }
    return true;
  }, {
    message: "Vui lòng chọn hoạt chất hoặc nhập tên tá dược",
    path: ['itemId']
  });

type Ingredient = z.infer<typeof ingredientSchema>;

const FormulationManagementPage = () => {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [showFormulationForm, setShowFormulationForm] = useState(false);
  const [selectedFormulation, setSelectedFormulation] = useState<Formulation | null>(null);
  const [productSearchResults, setProductSearchResults] = useState<Product[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [showIngredientForm, setShowIngredientForm] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [currentIngredient, setCurrentIngredient] = useState<Ingredient | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all products
  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ['/api/products'],
  });

  // Fetch all active ingredients (for reference)
  const { data: allActiveIngredients = [] } = useQuery<ActiveIngredient[]>({
    queryKey: ['/api/active-ingredients'],
  });
  
  // Fetch product-specific active ingredients
  const { data: productActiveIngredients = [], isLoading: productIngredientsLoading } = useQuery<any[]>({
    queryKey: ['/api/products', selectedProduct?.id, 'active-ingredients'],
    queryFn: async () => {
      if (!selectedProduct?.id) return [];
      const response = await fetch(`/api/products/${selectedProduct.id}/active-ingredients`);
      if (!response.ok) {
        throw new Error('Failed to fetch product active ingredients');
      }
      return response.json();
    },
    enabled: !!selectedProduct?.id,
  });

  // Fetch formulations for selected product
  const { data: formulations = [], isLoading: formulationsLoading } = useQuery<Formulation[]>({
    queryKey: ['/api/products', selectedProduct?.id, 'formulations'],
    queryFn: async () => {
      if (!selectedProduct?.id) return [];
      const response = await fetch(`/api/products/${selectedProduct.id}/formulations`);
      if (!response.ok) {
        throw new Error('Failed to fetch formulations');
      }
      return response.json();
    },
    enabled: !!selectedProduct?.id,
  });

  // Filter products based on search term
  useEffect(() => {
    if (searchTerm.trim() === '') {
      setProductSearchResults(products);
    } else {
      const filtered = products.filter(product => 
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        product.code.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setProductSearchResults(filtered);
    }
  }, [searchTerm, products]);

  // Delete formulation mutation
  const deleteFormulationMutation = useMutation({
    mutationFn: async (data: { id: number, auditReason: string }) => {
      try {
        console.log("Deleting formulation:", data);
        
        const response = await fetch(`/api/formulations/${data.id}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ auditReason: data.auditReason }),
          credentials: 'include'
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to delete formulation: ${errorText}`);
        }
        
        return { success: true };
      } catch (error) {
        console.error("Error deleting formulation:", error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: "Công thức đã được xóa",
        description: "Công thức đã bị xóa thành công",
        variant: "default",
      });
      setShowDeleteDialog(false);
      setSelectedFormulation(null);
      setDeleteReason("");
      queryClient.invalidateQueries({ queryKey: ['/api/products', selectedProduct?.id, 'formulations'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Lỗi khi xóa công thức",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Create formulation mutation
  const createFormulationMutation = useMutation({
    mutationFn: async (data: FormulationWithAudit & { ingredients: Ingredient[] }) => {
      console.log("Create mutation function called with data:", data);
      
      // First create the formulation - remove audit fields not needed for the API
      const { ingredients: ingredientsList, auditReason, ...formulationData } = data;
      console.log("Submitting formulation data:", formulationData);
      
      try {
        // Manually create a proper formulation object to avoid type issues
        const formData = {
          productId: formulationData.productId,
          version: formulationData.version,
          name: formulationData.name,
          code: formulationData.code, 
          status: formulationData.status || 'draft',
          description: formulationData.description || null,
          // Server will add createdBy from the session
        };
        
        console.log("Final API formulation data:", formData);
        
        // Direct fetch approach as a fallback
        const response = await fetch('/api/formulations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formData),
          credentials: 'include'
        });
        
        console.log("Formulation API response status:", response.status);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error("API error response:", errorText);
          throw new Error(`Failed to create formulation: ${errorText}`);
        }
        
        const newFormulation = await response.json();
        console.log("Created new formulation:", newFormulation);
        
        // Then add ingredients
        if (ingredientsList.length > 0) {
          console.log("Adding ingredients:", ingredientsList.length);
          for (const ingredient of ingredientsList) {
            // Create a new object with proper formulationId
            const ingredientData = {
              formulationId: newFormulation.id,
              type: ingredient.type,
              itemId: ingredient.itemId,
              quantity: ingredient.quantity,
              unit: ingredient.unit,
              function: ingredient.function || null,
              itemName: ingredient.itemName || null,
              manufacturer: ingredient.manufacturer || null,
              batchNumber: ingredient.batchNumber || null,
              amountAdded: ingredient.amountAdded || null,
              amountUnit: ingredient.amountUnit || "mg",
              originCountry: ingredient.originCountry || null
            };
            
            console.log("Adding ingredient:", ingredientData);
            
            // Direct fetch approach as a fallback
            const ingredientResponse = await fetch('/api/formulation-ingredients', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify(ingredientData),
              credentials: 'include'
            });
            
            if (!ingredientResponse.ok) {
              const errorText = await ingredientResponse.text();
              console.error("Ingredient API error:", errorText);
            }
          }
        }
        
        return newFormulation;
      } catch (error) {
        console.error("Error in mutation function:", error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: "Công thức đã được tạo thành công",
        variant: "default",
      });
      setShowFormulationForm(false);
      setIngredients([]);
      queryClient.invalidateQueries({ queryKey: ['/api/products', selectedProduct?.id, 'formulations'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Lỗi khi tạo công thức",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Update formulation mutation
  const updateFormulationMutation = useMutation({
    mutationFn: async (data: FormulationWithAudit & { id: number, ingredients: Ingredient[] }) => {
      console.log("Update mutation function called with data:", data);
      
      // Extract needed data
      const { ingredients: ingredientsList, auditReason, id, ...formulationData } = data;
      console.log("Submitting update formulation data:", formulationData);
      
      try {
        // Create formulation update object
        const formData = {
          productId: formulationData.productId,
          version: formulationData.version,
          name: formulationData.name,
          code: formulationData.code, 
          status: formulationData.status || 'draft',
          description: formulationData.description || null,
          auditReason: auditReason || "Cập nhật công thức"
        };
        
        console.log("Final API update formulation data:", formData);
        
        // Update the formulation
        const response = await fetch(`/api/formulations/${id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formData),
          credentials: 'include'
        });
        
        console.log("Formulation update API response status:", response.status);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error("API error response:", errorText);
          throw new Error(`Failed to update formulation: ${errorText}`);
        }
        
        // Kiểm tra content-type để đảm bảo json
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          console.error("Response is not JSON:", contentType);
          const text = await response.text();
          console.error("Response text:", text);
          throw new Error("API response is not in JSON format");
        }
        
        let formResult;
        try {
          formResult = await response.json();
          console.log("Updated formulation:", formResult);
        } catch (jsonError) {
          console.error("Error parsing JSON response:", jsonError);
          throw new Error("Failed to parse API response");
        }
        
        // First delete existing ingredients
        console.log(`Deleting existing ingredients for formulation ${id}`);
        const deleteResponse = await fetch(`/api/formulations/${id}/ingredients`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include'
        });
        
        if (!deleteResponse.ok) {
          console.warn("Warning: Failed to delete existing ingredients");
        }
        
        // Then add new ingredients
        if (ingredientsList && ingredientsList.length > 0) {
          console.log("Adding updated ingredients:", ingredientsList.length);
          for (const ingredient of ingredientsList) {
            // Create a new ingredient object with proper formulationId
            const ingredientData = {
              formulationId: id,
              type: ingredient.type,
              itemId: ingredient.itemId,
              quantity: ingredient.quantity || 0,
              unit: ingredient.unit,
              function: ingredient.function || null,
              itemName: ingredient.itemName || null,
              manufacturer: ingredient.manufacturer || null,
              batchNumber: ingredient.batchNumber || null,
              amountAdded: ingredient.amountAdded || null,
              amountUnit: ingredient.amountUnit || "mg",
              originCountry: ingredient.originCountry || null
            };
            
            console.log("Adding ingredient:", ingredientData);
            
            const ingredientResponse = await fetch('/api/formulation-ingredients', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify(ingredientData),
              credentials: 'include'
            });
            
            if (!ingredientResponse.ok) {
              const errorText = await ingredientResponse.text();
              console.error("Ingredient API error:", errorText);
            }
          }
        }
        
        return formResult;
      } catch (error) {
        console.error("Error in update mutation function:", error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: "Công thức đã được cập nhật thành công",
        variant: "default",
      });
      setShowFormulationForm(false);
      setSelectedFormulation(null);
      setIngredients([]);
      queryClient.invalidateQueries({ queryKey: ['/api/products', selectedProduct?.id, 'formulations'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Lỗi khi cập nhật công thức",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Formulation form
  const formulationForm = useForm<FormulationWithAudit>({
    resolver: zodResolver(formulationWithAuditSchema),
    defaultValues: {
      productId: undefined,
      version: "",
      name: "",
      code: "",
      status: "draft",
      description: "",
      auditReason: ""
    }
  });

  // Default values for ingredient form
  const defaultIngredientValues = {
    type: "active",
    itemId: undefined,
    itemName: "",
    quantity: undefined,
    unit: "mg",
    function: "API", // Default for active ingredients
    manufacturer: "",
    batchNumber: "",
    amountAdded: null,
    amountUnit: "mg",
    originCountry: "",
    productActiveIngredientId: undefined
  };
  
  // Ingredient form
  const ingredientForm = useForm<Ingredient>({
    resolver: zodResolver(ingredientSchema),
    defaultValues: defaultIngredientValues
  });

  // Handle formulation form submission
  const onSubmitFormulation = (data: FormulationWithAudit) => {
    console.log("Form submission data:", data);
    console.log("Current ingredients:", ingredients);
    console.log("Form errors:", formulationForm.formState.errors);
    
    // Bỏ qua việc kiểm tra trực tiếp các trường, tin tưởng vào dữ liệu đã được xác thực bởi resolver
    
    // Make sure productId is set
    if (!data.productId && selectedProduct) {
      data.productId = selectedProduct.id;
    }
    
    // Ensure we have a valid product ID for extra safety
    if (!data.productId) {
      console.error("Missing product ID");
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn sản phẩm trước khi cập nhật công thức.",
        variant: "destructive",
      });
      return;
    }
    
    // Prepare data for submission
    const submitData = {
      productId: data.productId,
      version: data.version,
      name: data.name,
      code: data.code,
      status: data.status || 'draft',
      description: data.description || null,
      auditReason: data.auditReason || (selectedFormulation ? "Cập nhật công thức" : "Tạo công thức mới"),
      ingredients: ingredients
    };
    
    // Submit the form data
    console.log("Submitting formulation with ingredients:", ingredients.length);
    console.log("Final submission data:", submitData);
    
    // Use the appropriate mutation based on whether we're creating or updating
    if (selectedFormulation) {
      // Update existing formulation
      const updateData = {
        ...submitData,
        id: selectedFormulation.id
      };
      console.log("Updating formulation with ID:", selectedFormulation.id);
      updateFormulationMutation.mutate(updateData as any);
    } else {
      // Create new formulation
      createFormulationMutation.mutate(submitData as any);
    }
  };

  // Handle ingredient form submission
  const onSubmitIngredient = (data: Ingredient) => {
    if (currentIngredient) {
      // Edit existing ingredient
      const updatedIngredients = ingredients.map(ing => 
        ing === currentIngredient ? { ...data } : ing
      );
      setIngredients(updatedIngredients);
      setShowIngredientForm(false);
    } else {
      // Add new ingredient
      let processedData = { ...data };
      
      // Handle active ingredient (linked to product's active ingredients)
      if (data.type === "active" && data.itemId) {
        // Find the active ingredient from the product's declared ingredients
        const prodIngredient = productActiveIngredients.find(
          pi => pi.activeIngredientId === data.itemId
        );
        
        if (prodIngredient && prodIngredient.activeIngredient) {
          // Use the active ingredient details from the product
          processedData.itemName = prodIngredient.activeIngredient.name;
          // Store the product's active ingredient ID for reference
          processedData.productActiveIngredientId = prodIngredient.id;
          
          // If manufacturer not specified, use the one from active ingredient record
          if (!processedData.manufacturer && prodIngredient.activeIngredient.manufacturer) {
            processedData.manufacturer = prodIngredient.activeIngredient.manufacturer;
          }
          
          // Default origin country to match manufacturer if not specified
          if (!processedData.originCountry && prodIngredient.activeIngredient.manufacturer) {
            processedData.originCountry = prodIngredient.activeIngredient.manufacturer;
          }
        }
      }
      
      // Handle excipient (tá dược)
      if (data.type === "excipient" && data.itemName) {
        // For excipients, we don't have an actual ID in the database, 
        // so we'll create a custom ID to track it in the formulation
        processedData.itemId = -Math.floor(Math.random() * 1000); // Negative ID to avoid conflicts
      }
      
      // Ensure quantity is a number
      if (typeof processedData.quantity === 'string') {
        processedData.quantity = parseFloat(processedData.quantity);
      }
      
      setIngredients([...ingredients, processedData]);
    }
    
    // Log the current ingredients for debugging
    console.log("Current ingredients:", ingredients);
    
    setShowIngredientForm(false);
    setCurrentIngredient(null);
    ingredientForm.reset();
  };

  // Reset formulation form when selected formulation changes
  // Fetch formulation ingredients when editing
  const { data: formulationIngredients = [] } = useQuery<Ingredient[]>({
    queryKey: ['/api/formulations', selectedFormulation?.id, 'ingredients'],
    queryFn: async () => {
      if (!selectedFormulation?.id) return [];
      console.log("Fetching ingredients for formulation:", selectedFormulation.id);
      const response = await fetch(`/api/formulations/${selectedFormulation.id}/ingredients`);
      if (!response.ok) {
        throw new Error('Failed to fetch formulation ingredients');
      }
      return response.json();
    },
    enabled: !!selectedFormulation?.id
  });
  
  useEffect(() => {
    if (selectedProduct) {
      formulationForm.setValue('productId', selectedProduct.id);
      
      // If creating a new formulation, pre-populate active ingredients
      if (!selectedFormulation && productActiveIngredients.length > 0) {
        // Prepare default ingredients list with the product's active ingredients
        const defaultIngredients = productActiveIngredients.map(prodIngredient => {
          return {
            type: "active",
            itemId: prodIngredient.activeIngredientId,
            itemName: prodIngredient.activeIngredient?.name || "",
            quantity: prodIngredient.quantity,
            unit: prodIngredient.unit || "mg",
            function: "API",
            manufacturer: prodIngredient.activeIngredient?.manufacturer || "",
            productActiveIngredientId: prodIngredient.id,
            batchNumber: "",
            amountAdded: null,
            amountUnit: "mg",
            originCountry: prodIngredient.activeIngredient?.manufacturer || ""
          };
        });
        
        setIngredients(defaultIngredients);
      }
    }
    
    if (selectedFormulation) {
      formulationForm.reset({
        productId: selectedFormulation.productId,
        version: selectedFormulation.version,
        name: selectedFormulation.name,
        code: selectedFormulation.code,
        status: selectedFormulation.status,
        description: selectedFormulation.description || "",
        auditReason: ""
      });
      
      // Use fetched ingredients data if available
      if (formulationIngredients.length > 0) {
        console.log("Setting ingredients from API fetch:", formulationIngredients);
        setIngredients(formulationIngredients);
      } 
      // Fallback to ingredients on the formulation object if available
      else if (selectedFormulation.ingredients) {
        console.log("Setting ingredients from formulation object:", selectedFormulation.ingredients);
        setIngredients(selectedFormulation.ingredients);
      }
    } else {
      formulationForm.reset({
        productId: selectedProduct?.id,
        version: "",
        name: "",
        code: "",
        status: "draft",
        description: "",
        auditReason: ""
      });
      
      // Don't clear ingredients here as we're pre-populating them above
    }
  }, [selectedProduct, selectedFormulation, productActiveIngredients, formulationIngredients]);
  
  // Handle ingredient type change
  useEffect(() => {
    const subscription = ingredientForm.watch((value, { name }) => {
      if (name === 'type') {
        // When changing type, clear the relevant fields 
        // based on the new type selection
        if (value.type === 'active') {
          ingredientForm.setValue('itemName', '');
        } else if (value.type === 'excipient') {
          ingredientForm.setValue('itemId', undefined);
        }
      }
    });
    
    return () => subscription.unsubscribe();
  }, [ingredientForm]);

  // Format the product display
  const formatProductDisplay = (product: Product) => {
    return `${product.name} (${product.code})`;
  };

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800">Đang sử dụng</Badge>;
      case 'draft':
        return <Badge className="bg-blue-100 text-blue-800">Bản nháp</Badge>;
      case 'deprecated':
        return <Badge className="bg-yellow-100 text-yellow-800">Không sử dụng</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <MainLayout title="Formulation Management">
      <div className="container p-6 mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý công thức</h1>
          <p className="text-gray-500 mt-1">Quản lý công thức sản xuất cho các sản phẩm</p>
        </div>
      </div>
      
      {/* Product Selection */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="block text-sm font-medium mb-2">Chọn sản phẩm</div>
          <Popover open={showProductDropdown} onOpenChange={setShowProductDropdown}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                className="w-full justify-between"
                onClick={() => setShowProductDropdown(!showProductDropdown)}
              >
                {selectedProduct ? (
                  <div className="flex items-center">
                    <FlaskConical className="h-5 w-5 text-blue-600 mr-2" />
                    <span>{formatProductDisplay(selectedProduct)}</span>
                  </div>
                ) : (
                  <span className="text-gray-500">Chọn sản phẩm để xem và quản lý công thức</span>
                )}
                <ChevronDown className="h-4 w-4 ml-2 opacity-50 shrink-0" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0">
              <div className="p-2 border-b">
                <div className="relative">
                  <Search className="h-4 w-4 absolute left-3 top-3 text-gray-400" />
                  <Input 
                    placeholder="Tìm kiếm sản phẩm..."
                    className="pl-9"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              
              <div className="max-h-[300px] overflow-y-auto">
                {productsLoading ? (
                  <div className="p-4 text-center">
                    <p>Đang tải sản phẩm...</p>
                  </div>
                ) : productSearchResults.length === 0 ? (
                  <div className="p-4 text-center text-gray-500">
                    Không tìm thấy sản phẩm
                  </div>
                ) : (
                  productSearchResults.map(product => (
                    <div 
                      key={product.id}
                      className="p-3 hover:bg-gray-50 cursor-pointer flex items-center justify-between"
                      onClick={() => {
                        setSelectedProduct(product);
                        setShowProductDropdown(false);
                      }}
                    >
                      <div>
                        <div className="font-medium">{product.name}</div>
                        <div className="text-xs text-gray-500">{product.code} • {product.dosageForm}</div>
                      </div>
                      
                      {selectedProduct && selectedProduct.id === product.id && (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      )}
                    </div>
                  ))
                )}
              </div>
            </PopoverContent>
          </Popover>
        </CardContent>
      </Card>
      
      {/* Formulations List */}
      {selectedProduct && (
        <Card>
          <CardHeader className="pb-3 flex justify-between items-center">
            <div>
              <CardTitle className="flex items-center">
                <FlaskConical className="h-5 w-5 mr-2 text-blue-600" />
                Công thức của {selectedProduct.name}
              </CardTitle>
              <CardDescription>
                Quản lý tất cả các phiên bản công thức của sản phẩm
              </CardDescription>
            </div>
            
            <div className="flex gap-2">
              <Button 
                onClick={() => {
                  setSelectedFormulation(null);
                  setShowFormulationForm(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Công thức mới
              </Button>

            </div>
          </CardHeader>
          
          <CardContent>
            {formulationsLoading ? (
              <div className="p-8 text-center">
                <p>Đang tải công thức...</p>
              </div>
            ) : !formulations || formulations.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <p className="mb-2">Chưa có công thức nào cho sản phẩm này</p>
                <p>Nhấn vào nút "Công thức mới" ở trên để bắt đầu</p>
              </div>
            ) : (
              <div className="divide-y">
                {formulations.map(formulation => (
                  <div key={formulation.id} className="py-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium text-lg">
                            {formulation.code}
                          </h3>
                          {getStatusBadge(formulation.status)}
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          Phiên bản {formulation.version} • 
                          {formulation.effectiveDate ? ` Hiệu lực từ ${new Date(formulation.effectiveDate).toLocaleDateString('vi-VN')}` : ' Chưa áp dụng'}
                          {formulation.expiryDate && ` đến ${new Date(formulation.expiryDate).toLocaleDateString('vi-VN')}`}
                        </p>
                        {formulation.description && (
                          <p className="text-sm mt-2">{formulation.description}</p>
                        )}
                      </div>
                      
                      <div className="flex gap-1">
                        <Button 
                          variant="ghost" 
                          size="icon"
                          className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          onClick={() => {
                            setSelectedFormulation(formulation);
                            setShowFormulationForm(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          className="text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                          onClick={() => {
                            // Use client-side routing instead of direct window.location change
                            window.history.pushState({}, "", `/formulations/${formulation.id}`);
                            // Force a navigation event for the router to detect
                            window.dispatchEvent(new PopStateEvent('popstate'));
                          }}
                        >
                          <FileText className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => {
                            setSelectedFormulation(formulation);
                            setShowDeleteDialog(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="mt-4">
                      <h4 className="text-sm font-medium mb-2">
                        Danh sách thành phần ({formulation.ingredients?.length || 0})
                      </h4>
                      
                      {formulation.ingredients && formulation.ingredients.length > 0 ? (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Tên thành phần</TableHead>
                              <TableHead>Loại</TableHead>
                              <TableHead>Số lượng</TableHead>
                              <TableHead>Nhà sản xuất</TableHead>
                              <TableHead>Số lô</TableHead>
                              <TableHead>Lượng thực tế</TableHead>
                              <TableHead>Chức năng</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {formulation.ingredients.map(ingredient => (
                              <TableRow key={ingredient.id}>
                                <TableCell>{ingredient.itemName || `Item ID: ${ingredient.itemId}`}</TableCell>
                                <TableCell>
                                  <Badge variant="outline">
                                    {ingredient.type === 'active' ? 'Hoạt chất' : 
                                    ingredient.type === 'excipient' ? 'Tá dược' : ingredient.type}
                                  </Badge>
                                </TableCell>
                                <TableCell>{ingredient.quantity} {ingredient.unit}</TableCell>
                                <TableCell>{ingredient.manufacturer || '-'}</TableCell>
                                <TableCell>{ingredient.batchNumber || '-'}</TableCell>
                                <TableCell>{ingredient.amountAdded ? `${ingredient.amountAdded} ${ingredient.amountUnit || 'mg'}` : '-'}</TableCell>
                                <TableCell>{ingredient.function || '-'}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      ) : (
                        <div className="text-center py-4 text-gray-500 border rounded">
                          Chưa có thông tin về thành phần
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Formulation Form Dialog */}
      <Dialog 
        open={showFormulationForm} 
        onOpenChange={(open) => {
          // When dialog is closed, reset the formulation form if needed
          if (!open) {
            // Reset the form when dialog closes
            formulationForm.reset();
            setSelectedFormulation(null);
            setIngredients([]);
          }
          setShowFormulationForm(open);
      }}>
        <DialogContent className="max-w-3xl flex flex-col max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{selectedFormulation ? "Chỉnh sửa công thức" : "Thêm công thức mới"}</DialogTitle>
            <DialogDescription>
              {selectedFormulation 
                ? "Cập nhật thông tin cho công thức đã chọn." 
                : "Điền thông tin để tạo công thức mới."}
            </DialogDescription>
          </DialogHeader>

          <Form {...formulationForm}>
            <form id="formulation-form" onSubmit={(e) => {
              e.preventDefault();
              console.log("Form submit event triggered");
              formulationForm.handleSubmit(onSubmitFormulation)(e);
            }} className="space-y-6 overflow-y-auto flex-grow pr-1">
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
                        <Input placeholder="Ví dụ: 1.0, 2.1" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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
                
                <FormField
                  control={formulationForm.control}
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
                          <SelectItem value="deprecated">Không sử dụng</SelectItem>
                        </SelectContent>
                      </Select>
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
                      <Textarea
                        placeholder="Nhập mô tả công thức"
                        className="min-h-[80px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div>
                {/* Active Ingredients Section */}
                <div className="mb-6">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-medium">Hoạt chất đã khai báo</h3>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCurrentIngredient(null);
                        ingredientForm.setValue('type', 'active');
                        setShowIngredientForm(true);
                      }}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Cập nhật thông tin lô
                    </Button>
                  </div>
                  
                  <div className="bg-blue-50 p-2 rounded-md mb-2 text-sm text-blue-700">
                    <Info className="h-4 w-4 inline-block mr-1" />
                    Các hoạt chất được tự động lấy từ danh sách hoạt chất khai báo trên sản phẩm.
                    Cập nhật thông tin lô để thêm số lô, nhà sản xuất cụ thể cho mỗi lần sản xuất.
                  </div>
                  
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-blue-50">
                        <TableHead>Tên hoạt chất</TableHead>
                        <TableHead>Liều lượng</TableHead>
                        <TableHead>Thực tế</TableHead>
                        <TableHead>Nhà sản xuất</TableHead>
                        <TableHead>Số lô</TableHead>
                        <TableHead>Lượng thực tế</TableHead>
                        <TableHead className="text-right">Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ingredients
                        .filter(ing => ing.type === 'active')
                        .map((ingredient, index) => {
                          // Find the declared ingredient from product
                          const declaredIngredient = productActiveIngredients.find(
                            pi => pi.activeIngredientId === ingredient.itemId
                          );
                          
                          return (
                            <TableRow key={index}>
                              <TableCell className="font-medium">{
                                allActiveIngredients.find(ai => ai.id === ingredient.itemId)?.name || 
                                ingredient.itemName || 
                                `ID: ${ingredient.itemId}`
                              }</TableCell>
                              <TableCell>
                                {declaredIngredient ? 
                                  `${declaredIngredient.quantity} ${declaredIngredient.unit}` : 
                                  '-'}
                              </TableCell>
                              <TableCell>{ingredient.quantity} {ingredient.unit}</TableCell>
                              <TableCell>{ingredient.manufacturer || '-'}</TableCell>
                              <TableCell>{ingredient.batchNumber || '-'}</TableCell>
                              <TableCell>{ingredient.amountAdded ? `${ingredient.amountAdded} ${ingredient.amountUnit || 'mg'}` : '-'}</TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end space-x-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => {
                                      console.log("Editing active ingredient:", ingredient);
                                      setCurrentIngredient(ingredient);
                                      // Reset form with defaults first, then apply ingredient values
                                      ingredientForm.reset({
                                        ...defaultIngredientValues,
                                        ...ingredient
                                      });
                                      setShowIngredientForm(true);
                                    }}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      }
                    </TableBody>
                  </Table>
                </div>
                
                {/* Excipients Section */}
                <div className="mb-2">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-medium">Tá dược bổ sung</h3>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setCurrentIngredient(null);
                        ingredientForm.setValue('type', 'excipient');
                        setShowIngredientForm(true);
                      }}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Thêm tá dược
                    </Button>
                  </div>
                
                  {ingredients.filter(ing => ing.type === 'excipient').length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tên tá dược</TableHead>
                        <TableHead>Số lượng</TableHead>
                        <TableHead>Chức năng</TableHead>
                        <TableHead className="text-right">Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ingredients
                        .filter(ing => ing.type === 'excipient')
                        .map((ingredient, index) => (
                          <TableRow key={index}>
                            <TableCell>{ingredient.itemName || '-'}</TableCell>
                            <TableCell>{ingredient.quantity} {ingredient.unit}</TableCell>
                            <TableCell>{ingredient.function || '-'}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end space-x-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => {
                                    console.log("Editing excipient ingredient:", ingredient);
                                    setCurrentIngredient(ingredient);
                                    // Reset form with defaults first, then apply ingredient values
                                    ingredientForm.reset({
                                      ...defaultIngredientValues,
                                      ...ingredient
                                    });
                                    setShowIngredientForm(true);
                                  }}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                  onClick={() => {
                                    setIngredients(ingredients.filter(ing => ing !== ingredient));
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
                  <div className="text-center py-4 border rounded text-gray-500">
                    Chưa có tá dược nào được thêm. Nhấn "Thêm tá dược" để bổ sung.
                  </div>
                )}
                </div>
              </div>

              <FormField
                control={formulationForm.control}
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
            </form>
            <DialogFooter className="mt-6 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowFormulationForm(false)}
              >
                Hủy
              </Button>
              <Button 
                type="button"
                onClick={async () => {
                  console.log("Submit button clicked directly");
                  
                  // Get form values manually
                  const formData = formulationForm.getValues();
                  console.log("Form data from getValues:", formData);
                  
                  // Kiểm tra nếu đang có form errors hiển thị
                  const hasFormErrors = Object.keys(formulationForm.formState.errors).length > 0;
                  if (hasFormErrors) {
                    console.error("Form has validation errors:", formulationForm.formState.errors);
                    // Không hiển thị toast bổ sung vì các lỗi đã được hiển thị bởi FormMessage
                    return;
                  }
                  
                  // In giá trị các trường quan trọng để debug
                  console.log("name:", formData.name);
                  console.log("code:", formData.code);
                  console.log("version:", formData.version);
                  
                  // Add ingredients to the data
                  formData.productId = selectedProduct?.id;
                  
                  // Thêm ingredients vào formData để đảm bảo chúng được gửi đi đầy đủ
                  // Đây là lỗi chính khiến nút Cập nhật không hoạt động
                  formData.ingredients = ingredients;
                  
                  // Kiểm tra lý do thay đổi nếu đang cập nhật
                  if (selectedFormulation && (!formData.auditReason || formData.auditReason.trim() === '')) {
                    console.error("Missing audit reason for update");
                    toast({
                      title: "Vui lòng nhập lý do thay đổi",
                      description: "Khi cập nhật công thức, bạn cần nhập lý do thay đổi.",
                      variant: "destructive",
                    });
                    return;
                  }
                  
                  try {
                    // Gọi hàm xử lý
                    console.log("Calling onSubmitFormulation with valid data");
                    onSubmitFormulation(formData);
                  } catch (error) {
                    console.error("Error submitting form:", error);
                    toast({
                      title: "Lỗi xử lý dữ liệu",
                      description: "Đã xảy ra lỗi khi xử lý dữ liệu. Vui lòng thử lại.",
                      variant: "destructive",
                    });
                  }
                }}
                disabled={createFormulationMutation.isPending || updateFormulationMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {createFormulationMutation.isPending || updateFormulationMutation.isPending 
                  ? "Đang lưu..." 
                  : (selectedFormulation ? "Cập nhật" : "Tạo mới")}
              </Button>
            </DialogFooter>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Ingredient Form Dialog */}
      <Dialog 
        open={showIngredientForm} 
        onOpenChange={(open) => {
          if (!open) {
            setCurrentIngredient(null);
            // Reset form properly when dialog closes
            ingredientForm.reset(defaultIngredientValues);
          }
          setShowIngredientForm(open);
      }}>
        <DialogContent className="sm:max-w-[500px] flex flex-col max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{currentIngredient ? "Chỉnh sửa thành phần" : "Thêm thành phần mới"}</DialogTitle>
            <DialogDescription>
              Nhập thông tin chi tiết về thành phần
            </DialogDescription>
          </DialogHeader>

          <Form {...ingredientForm}>
            <form id="ingredient-form" onSubmit={(e) => {
              e.preventDefault();
              console.log("Ingredient form submit triggered");
              ingredientForm.handleSubmit(onSubmitIngredient)(e);
            }} className="space-y-4 overflow-y-auto flex-grow">
              <FormField
                control={ingredientForm.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Loại thành phần</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn loại thành phần" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">Hoạt chất</SelectItem>
                        <SelectItem value="excipient">Tá dược</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {ingredientForm.watch('type') === 'active' && (
                <FormField
                  control={ingredientForm.control}
                  name="itemId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hoạt chất</FormLabel>
                      <Select
                        onValueChange={(value) => field.onChange(parseInt(value))}
                        value={field.value?.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn hoạt chất" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {productIngredientsLoading ? (
                            <SelectItem value="">Đang tải hoạt chất...</SelectItem>
                          ) : productActiveIngredients.length === 0 ? (
                            <SelectItem value="">Không có hoạt chất cho sản phẩm này</SelectItem>
                          ) : (
                            productActiveIngredients.map(item => (
                              <SelectItem key={item.activeIngredientId} value={item.activeIngredientId.toString()}>
                                {item.activeIngredient?.name} ({item.activeIngredient?.code}) - {item.quantity}{item.unit}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              
              {ingredientForm.watch('type') === 'excipient' && (
                <FormField
                  control={ingredientForm.control}
                  name="itemName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tên tá dược</FormLabel>
                      <FormControl>
                        <Input placeholder="Nhập tên tá dược" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={ingredientForm.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Số lượng</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Nhập số lượng"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value))}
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
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn đơn vị" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="mg">mg</SelectItem>
                          <SelectItem value="g">g</SelectItem>
                          <SelectItem value="ml">ml</SelectItem>
                          <SelectItem value="µg">µg</SelectItem>
                          <SelectItem value="%">%</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              {ingredientForm.watch('type') === 'active' && (
                <>
                  <FormField
                    control={ingredientForm.control}
                    name="manufacturer"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nhà sản xuất</FormLabel>
                        <FormControl>
                          <Input placeholder="Nhập nhà sản xuất" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={ingredientForm.control}
                    name="batchNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Số lô</FormLabel>
                        <FormControl>
                          <Input placeholder="Nhập số lô" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={ingredientForm.control}
                      name="amountAdded"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Lượng thực tế</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="Nhập lượng thực tế"
                              {...field}
                              value={field.value === null ? '' : field.value}
                              onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : null)}
                            />
                          </FormControl>
                          <FormDescription className="text-xs">
                            Lượng thực tế cho vào của thành phần này
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={ingredientForm.control}
                      name="amountUnit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Đơn vị</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value || "mg"}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Chọn đơn vị" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="mg">mg</SelectItem>
                              <SelectItem value="g">g</SelectItem>
                              <SelectItem value="ml">ml</SelectItem>
                              <SelectItem value="µg">µg</SelectItem>
                              <SelectItem value="%">%</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={ingredientForm.control}
                    name="originCountry"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Xuất xứ</FormLabel>
                        <FormControl>
                          <Input placeholder="Nhập nước xuất xứ" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}
              
              {ingredientForm.watch('type') === 'excipient' && (
                <FormField
                  control={ingredientForm.control}
                  name="function"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Chức năng</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value || ""}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn chức năng" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="API">Hoạt chất (API)</SelectItem>
                          <SelectItem value="Diluent">Chất độn (Diluent)</SelectItem>
                          <SelectItem value="Disintegrant">Chất phân rã (Disintegrant)</SelectItem>
                          <SelectItem value="Binder">Chất kết dính (Binder)</SelectItem>
                          <SelectItem value="Lubricant">Chất bôi trơn (Lubricant)</SelectItem>
                          <SelectItem value="Film former">Chất tạo màng (Film former)</SelectItem>
                          <SelectItem value="Plasticizer">Chất dẻo hóa (Plasticizer)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </form>
            <DialogFooter className="mt-6 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowIngredientForm(false)}
              >
                Hủy
              </Button>
              <Button 
                type="button"
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => {
                  console.log("Ingredient button clicked directly");
                  
                  // Get form values manually
                  const formData = ingredientForm.getValues();
                  console.log("Ingredient form data:", formData);
                  
                  // Validate form manually
                  const hasErrors = Object.keys(ingredientForm.formState.errors).length > 0;
                  if (hasErrors) {
                    console.error("Ingredient form has validation errors:", ingredientForm.formState.errors);
                    toast({
                      title: "Lỗi nhập liệu",
                      description: "Vui lòng kiểm tra lại các trường thông tin bắt buộc.",
                      variant: "destructive",
                    });
                    return;
                  }
                  
                  // Submit directly
                  onSubmitIngredient(formData);
                }}
              >
                {currentIngredient ? "Cập nhật" : "Thêm"}
              </Button>
            </DialogFooter>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog 
        open={showDeleteDialog} 
        onOpenChange={(open) => {
          if (!open) {
            // Reset state when dialog closes
            setDeleteReason("");
          }
          setShowDeleteDialog(open);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2" />
              Xác nhận xóa công thức
            </DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa công thức <span className="font-semibold">{selectedFormulation?.code}</span> không?
              Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <Label htmlFor="deleteReason" className="block mb-2">
              Lý do xóa <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="deleteReason"
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              className="w-full"
              placeholder="Nhập lý do xóa công thức này (bắt buộc)"
            />
            <p className="text-sm text-gray-500 mt-2">
              Thông tin này sẽ được lưu vào nhật ký kiểm toán của hệ thống.
            </p>
          </div>
          
          <DialogFooter className="flex space-x-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
            >
              Hủy
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!deleteReason.trim()) {
                  toast({
                    title: "Lỗi",
                    description: "Vui lòng nhập lý do xóa công thức",
                    variant: "destructive",
                  });
                  return;
                }
                
                if (selectedFormulation) {
                  deleteFormulationMutation.mutate({ 
                    id: selectedFormulation.id,
                    auditReason: deleteReason 
                  });
                }
              }}
              disabled={deleteFormulationMutation.isPending}
            >
              {deleteFormulationMutation.isPending ? (
                <>
                  <span className="mr-2">Đang xử lý...</span>
                </>
              ) : (
                'Xác nhận xóa'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </MainLayout>
  );
};

export default FormulationManagementPage;