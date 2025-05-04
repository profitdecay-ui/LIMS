import React, { useState, useEffect } from 'react';
import { useLocation, useRoute } from 'wouter';
import { Helmet } from 'react-helmet';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, Controller } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { MainLayout } from '@/components/layout';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { CalendarIcon, ArrowLeft, Save, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Editor } from '@tinymce/tinymce-react';

// Interface cho Product
interface Product {
  id: number;
  code: string;
  name: string;
  description: string;
}

// Interface cho Formulation
interface Formulation {
  id: number;
  code: string;
  description: string;
  status: string;
}

// Interface cho Standard
interface Standard {
  id: number;
  code: string;
  name: string;
  version: string;
  productId: number;
  formulationId?: number;
  effectiveDate?: string;
  expiryDate?: string;
  description?: string;
  details?: string;
  requirements?: string;
  status: string;
  createdBy: number;
  createdAt: string;
  approvedBy?: number;
  approvedAt?: string;
}

// Form validation schema
const standardFormSchema = z.object({
  code: z.string().min(2, { message: "Mã tiêu chuẩn phải có ít nhất 2 ký tự" }),
  name: z.string().min(3, { message: "Tên tiêu chuẩn phải có ít nhất 3 ký tự" }),
  version: z.string().min(1, { message: "Phiên bản không được để trống" }),
  productId: z.number().min(1, { message: "Sản phẩm không được để trống" }),
  formulationId: z.number().optional(),
  effectiveDate: z.date().optional(),
  expiryDate: z.date().optional(),
  description: z.string().optional(),
  details: z.string().optional(),
  requirements: z.string().optional(),
  status: z.string().min(1, { message: "Trạng thái không được để trống" }),
});

export function StandardsTinyMceEditor() {
  const [location, setLocation] = useLocation();
  // Sử dụng query parameter thay vì route params
  const searchParams = new URLSearchParams(window.location.search);
  const standardId = searchParams.get('id') ? parseInt(searchParams.get('id')!) : undefined;
  const isEditMode = Boolean(standardId);
  
  const { toast } = useToast();
  
  // Form
  const form = useForm<z.infer<typeof standardFormSchema>>({
    resolver: zodResolver(standardFormSchema),
    defaultValues: {
      code: '',
      name: '',
      version: '1.0',
      productId: 0,
      status: 'draft',
      description: '',
      details: '',
      requirements: '',
    },
  });

  // Fetch products for dropdown
  const { data: products } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await fetch('/api/products');
      if (!response.ok) throw new Error('Failed to fetch products');
      return response.json();
    },
  });

  // Fetch formulations based on selected product
  const selectedProductId = form.watch('productId');
  const { data: formulations, refetch: refetchFormulations } = useQuery<Formulation[]>({
    queryKey: ['formulations', selectedProductId],
    queryFn: async () => {
      if (!selectedProductId) return [];
      const response = await fetch(`/api/products/${selectedProductId}/formulations`);
      if (!response.ok) throw new Error('Failed to fetch formulations');
      return response.json();
    },
    enabled: !!selectedProductId,
  });

  // Fetch standard if in edit mode
  const { data: standardData, isLoading: isLoadingStandard } = useQuery<Standard>({
    queryKey: ['standard', standardId],
    queryFn: async () => {
      if (!standardId) throw new Error('No standard ID provided');
      const response = await fetch(`/api/standards/${standardId}`);
      if (!response.ok) throw new Error('Failed to fetch standard');
      return response.json();
    },
    enabled: !!standardId,
  });

  // Update form values when standard data is loaded in edit mode
  useEffect(() => {
    if (standardData && isEditMode) {
      // Format dates for the form
      const formattedData = {
        ...standardData,
        effectiveDate: standardData.effectiveDate ? new Date(standardData.effectiveDate) : undefined,
        expiryDate: standardData.expiryDate ? new Date(standardData.expiryDate) : undefined,
      };
      
      // Reset form with standard data
      form.reset(formattedData);
      
      // Trigger formulations fetch if product ID is set
      if (standardData.productId) {
        refetchFormulations();
      }
    }
  }, [standardData, form, isEditMode, refetchFormulations]);

  // Format dates for display and form inputs
  const formatDateForInput = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  // Handle form submission
  const onSubmit = async (values: z.infer<typeof standardFormSchema>) => {
    try {
      // Prepare data for API
      const standardData = {
        ...values,
        effectiveDate: values.effectiveDate ? formatDateForInput(values.effectiveDate) : undefined,
        expiryDate: values.expiryDate ? formatDateForInput(values.expiryDate) : undefined,
      };
      
      let response;
      
      if (isEditMode && standardId) {
        // Update existing standard
        response = await fetch(`/api/standards/${standardId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(standardData),
        });
      } else {
        // Create new standard
        response = await fetch('/api/standards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(standardData),
        });
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Có lỗi xảy ra');
      }

      const result = await response.json();
      
      toast({
        title: isEditMode ? 'Cập nhật thành công' : 'Tạo mới thành công',
        description: `Tiêu chuẩn ${result.code || 'mới'} đã được ${isEditMode ? 'cập nhật' : 'tạo'}.`,
      });
      
      // Redirect to standards list
      setLocation('/standards');
    } catch (error) {
      console.error('Error submitting standard:', error);
      toast({
        title: 'Lỗi',
        description: error instanceof Error ? error.message : 'Không thể lưu tiêu chuẩn',
        variant: 'destructive',
      });
    }
  };

  return (
    <MainLayout>
      <Helmet>
        <title>{isEditMode ? 'Chỉnh Sửa Tiêu Chuẩn (Nâng Cao)' : 'Tạo Tiêu Chuẩn Mới (Nâng Cao)'} | Phương Pháp Thử</title>
      </Helmet>

      <div className="container mx-auto py-6">
        <div className="flex items-center mb-6">
          <Button
            variant="outline"
            size="sm"
            className="mr-4"
            onClick={() => setLocation('/standards')}
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> Quay Lại
          </Button>
          <h1 className="text-2xl font-bold">
            {isEditMode ? 'Chỉnh Sửa Tiêu Chuẩn (Trình Soạn Thảo Nâng Cao)' : 'Tạo Tiêu Chuẩn Mới (Trình Soạn Thảo Nâng Cao)'}
          </h1>
        </div>

        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle>{isEditMode ? 'Chỉnh Sửa Tiêu Chuẩn' : 'Tạo Tiêu Chuẩn Mới'}</CardTitle>
            <CardDescription>
              Nhập thông tin tiêu chuẩn phương pháp thử (Trình soạn thảo nâng cao giống Word)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Mã Tiêu Chuẩn</FormLabel>
                        <FormControl>
                          <Input placeholder="Nhập mã tiêu chuẩn" {...field} />
                        </FormControl>
                        <FormDescription>
                          Mã tiêu chuẩn phải là duy nhất
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="version"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phiên Bản</FormLabel>
                        <FormControl>
                          <Input placeholder="1.0" {...field} />
                        </FormControl>
                        <FormDescription>
                          Phiên bản của tiêu chuẩn
                        </FormDescription>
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
                      <FormLabel>Tên Tiêu Chuẩn</FormLabel>
                      <FormControl>
                        <Input placeholder="Nhập tên tiêu chuẩn" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="productId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sản Phẩm</FormLabel>
                        <Select
                          value={field.value ? field.value.toString() : ''}
                          onValueChange={(value) => {
                            field.onChange(parseInt(value));
                            // Reset formulation when product changes
                            form.setValue('formulationId', undefined);
                          }}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Chọn sản phẩm" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {products?.map((product) => (
                              <SelectItem key={product.id} value={product.id.toString()}>
                                {product.name} ({product.code})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="formulationId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Công Thức</FormLabel>
                        <Select
                          value={field.value ? field.value.toString() : ''}
                          onValueChange={(value) => field.onChange(parseInt(value))}
                          disabled={!formulations?.length}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={
                                formulations?.length 
                                  ? "Chọn công thức" 
                                  : "Chọn sản phẩm trước"
                              } />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {formulations?.map((formulation) => (
                              <SelectItem key={formulation.id} value={formulation.id.toString()}>
                                {formulation.code || `Công thức ${formulation.id}`}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          Công thức sản xuất liên quan đến tiêu chuẩn
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="effectiveDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Ngày Hiệu Lực</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value ? (
                                  formatDateForInput(field.value)
                                ) : (
                                  <span>Chọn ngày</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormDescription>
                          Ngày tiêu chuẩn bắt đầu có hiệu lực
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="expiryDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Ngày Hết Hạn</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value ? (
                                  formatDateForInput(field.value)
                                ) : (
                                  <span>Chọn ngày</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormDescription>
                          Ngày tiêu chuẩn hết hiệu lực
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Trạng Thái</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn trạng thái" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="draft">Nháp</SelectItem>
                          <SelectItem value="review">Đang Xem Xét</SelectItem>
                          <SelectItem value="active">Hoạt Động</SelectItem>
                          <SelectItem value="obsolete">Lỗi Thời</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mô Tả</FormLabel>
                      <FormControl>
                        <Controller
                          name="description"
                          control={form.control}
                          render={({ field }) => (
                            <Editor
                              value={field.value || ''}
                              onEditorChange={(content) => {
                                field.onChange(content);
                              }}
                              init={{
                                height: 300,
                                menubar: true,
                                plugins: [
                                  'advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'preview',
                                  'anchor', 'searchreplace', 'visualblocks', 'code', 'fullscreen',
                                  'insertdatetime', 'media', 'table', 'code', 'help', 'wordcount',
                                  'emoticons', 'codesample', 'paste'
                                ],
                                toolbar: 'undo redo | blocks | ' +
                                  'bold italic forecolor | alignleft aligncenter ' +
                                  'alignright alignjustify | bullist numlist outdent indent | ' +
                                  'removeformat | table image media | emoticons charmap | help',
                                content_style: 'body { font-family:Helvetica,Arial,sans-serif; font-size:14px }',
                                branding: false,
                                paste_data_images: true,
                                paste_retain_style_properties: 'all',
                                paste_word_valid_elements: '*[*]',
                                paste_webkit_styles: 'all',
                                paste_merge_formats: true,
                              }}
                            />
                          )}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="requirements"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Yêu Cầu</FormLabel>
                      <FormControl>
                        <Controller
                          name="requirements"
                          control={form.control}
                          render={({ field }) => (
                            <Editor
                              value={field.value || ''}
                              onEditorChange={(content) => {
                                field.onChange(content);
                              }}
                              init={{
                                height: 400,
                                menubar: true,
                                plugins: [
                                  'advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'preview',
                                  'anchor', 'searchreplace', 'visualblocks', 'code', 'fullscreen',
                                  'insertdatetime', 'media', 'table', 'code', 'help', 'wordcount',
                                  'emoticons', 'codesample', 'paste', 'pagebreak', 'nonbreaking'
                                ],
                                toolbar: 'undo redo | blocks | ' +
                                  'bold italic forecolor | alignleft aligncenter ' +
                                  'alignright alignjustify | bullist numlist outdent indent | ' +
                                  'removeformat | table image media | formula | charmap nonbreaking | help',
                                content_style: 'body { font-family:Helvetica,Arial,sans-serif; font-size:14px }',
                                branding: false,
                                paste_data_images: true,
                                paste_as_text: false,
                                paste_enable_default_filters: true,
                                paste_word_valid_elements: '*[*]',
                                paste_retain_style_properties: 'all',
                                paste_webkit_styles: 'all',
                                paste_merge_formats: true,
                                extended_valid_elements: 'math[*],mrow[*],mi[*],mo[*],msup[*],msub[*],msqrt[*],mfrac[*],mtable[*],mtr[*],mtd[*]',
                                table_default_styles: {
                                  width: '100%',
                                  borderCollapse: 'collapse'
                                },
                                table_responsive_width: true,
                              }}
                            />
                          )}
                        />
                      </FormControl>
                      <FormDescription>
                        Các yêu cầu quan trọng và thông số kỹ thuật của tiêu chuẩn
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setLocation('/standards')}
                  >
                    Hủy
                  </Button>
                  <Button type="submit">
                    <Save className="mr-2 h-4 w-4" />
                    {isEditMode ? 'Cập Nhật' : 'Tạo Mới'}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}

export default StandardsTinyMceEditor;