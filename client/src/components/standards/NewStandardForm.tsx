import React, { useState, useCallback, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { nanoid } from 'nanoid';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import CustomRichEditor from '@/components/ui/custom-rich-editor';

// Define the types
type ProductResponse = {
  id: number;
  name: string;
  code: string;
};

type FormulationResponse = {
  id: number;
  name: string;
  version: string;
};

type TestMethod = {
  id: string;
  name: string;
  requirement: string;
  details: string;
};

// Create the form validation schema
const standardSchema = z.object({
  code: z.string().min(1, 'Mã tiêu chuẩn là bắt buộc'),
  name: z.string().min(1, 'Tên tiêu chuẩn là bắt buộc'),
  version: z.string().min(1, 'Phiên bản là bắt buộc'),
  productId: z.number().optional(),
  formulationId: z.number().optional(),
  status: z.string().min(1, 'Trạng thái là bắt buộc'),
  description: z.string().optional(),
  requirements: z.string().optional(),
  details: z.string().optional(),
  effectiveDate: z.string().nullable().optional(),
  expiryDate: z.string().nullable().optional(),
});

type StandardFormValues = z.infer<typeof standardSchema>;

interface StandardEditProps {
  standardId?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'review', label: 'Under Review' },
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
  { value: 'expired', label: 'Expired' },
];

const NewStandardForm: React.FC<StandardEditProps> = ({
  standardId,
  open,
  onOpenChange,
  onSuccess,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const isCreating = !standardId;
  
  // State for dropdown menus
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [showFormulationDropdown, setShowFormulationDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  
  // State for rich editor content
  const [requirementsContent, setRequirementsContent] = useState<string>('');
  const [editorContent, setEditorContent] = useState<string>('');
  
  // State for test methods
  const [testMethods, setTestMethods] = useState<TestMethod[]>([
    {id: nanoid(), name: 'Định lượng', requirement: '90.0% - 110.0%', details: ''},
    {id: nanoid(), name: 'Độ hòa tan', requirement: 'Không dưới 75.0%', details: ''},
    {id: nanoid(), name: 'Độ đồng đều khối lượng', requirement: 'Khối lượng trung bình viên ± 10.0%', details: ''},
  ]);
  
  // State for active test method being edited
  const [activeTestMethodId, setActiveTestMethodId] = useState<string | null>(null);
  
  // State for selected formulations
  const [selectedFormulations, setSelectedFormulations] = useState<number[]>([]);
  
  // Initialize the form
  const form = useForm<StandardFormValues>({
    resolver: zodResolver(standardSchema),
    defaultValues: {
      code: '',
      name: '',
      version: '1.0',
      productId: undefined,
      formulationId: undefined,
      status: 'draft',
      description: '',
      details: '',
      requirements: '',
      effectiveDate: null,
      expiryDate: null,
    },
  });

  // Query for products
  const { data: products = [] } = useQuery<ProductResponse[]>({
    queryKey: ['/api/products'],
    queryFn: async () => {
      const response = await apiRequest('/api/products', { method: 'GET' });
      return response;
    },
  });

  // Query for formulations (only when a product is selected)
  const selectedProductId = form.getValues('productId');
  
  const { data: formulations = [], isLoading: isFormulationsLoading } = useQuery<FormulationResponse[]>({
    queryKey: ['/api/products', selectedProductId, 'formulations'],
    queryFn: async () => {
      if (!selectedProductId) return [];
      const response = await apiRequest(`/api/products/${selectedProductId}/formulations`, { method: 'GET' });
      return response;
    },
    enabled: !!selectedProductId,
  });

  // Query for standard data when editing
  const { data: standard, isLoading: isStandardLoading } = useQuery({
    queryKey: ['/api/standards', standardId],
    queryFn: async () => {
      if (!standardId) return null;
      const response = await apiRequest(`/api/standards/${standardId}`, { method: 'GET' });
      return response;
    },
    enabled: !!standardId && open,
  });

  // Initialize form with standard data when editing
  useEffect(() => {
    if (open && standard && !isStandardLoading) {
      // Set form values from standard
      form.reset({
        code: standard.code || '',
        name: standard.name || '',
        version: standard.version || '1.0',
        productId: standard.productId,
        formulationId: standard.formulationId,
        status: standard.status || 'draft',
        description: standard.description || '',
        details: standard.details || '',
        requirements: standard.requirements || '',
        effectiveDate: standard.effectiveDate || null,
        expiryDate: standard.expiryDate || null,
      });
      
      // Set rich editor content
      setEditorContent(standard.details || '');
      setRequirementsContent(standard.requirements || '');
      
      // Set test methods if available
      if (standard.testMethodsData) {
        try {
          const parsedMethods = JSON.parse(standard.testMethodsData);
          if (Array.isArray(parsedMethods) && parsedMethods.length > 0) {
            setTestMethods(parsedMethods);
          }
        } catch (error) {
          console.error('Error parsing test methods:', error);
        }
      }
      
      // Set selected formulations if available
      if (standard.formulationIds && Array.isArray(standard.formulationIds)) {
        setSelectedFormulations(standard.formulationIds);
      } else if (standard.formulationId) {
        // Backwards compatibility: if we have a single formulationId
        setSelectedFormulations(standard.formulationId ? [standard.formulationId] : []);
      }
    } else if (!standardId) {
      // Reset form for new standard
      form.reset({
        code: '',
        name: '',
        version: '1.0',
        productId: undefined,
        formulationId: undefined,
        status: 'draft',
        description: '',
        details: '',
        requirements: '',
        effectiveDate: null,
        expiryDate: null,
      });
      setEditorContent('');
      setRequirementsContent('');
      setTestMethods([
        {id: nanoid(), name: 'Định lượng', requirement: '90.0% - 110.0%', details: ''},
        {id: nanoid(), name: 'Độ hòa tan', requirement: 'Không dưới 75.0%', details: ''},
        {id: nanoid(), name: 'Độ đồng đều khối lượng', requirement: 'Khối lượng trung bình viên ± 10.0%', details: ''},
      ]);
      setSelectedFormulations([]);
    }
  }, [open, standard, standardId, form, isStandardLoading]);

  // Create or update standard mutation
  const createOrUpdateStandard = useMutation({
    mutationFn: async (formData: any) => {
      setLoading(true);
      try {
        if (standardId) {
          return await apiRequest(`/api/standards/${standardId}`, {
            method: 'PUT',
            data: formData,
          });
        } else {
          return await apiRequest('/api/standards', {
            method: 'POST',
            data: formData,
          });
        }
      } finally {
        setLoading(false);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/standards'] });
      if (standardId) {
        queryClient.invalidateQueries({ queryKey: ['/api/standards', standardId] });
      }
      onOpenChange(false);
      if (onSuccess) {
        onSuccess();
      }
    },
    onError: (error) => {
      console.error('Error saving standard:', error);
      toast({
        title: 'Error',
        description: 'Failed to save standard. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Function to add a new test method
  const addTestMethod = useCallback(() => {
    const newId = nanoid();
    setTestMethods(prevMethods => [...prevMethods, {id: newId, name: '', requirement: '', details: ''}]);
  }, []);
  
  // Function to remove a test method
  const removeTestMethod = useCallback((id: string) => {
    setTestMethods(prevMethods => prevMethods.filter(method => method.id !== id));
  }, []);
  
  // Function to update test method field
  const updateTestMethod = useCallback((id: string, field: 'name' | 'requirement' | 'details', value: string) => {
    setTestMethods(prevMethods => 
      prevMethods.map(method => 
        method.id === id ? {...method, [field]: value} : method
      )
    );
  }, []);
  
  // Function to toggle a formulation selection
  const toggleFormulation = useCallback((formulationId: number) => {
    setSelectedFormulations(prev => {
      if (prev.includes(formulationId)) {
        return prev.filter(id => id !== formulationId);
      } else {
        return [...prev, formulationId];
      }
    });
  }, []);
  
  // Function to remove a formulation
  const removeFormulation = useCallback((formulationId: number) => {
    setSelectedFormulations(prev => prev.filter(id => id !== formulationId));
  }, []);

  // Handle form submission
  const onSubmit = useCallback((values: StandardFormValues) => {
    // Format test methods as HTML table for the requirements section
    const testMethodsTable = `
      <table style="width:100%; border-collapse: collapse; margin-bottom: 20px;">
        <thead>
          <tr style="background-color: #f2f2f2;">
            <th style="border: 1px solid #ddd; padding: 8px; text-align: left;">Chỉ tiêu</th>
            <th style="border: 1px solid #ddd; padding: 8px; text-align: left;">Yêu cầu</th>
          </tr>
        </thead>
        <tbody>
          ${testMethods.map(method => `
            <tr>
              <td style="border: 1px solid #ddd; padding: 8px;">${method.name || ''}</td>
              <td style="border: 1px solid #ddd; padding: 8px;">${method.requirement || ''}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    
    // Combine the test methods table with other requirements content
    const combinedRequirements = testMethodsTable + requirementsContent;
    
    // Include all content in form data
    const formData = {
      ...values,
      details: editorContent,
      requirements: combinedRequirements,
      // Store the raw test methods in a JSON field for future editing
      testMethodsData: JSON.stringify(testMethods),
      // Include the array of selected formulation IDs
      formulationIds: selectedFormulations
    };

    createOrUpdateStandard.mutate(formData);
  }, [createOrUpdateStandard, requirementsContent, editorContent, testMethods, selectedFormulations]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isCreating ? 'Tạo tiêu chuẩn mới' : 'Chỉnh sửa tiêu chuẩn'}</DialogTitle>
          <DialogDescription>
            {isCreating 
              ? 'Tạo mới một tiêu chuẩn sản phẩm hoặc phương pháp thử' 
              : 'Cập nhật thông tin tiêu chuẩn'}
          </DialogDescription>
        </DialogHeader>

        {isStandardLoading ? (
          <div className="flex justify-center items-center p-6">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Basic Info Section */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mã tiêu chuẩn *</FormLabel>
                      <FormControl>
                        <Input placeholder="Ví dụ: TCCS-001" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="version"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phiên bản *</FormLabel>
                      <FormControl>
                        <Input placeholder="Ví dụ: 1.0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tên tiêu chuẩn *</FormLabel>
                    <FormControl>
                      <Input placeholder="Tên tiêu chuẩn" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Products and Formulations */}
              <div className="grid grid-cols-2 gap-4">
                {/* Product Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sản phẩm liên quan</label>
                  <div className="border rounded shadow-sm bg-white">
                    <div className="relative">
                      <button 
                        type="button" 
                        aria-label="Chọn sản phẩm"
                        title="Chọn sản phẩm"
                        className="w-full flex items-center justify-between px-4 py-2 text-left text-sm"
                        onClick={() => setShowProductDropdown(!showProductDropdown)}>
                        {form.getValues('productId') ? 
                          products?.find(p => p.id === form.getValues('productId'))?.name + 
                          ` (${products?.find(p => p.id === form.getValues('productId'))?.code})` : 
                          'Không có'}
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      {showProductDropdown && (
                        <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg">
                          <div className="py-1">
                            <button
                              type="button"
                              className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                              onClick={() => {
                                form.setValue('productId', undefined);
                                form.setValue('formulationId', undefined);
                                setSelectedFormulations([]);
                                setShowProductDropdown(false);
                              }}
                            >
                              Không có
                            </button>
                            {products?.map((product) => (
                              <button
                                key={product.id}
                                type="button"
                                className={`block w-full text-left px-4 py-2 text-sm ${
                                  form.getValues('productId') === product.id ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100'
                                }`}
                                onClick={() => {
                                  const currentProductId = form.getValues('productId');
                                  // Nếu chọn một sản phẩm khác, xóa danh sách công thức đã chọn
                                  if (currentProductId !== product.id) {
                                    setSelectedFormulations([]);
                                  }
                                  form.setValue('productId', product.id);
                                  form.setValue('formulationId', undefined);
                                  setShowProductDropdown(false);
                                  // Fetch formulations for this product
                                  queryClient.invalidateQueries({ 
                                    queryKey: ['/api/products', product.id, 'formulations'] 
                                  });
                                }}
                              >
                                {product.name} ({product.code})
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Formulation Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Các công thức liên quan</label>
                  {/* Danh sách công thức đã chọn */}
                  <div className="mb-2">
                    {selectedFormulations.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {selectedFormulations.map((formulationId) => {
                          const formulation = formulations.find(f => f.id === formulationId);
                          return (
                            <div 
                              key={formulationId} 
                              className="flex items-center bg-blue-50 text-blue-700 rounded px-2 py-1"
                            >
                              <span className="text-sm">{formulation?.name} ({formulation?.version})</span>
                              <button 
                                type="button"
                                className="ml-1 text-blue-500 hover:text-blue-700"
                                onClick={() => removeFormulation(formulationId)}
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-sm text-gray-500 italic">Chưa chọn công thức nào</div>
                    )}
                  </div>
                  
                  {/* Dropdown để chọn công thức */}
                  <div className="border rounded shadow-sm bg-white">
                    <div className="relative">
                      <button
                        type="button" 
                        aria-label="Chọn công thức"
                        title="Chọn công thức"
                        className={`w-full flex items-center justify-between px-4 py-2 text-left text-sm ${
                          !form.getValues('productId') ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                        onClick={() => form.getValues('productId') && setShowFormulationDropdown(!showFormulationDropdown)}
                        disabled={!form.getValues('productId')}
                      >
                        <span>Chọn công thức</span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      {showFormulationDropdown && form.getValues('productId') && (
                        <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg max-h-60 overflow-y-auto">
                          <div className="py-1">
                            {isFormulationsLoading ? (
                              <div className="px-4 py-2 text-sm text-gray-500">Đang tải...</div>
                            ) : formulations.length === 0 ? (
                              <div className="px-4 py-2 text-sm text-gray-500">Không có công thức nào</div>
                            ) : (
                              formulations.map((formulation) => (
                                <button
                                  key={formulation.id}
                                  type="button"
                                  className={`block w-full text-left px-4 py-2 text-sm ${
                                    selectedFormulations.includes(formulation.id) ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100'
                                  }`}
                                  onClick={() => {
                                    toggleFormulation(formulation.id);
                                  }}
                                >
                                  {formulation.name} ({formulation.version})
                                  {selectedFormulations.includes(formulation.id) && (
                                    <span className="ml-2 text-blue-500">✓</span>
                                  )}
                                </button>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Status selection */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái *</label>
                  <div className="border rounded shadow-sm bg-white">
                    <div className="relative">
                      <button
                        type="button" 
                        aria-label="Chọn trạng thái"
                        title="Chọn trạng thái"
                        className="w-full flex items-center justify-between px-4 py-2 text-left text-sm"
                        onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                      >
                        {form.getValues('status') === 'draft' && 'Bản nháp'}
                        {form.getValues('status') === 'review' && 'Đang xem xét'}
                        {form.getValues('status') === 'active' && 'Đang áp dụng'}
                        {form.getValues('status') === 'archived' && 'Đã lưu trữ'}
                        {form.getValues('status') === 'expired' && 'Hết hạn'}
                        {!form.getValues('status') && 'Chọn trạng thái'}
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      {showStatusDropdown && (
                        <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg">
                          <div className="py-1">
                            {STATUS_OPTIONS.map((status) => (
                              <button
                                key={status.value}
                                type="button"
                                className={`block w-full text-left px-4 py-2 text-sm ${
                                  form.getValues('status') === status.value ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100'
                                }`}
                                onClick={() => {
                                  form.setValue('status', status.value);
                                  setShowStatusDropdown(false);
                                }}
                              >
                                {status.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  {form.formState.errors.status && (
                    <p className="text-sm text-red-500 mt-1">{form.formState.errors.status.message}</p>
                  )}
                </div>
              </div>

              {/* Dates section */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="effectiveDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ngày hiệu lực</FormLabel>
                      <FormControl>
                        <input
                          type="date"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                          value={field.value || ''}
                          onChange={(e) => field.onChange(e.target.value || null)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="expiryDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ngày hết hạn</FormLabel>
                      <FormControl>
                        <input
                          type="date"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                          value={field.value || ''}
                          onChange={(e) => field.onChange(e.target.value || null)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Description field */}
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mô tả ngắn</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Mô tả ngắn về tiêu chuẩn này"
                        {...field}
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Test methods and standards details */}
              <div className="space-y-4">
                <div className="border-t pt-4 mt-4">
                  <FormLabel className="text-lg font-semibold">Thông tin tiêu chuẩn</FormLabel>
                  <div className="text-sm text-muted-foreground mb-4">
                    Tiêu chuẩn đánh giá chất lượng sản phẩm bao gồm các chỉ tiêu chất lượng, phương pháp thử, và tiêu chuẩn chấp nhận.
                  </div>

                  <div className="mb-6">
                    <label className="block text-base font-medium mb-4">Chỉ tiêu chính</label>
                    <div className="overflow-hidden border rounded-md">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Chỉ tiêu
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Yêu cầu
                            </th>
                            <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Thao tác
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {testMethods && testMethods.length > 0 ? testMethods.map((method) => (
                            <tr key={method.id}>
                              <td className="px-6 py-4 text-sm font-medium text-gray-900">
                                <input 
                                  type="text" 
                                  className="border rounded px-2 py-1 w-full" 
                                  value={method.name || ''} 
                                  placeholder="Nhập tên chỉ tiêu"
                                  onChange={(e) => updateTestMethod(method.id, 'name', e.target.value)}
                                />
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-500">
                                <div className="flex flex-col space-y-2">
                                  <div className="flex space-x-2">
                                    <div className="flex-1">
                                      <div className="border rounded-md min-h-[50px] bg-white">
                                        <CustomRichEditor
                                          value={method.requirement || ''}
                                          onChange={(content) => updateTestMethod(method.id, 'requirement', content)}
                                          placeholder="Nhập yêu cầu..."
                                          height="50px"
                                        />
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      className="px-2 py-1 text-xs bg-blue-50 border border-blue-200 text-blue-600 rounded hover:bg-blue-100"
                                      onClick={() => setActiveTestMethodId(method.id)}
                                      aria-label={`Xem chi tiết phương pháp ${method.name}`}
                                      title={`Xem chi tiết phương pháp ${method.name}`}
                                    >
                                      Chi tiết
                                    </button>
                                  </div>
                                  
                                  {activeTestMethodId === method.id && (
                                    <div className="border rounded-md p-2 bg-gray-50">
                                      <div className="text-xs font-medium mb-1">Chi tiết phương pháp "{method.name}":</div>
                                      <div className="border rounded-md min-h-[150px] bg-white">
                                        <CustomRichEditor
                                          value={method.details || ''}
                                          onChange={(content) => updateTestMethod(method.id, 'details', content)}
                                          placeholder="Nhập chi tiết phương pháp thử..."
                                          height="150px"
                                        />
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                <div className="flex flex-col space-y-2">
                                  <button 
                                    type="button" 
                                    className="text-red-600 hover:text-red-900"
                                    onClick={() => removeTestMethod(method.id)}
                                    aria-label={`Xóa chỉ tiêu ${method.name}`}
                                    title={`Xóa chỉ tiêu ${method.name}`}
                                  >
                                    Xóa
                                  </button>
                                  {activeTestMethodId === method.id && (
                                    <button 
                                      type="button" 
                                      className="text-gray-600 hover:text-gray-900"
                                      onClick={() => setActiveTestMethodId(null)}
                                      aria-label="Đóng chi tiết"
                                      title="Đóng chi tiết"
                                    >
                                      Đóng
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )) : (
                            <tr>
                              <td colSpan={3} className="px-6 py-4 text-center text-sm text-gray-500">
                                Chưa có chỉ tiêu nào. Nhấn "Thêm chỉ tiêu mới" để bắt đầu.
                              </td>
                            </tr>
                          )}
                          <tr>
                            <td colSpan={3} className="px-6 py-4">
                              <button
                                type="button"
                                className="flex items-center text-sm text-blue-600 hover:text-blue-900"
                                onClick={addTestMethod}
                                aria-label="Thêm chỉ tiêu mới"
                                title="Thêm chỉ tiêu mới"
                              >
                                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                                Thêm chỉ tiêu mới
                              </button>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                  
                  <Tabs defaultValue="part1" className="w-full mb-6">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="part1">Phần 1: Yêu cầu</TabsTrigger>
                      <TabsTrigger value="part2">Phần 2: Phương pháp thử</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="part1" className="border rounded-md p-4 mt-2">
                      <h3 className="text-sm font-medium mb-2">Phần 1: Chỉ tiêu chất lượng và yêu cầu</h3>
                      <p className="text-xs text-muted-foreground mb-4">
                        Phần này bao gồm các chỉ tiêu chất lượng và giới hạn chấp nhận như: định tính, hàm lượng, 
                        độ hòa tan, độ đồng đều, tạp chất liên quan, v.v. Định dạng theo mẫu TCCS.
                      </p>
                      
                      <div className="mb-4">
                        <FormField
                          control={form.control}
                          name="requirements"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Các yêu cầu tiêu chuẩn</FormLabel>
                              <div className="mt-2 border rounded-md min-h-[250px]">
                                <CustomRichEditor
                                  value={requirementsContent}
                                  onChange={(content) => {
                                    setRequirementsContent(content);
                                    field.onChange(content);
                                  }}
                                  placeholder="Nhập các yêu cầu tiêu chuẩn tại đây..."
                                  height="250px"
                                />
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="part2" className="border rounded-md p-4 mt-2">
                      <h3 className="text-sm font-medium mb-2">Phần 2: Mô tả chi tiết các phương pháp thử</h3>
                      <p className="text-xs text-muted-foreground mb-4">
                        Phần này mô tả chi tiết cách thực hiện các test method như: định lượng, tạp chất liên quan, 
                        độ hòa tan, v.v. Bao gồm điều kiện phân tích, dung môi, cách pha mẫu và chuẩn, công thức tính, v.v.
                      </p>
                      
                      <FormField
                        control={form.control}
                        name="details"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Chi tiết phương pháp</FormLabel>
                            <div className="mt-2 border rounded-md min-h-[300px]" id="editor-container">
                              <CustomRichEditor
                                value={editorContent}
                                onChange={(content) => {
                                  setEditorContent(content);
                                  field.onChange(content);
                                }}
                                placeholder="Nhập chi tiết quy trình phương pháp thử tại đây..."
                                height="400px"
                              />
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </TabsContent>
                  </Tabs>
                  
                  <div className="flex items-center mt-4 p-2 bg-blue-50 border border-blue-200 rounded-md">
                    <svg className="w-5 h-5 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-xs text-blue-700">
                      Sử dụng các công cụ định dạng ở thanh công cụ để tạo ra tài liệu tiêu chuẩn có cấu trúc rõ ràng.
                    </p>
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => onOpenChange(false)}
                  disabled={loading}
                >
                  Hủy
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <>
                      <div className="animate-spin mr-2 h-4 w-4 border-b-2 rounded-full border-white"></div>
                      {isCreating ? 'Đang tạo...' : 'Đang lưu...'}
                    </>
                  ) : (
                    <>{isCreating ? 'Tạo tiêu chuẩn' : 'Lưu thay đổi'}</>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default NewStandardForm;