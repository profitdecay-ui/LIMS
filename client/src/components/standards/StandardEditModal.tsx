import React, { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import CustomRichEditor from '@/components/ui/custom-rich-editor';

interface StandardEditModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  standardId?: number;
  onSuccess?: () => void;
}

const standardSchema = z.object({
  code: z.string().min(2, 'Code must be at least 2 characters'),
  name: z.string().min(3, 'Name must be at least 3 characters'),
  version: z.string().min(1, 'Version is required'),
  productId: z.number().optional(),
  formulationId: z.number().optional(),
  status: z.string().min(1, 'Status is required'),
  description: z.string().optional().nullable(),
  details: z.string().optional().nullable(),
  requirements: z.string().optional().nullable(),
  effectiveDate: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable(),
});

type StandardFormValues = z.infer<typeof standardSchema>;

const StandardEditModal: React.FC<StandardEditModalProps> = ({
  open,
  onOpenChange,
  standardId,
  onSuccess,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState<boolean>(false);
  const isCreating = !standardId;

  // Define types for the API responses
  interface StandardResponse {
    id: number;
    code: string;
    name: string;
    version: string;
    productId?: number;
    formulationId?: number;
    status: string;
    description?: string;
    details?: string;
    requirements?: string;
    testMethodsData?: string;
    effectiveDate?: string | null;
    expiryDate?: string | null;
    createdBy: number;
    createdAt: string;
    approvedBy?: number;
    approvedAt?: string;
  }

  interface ProductResponse {
    id: number;
    code: string;
    name: string;
  }
  
  interface FormulationResponse {
    id: number;
    code: string;
    name: string;
    productId: number;
    version: string;
  }

  // Fetch standard data for editing
  const { data: standard = {} as StandardResponse, isLoading: isStandardLoading } = useQuery<StandardResponse>({
    queryKey: ['/api/standards', standardId],
    enabled: !!standardId && open,
  });

  // Fetch products list
  const { data: products = [], isLoading: isProductsLoading } = useQuery<ProductResponse[]>({
    queryKey: ['/api/products'],
    enabled: open,
  });
  
  // Log product data khi cần debug và tránh rerender vô hạn
  // useEffect(() => {
  //   console.log("Products loaded:", products);
  // }, [products]);
  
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
      effectiveDate: null,
      expiryDate: null,
    },
  });

  // Fetch formulations list for selected product
  const productId = form.watch('productId');
  const { data: formulations = [] as FormulationResponse[], isLoading: isFormulationsLoading } = useQuery<FormulationResponse[]>({
    queryKey: ['/api/products', productId, 'formulations'],
    enabled: !!productId && open,
  });

  // Initialize form when editing or reset when creating
  useEffect(() => {
    if (open) {
      if (standardId && standard.id) {
        const formValues = {
          code: standard.code || '',
          name: standard.name || '',
          version: standard.version || '',
          productId: standard.productId || undefined,
          formulationId: standard.formulationId || undefined,
          status: standard.status || 'draft',
          description: standard.description || '',
          details: standard.details || '',
          requirements: standard.requirements || '',
          effectiveDate: standard.effectiveDate || null,
          expiryDate: standard.expiryDate || null,
          createdBy: standard.createdBy
        };

        // Handle editor content separately
        if (standard.details) {
          setEditorContent(standard.details);
        } else {
          setEditorContent('');
        }
        
        if (standard.requirements) {
          setRequirementsContent(standard.requirements);
        } else {
          setRequirementsContent('');
        }
        
        // Try to parse test methods from the testMethodsData field if it exists
        if (standard.testMethodsData) {
          try {
            const parsedMethods = JSON.parse(standard.testMethodsData);
            if (Array.isArray(parsedMethods)) {
              setTestMethods(parsedMethods);
            }
          } catch (e) {
            console.error('Error parsing test methods data:', e);
            // If we can't parse the JSON, we'll just use the default test methods
          }
        }

        form.reset(formValues);
        
        // Add a timeout to ensure DOM elements are loaded before manipulating selects
        setTimeout(() => {
          if (standard.productId) {
            // Bỏ console.log để tránh rerender không cần thiết
            // Force update the product select to show the selected value
            try {
              const productSelects = document.querySelectorAll('select[name="product-select"]');
              if (productSelects && productSelects.length > 0) {
                Array.from(productSelects).forEach(select => {
                  (select as HTMLSelectElement).value = standard.productId?.toString() || 'none';
                });
              }
            } catch (e) {
              console.error('Error setting product select value:', e);
            }
          }
          
          if (standard.formulationId) {
            // Bỏ console.log để tránh rerender không cần thiết
            // Force update the formulation select to show the selected value
            try {
              const formulationSelects = document.querySelectorAll('select[name="formulation-select"]');
              if (formulationSelects && formulationSelects.length > 0) {
                Array.from(formulationSelects).forEach(select => {
                  (select as HTMLSelectElement).value = standard.formulationId?.toString() || 'none';
                });
              }
            } catch (e) {
              console.error('Error setting formulation select value:', e);
            }
          }
        }, 300);
      } else {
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
      }
    }
  }, [open, standard, standardId, form]);

  // Create or update standard mutation
  const createOrUpdateStandard = useMutation({
    mutationFn: async (formData: StandardFormValues) => {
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

  // Handle CKEditor content
  const [editorContent, setEditorContent] = useState<string>('');

  // Handle requirements content
  const [requirementsContent, setRequirementsContent] = useState<string>('');
  
  // Handle test methods array
  const [testMethods, setTestMethods] = useState<{id: string, name: string, requirement: string, details: string}[]>([
    {id: '1', name: 'Định lượng', requirement: '90.0% - 110.0%', details: ''},
    {id: '2', name: 'Độ hòa tan', requirement: 'Không dưới 75.0%', details: ''},
    {id: '3', name: 'Độ đồng đều khối lượng', requirement: 'Khối lượng trung bình viên ± 10.0%', details: ''}
  ]);
  
  // Function to add a new test method
  const addTestMethod = useCallback(() => {
    const newId = `tm-${Date.now()}`;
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
  
  // Active test method for editing details
  const [activeTestMethodId, setActiveTestMethodId] = useState<string | null>(null);
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [showFormulationDropdown, setShowFormulationDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);

  const onSubmit = (values: StandardFormValues) => {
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
      testMethodsData: JSON.stringify(testMethods)
    };

    createOrUpdateStandard.mutate(formData);
  };

  // We're now using the FormField component to handle these changes directly
  
  // This initialization is no longer needed with the new approach

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isCreating ? 'Create New Standard' : 'Edit Standard'}</DialogTitle>
          <DialogDescription>
            {isCreating 
              ? 'Create a new standard document or testing method' 
              : 'Update the standard information'}
          </DialogDescription>
        </DialogHeader>

        {isStandardLoading ? (
          <div className="flex justify-center items-center p-6">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Standard Code *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. STD-001" {...field} />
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
                      <FormLabel>Version *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. 1.0" {...field} />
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
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Standard name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Products and Formulations */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Related Product</label>
                  <div className="border rounded shadow-sm bg-white">
                    <div className="dropdown relative">
                      <button 
                        type="button" 
                        aria-label="Select a product"
                        title="Select a product"
                        className="w-full flex items-center justify-between px-4 py-2 text-left text-sm"
                        onClick={() => setShowProductDropdown(!showProductDropdown)}>
                        {form.watch('productId') ? 
                          products?.find(p => p.id === form.watch('productId'))?.name + 
                          ` (${products?.find(p => p.id === form.watch('productId'))?.code})` : 
                          'None'}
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
                                setShowProductDropdown(false);
                              }}
                            >
                              None
                            </button>
                            {products?.map((product: any) => (
                              <button
                                key={product.id}
                                type="button"
                                className={`block w-full text-left px-4 py-2 text-sm ${
                                  form.watch('productId') === product.id ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100'
                                }`}
                                onClick={() => {
                                  form.setValue('productId', product.id);
                                  form.setValue('formulationId', undefined);
                                  setShowProductDropdown(false);
                                  // Fetch formulations for this product
                                  queryClient.invalidateQueries({ 
                                    queryKey: ['/api/products', product.id, 'formulations'] 
                                  });
                                  // Bỏ console.log để tránh rerender không cần thiết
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

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Related Formulation</label>
                  <div className="border rounded shadow-sm bg-white">
                    <div className="dropdown relative">
                      <button
                        type="button" 
                        aria-label="Select a formulation"
                        title="Select a formulation"
                        className={`w-full flex items-center justify-between px-4 py-2 text-left text-sm ${
                          !form.watch('productId') ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                        onClick={() => form.watch('productId') && setShowFormulationDropdown(!showFormulationDropdown)}
                        disabled={!form.watch('productId')}
                      >
                        {form.watch('formulationId') ? 
                          formulations?.find(f => f.id === form.watch('formulationId'))?.name + 
                          ` (${formulations?.find(f => f.id === form.watch('formulationId'))?.version})` : 
                          'None'}
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      {showFormulationDropdown && form.watch('productId') && (
                        <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg">
                          <div className="py-1">
                            <button
                              type="button"
                              className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                              onClick={() => {
                                form.setValue('formulationId', undefined);
                                setShowFormulationDropdown(false);
                              }}
                            >
                              None
                            </button>
                            {!isFormulationsLoading && formulations.map((formulation: FormulationResponse) => (
                              <button
                                key={formulation.id}
                                type="button"
                                className={`block w-full text-left px-4 py-2 text-sm ${
                                  form.watch('formulationId') === formulation.id ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100'
                                }`}
                                onClick={() => {
                                  form.setValue('formulationId', formulation.id);
                                  setShowFormulationDropdown(false);
                                  // Bỏ console.log để tránh rerender không cần thiết
                                }}
                              >
                                {formulation.name} ({formulation.version})
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status *</label>
                  <div className="border rounded shadow-sm bg-white">
                    <div className="dropdown relative">
                      <button
                        type="button" 
                        aria-label="Select status"
                        title="Select status"
                        className="w-full flex items-center justify-between px-4 py-2 text-left text-sm"
                        onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                      >
                        {form.watch('status') === 'draft' && 'Draft'}
                        {form.watch('status') === 'review' && 'Under Review'}
                        {form.watch('status') === 'active' && 'Active'}
                        {form.watch('status') === 'archived' && 'Archived'}
                        {form.watch('status') === 'expired' && 'Expired'}
                        {!form.watch('status') && 'Select status'}
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      {showStatusDropdown && (
                        <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg">
                          <div className="py-1">
                            {[
                              { value: 'draft', label: 'Draft' },
                              { value: 'review', label: 'Under Review' },
                              { value: 'active', label: 'Active' },
                              { value: 'archived', label: 'Archived' },
                              { value: 'expired', label: 'Expired' }
                            ].map((status) => (
                              <button
                                key={status.value}
                                type="button"
                                className={`block w-full text-left px-4 py-2 text-sm ${
                                  form.watch('status') === status.value ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100'
                                }`}
                                onClick={() => {
                                  form.setValue('status', status.value);
                                  setShowStatusDropdown(false);
                                  // Bỏ console.log để tránh rerender không cần thiết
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
                
                <div className="h-10"></div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Effective Date</label>
                  <input
                    type="date"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    value={form.watch('effectiveDate') || ''}
                    onChange={(e) => {
                      form.setValue('effectiveDate', e.target.value || null);
                      // Bỏ console.log để tránh rerender không cần thiết
                    }}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    value={form.watch('expiryDate') || ''}
                    onChange={(e) => {
                      form.setValue('expiryDate', e.target.value || null);
                      // Bỏ console.log để tránh rerender không cần thiết
                    }}
                  />
                </div>
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Short Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Brief description of this standard"
                        {...field}
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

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
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <>
                      <div className="animate-spin mr-2 h-4 w-4 border-b-2 rounded-full border-white"></div>
                      {isCreating ? 'Creating...' : 'Saving...'}
                    </>
                  ) : (
                    <>{isCreating ? 'Create Standard' : 'Save Changes'}</>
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

export default StandardEditModal;