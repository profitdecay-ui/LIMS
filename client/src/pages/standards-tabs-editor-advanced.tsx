import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useRoute } from 'wouter';
import { Helmet } from 'react-helmet';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from '@/lib/utils';
import { CalendarIcon, ArrowLeft, Plus, X, PlusCircle, Save } from 'lucide-react';
import { MainLayout } from '@/components/layout';
import { useToast } from '@/hooks/use-toast';

// Quill Editor
import QuillEditor from '@/components/QuillEditor'; 
import 'katex/dist/katex.min.css';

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

// Interface cho Test Method
interface TestMethod {
  id: string; // Unique ID (có thể là chuỗi tạm thời khi người dùng tạo mới)
  name: string; // Tên phương pháp thử
  requirements: string; // Yêu cầu tiêu chuẩn
  details: string; // Chi tiết thực hiện
}

export function StandardsTabsEditorAdvanced() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  // Editor refs no longer needed with Quill as we use state directly
  
  // Trích xuất ID từ URL nếu đang ở chế độ chỉnh sửa
  const searchParams = new URLSearchParams(window.location.search);
  const standardId = searchParams.get('id') ? parseInt(searchParams.get('id')!) : undefined;
  const isEditMode = Boolean(standardId);
  
  // State cơ bản
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedFormulations, setSelectedFormulations] = useState<number[]>([]);
  const [testMethods, setTestMethods] = useState<TestMethod[]>([
    { id: 'default', name: 'Phương pháp thử 1', requirements: '', details: '' }
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('default');
  const [standardVersion, setStandardVersion] = useState('1.0');
  const [standardStatus, setStandardStatus] = useState('draft');
  const [effectiveDate, setEffectiveDate] = useState<Date | undefined>(undefined);
  const [expiryDate, setExpiryDate] = useState<Date | undefined>(undefined);
  const [documentCode, setDocumentCode] = useState('');
  const [standardName, setStandardName] = useState('');
  
  // Tạo mã tài liệu tự động dựa trên sản phẩm được chọn
  useEffect(() => {
    if (selectedProduct) {
      setDocumentCode(`TCHU-${selectedProduct.code}-${standardVersion}`);
      setStandardName(`Tiêu chuẩn cho ${selectedProduct.name}`);
    }
  }, [selectedProduct, standardVersion]);
  
  // Fetch sản phẩm 
  const { data: products, isLoading: isLoadingProducts } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await fetch('/api/products');
      if (!response.ok) throw new Error('Failed to fetch products');
      return response.json();
    },
  });
  
  // Fetch công thức dựa trên sản phẩm đã chọn
  const { data: formulations, isLoading: isLoadingFormulations } = useQuery<Formulation[]>({
    queryKey: ['formulations', selectedProduct?.id],
    queryFn: async () => {
      if (!selectedProduct) return [];
      const response = await fetch(`/api/products/${selectedProduct.id}/formulations`);
      if (!response.ok) throw new Error('Failed to fetch formulations');
      return response.json();
    },
    enabled: !!selectedProduct?.id,
  });
  
  // Fetch standard if in edit mode
  const { data: standardData, isLoading: isLoadingStandard } = useQuery<any>({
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
      // Cập nhật dữ liệu cơ bản
      setDocumentCode(standardData.code || '');
      setStandardName(standardData.name || '');
      setStandardVersion(standardData.version || '1.0');
      setStandardStatus(standardData.status || 'draft');
      
      // Cập nhật ngày
      if (standardData.effectiveDate) {
        setEffectiveDate(new Date(standardData.effectiveDate));
      }
      if (standardData.expiryDate) {
        setExpiryDate(new Date(standardData.expiryDate));
      }
      
      // Cập nhật sản phẩm và công thức
      if (standardData.productId) {
        // Giả định rằng thông tin sản phẩm đã được bao gồm trong API response
        if (standardData.product) {
          setSelectedProduct(standardData.product);
        } else if (products) {
          const productData = products.find(p => p.id === standardData.productId);
          if (productData) setSelectedProduct(productData);
        }
      }
      
      // Giả sử rằng API trả về test methods
      if (standardData.testMethods && Array.isArray(standardData.testMethods)) {
        setTestMethods(standardData.testMethods);
        if (standardData.testMethods.length > 0) {
          setActiveTabId(standardData.testMethods[0].id);
        }
      } else {
        // Phân tích từ dữ liệu hiện có nếu không có test methods riêng biệt
        const defaultMethod: TestMethod = {
          id: 'default',
          name: 'Phương pháp thử',
          requirements: standardData.requirements || '',
          details: standardData.details || ''
        };
        setTestMethods([defaultMethod]);
      }
    }
  }, [standardData, isEditMode, products]);
  
  // Format ngày
  const formatDate = (date: Date) => {
    return date.toISOString().split('T')[0];
  };
  
  // Xử lý chọn sản phẩm
  const handleProductSelect = (productId: string) => {
    const productData = products?.find(p => p.id === parseInt(productId));
    if (productData) {
      setSelectedProduct(productData);
      setSelectedFormulations([]); // Reset danh sách công thức đã chọn
    }
  };
  
  // Xử lý chọn công thức
  const handleFormulationSelect = (formulationId: number, checked: boolean) => {
    if (checked) {
      setSelectedFormulations(prev => [...prev, formulationId]);
    } else {
      setSelectedFormulations(prev => prev.filter(id => id !== formulationId));
    }
  };
  
  // Thêm phương pháp thử mới
  const addNewTestMethod = () => {
    const newId = `method-${Date.now()}`;
    const newMethod: TestMethod = {
      id: newId,
      name: `Phương pháp thử mới ${testMethods.length + 1}`,
      requirements: '',
      details: ''
    };
    setTestMethods([...testMethods, newMethod]);
    setActiveTabId(newId);
  };
  
  // Xóa phương pháp thử
  const removeTestMethod = (id: string) => {
    if (testMethods.length <= 1) {
      toast({
        title: 'Không thể xóa',
        description: 'Phải có ít nhất một phương pháp thử.',
        variant: 'destructive',
      });
      return;
    }
    
    const updatedMethods = testMethods.filter(method => method.id !== id);
    setTestMethods(updatedMethods);
    
    // Nếu đang xóa tab đang active, chuyển sang tab đầu tiên
    if (activeTabId === id) {
      setActiveTabId(updatedMethods[0].id);
    }
  };
  
  // Cập nhật tên phương pháp thử
  const updateTestMethodName = (id: string, name: string) => {
    setTestMethods(methods => 
      methods.map(method => 
        method.id === id ? { ...method, name } : method
      )
    );
  };
  
  // Cập nhật nội dung yêu cầu của phương pháp thử từ Quill Editor
  const handleEditorChangeRequirements = (id: string, content: string) => {
    setTestMethods(methods => 
      methods.map(method => 
        method.id === id ? { ...method, requirements: content } : method
      )
    );
  };
  
  // Cập nhật chi tiết của phương pháp thử từ Quill Editor
  const handleEditorChangeDetails = (id: string, content: string) => {
    setTestMethods(methods => 
      methods.map(method => 
        method.id === id ? { ...method, details: content } : method
      )
    );
  };
  
  // Lưu nội dung từ editor vào state trước khi submit
  const saveEditorsContent = () => {
    // With Quill editor, the content is already saved in the state 
    // through the onChange handlers, so we just return the current state
    return testMethods;
  };
  
  // Xử lý khi submit form
  const handleSubmit = async () => {
    try {
      if (!selectedProduct) {
        toast({
          title: 'Lỗi',
          description: 'Vui lòng chọn sản phẩm để tiếp tục',
          variant: 'destructive',
        });
        return;
      }
      
      // Lưu nội dung từ tất cả các editor
      const updatedMethods = saveEditorsContent();
      
      // Chuẩn bị dữ liệu
      const standardData = {
        code: documentCode,
        name: standardName,
        version: standardVersion,
        productId: selectedProduct.id,
        formulationIds: selectedFormulations,
        effectiveDate: effectiveDate ? formatDate(effectiveDate) : undefined,
        expiryDate: expiryDate ? formatDate(expiryDate) : undefined,
        status: standardStatus,
        // Gửi dữ liệu phương pháp thử
        testMethods: updatedMethods,
        // Cho tương thích ngược, gửi thông tin chi tiết của phương pháp thử đầu tiên
        description: updatedMethods[0]?.details || '',
        requirements: updatedMethods[0]?.requirements || '',
      };
      
      let response;
      
      if (isEditMode && standardId) {
        // Cập nhật tiêu chuẩn hiện có
        response = await fetch(`/api/standards/${standardId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(standardData),
        });
      } else {
        // Tạo tiêu chuẩn mới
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
      
      // Chuyển hướng về trang danh sách tiêu chuẩn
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
  
  // Quill Editor configuration is now handled by the QuillEditor component
  
  // Hiển thị Component
  return (
    <MainLayout>
      <Helmet>
        <title>{isEditMode ? 'Chỉnh Sửa Tiêu Chuẩn' : 'Tạo Tiêu Chuẩn Mới'} | Phương Pháp Thử Nâng Cao</title>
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
            {isEditMode ? 'Chỉnh Sửa Tiêu Chuẩn' : 'Tạo Tiêu Chuẩn Mới'} (Phiên Bản Nâng Cao)
          </h1>
        </div>
        
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Thông Tin Cơ Bản</CardTitle>
            <CardDescription>
              Nhập thông tin chung về tiêu chuẩn
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block font-medium mb-2">Sản Phẩm:</label>
                <Select 
                  value={selectedProduct?.id?.toString() || ''} 
                  onValueChange={handleProductSelect}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn sản phẩm" />
                  </SelectTrigger>
                  <SelectContent>
                    {products?.map((product) => (
                      <SelectItem key={product.id} value={product.id.toString()}>
                        {product.name} ({product.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="block font-medium mb-2">Mã Tiêu Chuẩn:</label>
                <Input 
                  placeholder="Mã tiêu chuẩn"
                  value={documentCode}
                  onChange={(e) => setDocumentCode(e.target.value)}
                />
              </div>
              
              <div>
                <label className="block font-medium mb-2">Tên Tiêu Chuẩn:</label>
                <Input 
                  placeholder="Tên tiêu chuẩn"
                  value={standardName}
                  onChange={(e) => setStandardName(e.target.value)}
                />
              </div>
              
              <div>
                <label className="block font-medium mb-2">Phiên Bản:</label>
                <Input 
                  placeholder="Phiên bản"
                  value={standardVersion}
                  onChange={(e) => setStandardVersion(e.target.value)}
                />
              </div>
              
              <div>
                <label className="block font-medium mb-2">Trạng Thái:</label>
                <Select value={standardStatus} onValueChange={setStandardStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Nháp</SelectItem>
                    <SelectItem value="review">Đang Xem Xét</SelectItem>
                    <SelectItem value="active">Hoạt Động</SelectItem>
                    <SelectItem value="obsolete">Lỗi Thời</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="block font-medium mb-2">Ngày Hiệu Lực:</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !effectiveDate && "text-muted-foreground"
                      )}
                    >
                      {effectiveDate ? (
                        formatDate(effectiveDate)
                      ) : (
                        <span>Chọn ngày</span>
                      )}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={effectiveDate}
                      onSelect={setEffectiveDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              
              <div>
                <label className="block font-medium mb-2">Ngày Hết Hạn:</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !expiryDate && "text-muted-foreground"
                      )}
                    >
                      {expiryDate ? (
                        formatDate(expiryDate)
                      ) : (
                        <span>Chọn ngày</span>
                      )}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={expiryDate}
                      onSelect={setExpiryDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            
            {/* Chọn công thức */}
            {selectedProduct && formulations && formulations.length > 0 && (
              <div className="mt-4">
                <label className="block font-medium mb-2">Chọn Công Thức Áp Dụng:</label>
                <div className="border rounded-md p-4 mb-6 grid grid-cols-1 md:grid-cols-2 gap-2">
                  {formulations.map((formulation) => (
                    <div key={formulation.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`formula-${formulation.id}`}
                        checked={selectedFormulations.includes(formulation.id)}
                        onCheckedChange={(checked) => 
                          handleFormulationSelect(formulation.id, checked as boolean)
                        }
                      />
                      <label
                        htmlFor={`formula-${formulation.id}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        {formulation.code} - {formulation.description}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Phương pháp thử - Phiên bản nâng cao */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Phương Pháp Thử</CardTitle>
                <CardDescription>
                  Thêm và quản lý các phương pháp thử cho tiêu chuẩn này
                </CardDescription>
              </div>
              <Button onClick={addNewTestMethod} variant="outline" size="sm">
                <PlusCircle className="mr-2 h-4 w-4" /> Thêm Phương Pháp Thử
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTabId} onValueChange={setActiveTabId} className="w-full">
              <TabsList className="flex w-full overflow-x-auto rounded-none border-b bg-transparent p-0">
                {testMethods.map((method) => (
                  <div key={method.id} className="relative">
                    <TabsTrigger
                      value={method.id}
                      className="rounded-none border-b-2 border-b-transparent px-4 py-3 data-[state=active]:border-b-primary data-[state=active]:bg-muted/50"
                    >
                      {method.name}
                    </TabsTrigger>
                    {testMethods.length > 1 && (
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          removeTestMethod(method.id);
                        }}
                        className="absolute -right-1 -top-1 rounded-full bg-destructive text-destructive-foreground h-4 w-4 flex items-center justify-center text-xs"
                        aria-label="Xóa phương pháp thử"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))}
              </TabsList>
              
              {testMethods.map((method) => (
                <TabsContent key={method.id} value={method.id} className="pt-4">
                  <div className="space-y-4">
                    <div>
                      <label className="block font-medium mb-2">Tên Phương Pháp Thử:</label>
                      <Input
                        placeholder="Tên phương pháp thử"
                        value={method.name}
                        onChange={(e) => updateTestMethodName(method.id, e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <label className="block font-medium mb-2">Yêu Cầu Tiêu Chuẩn:</label>
                      <div className="mb-4">
                        <QuillEditor
                          value={method.requirements}
                          onChange={(content) => handleEditorChangeRequirements(method.id, content)}
                          height={500}
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className="block font-medium mb-2">Chi Tiết Quy Trình:</label>
                      <div className="mb-4">
                        <QuillEditor
                          value={method.details}
                          onChange={(content) => handleEditorChangeDetails(method.id, content)}
                          height={500}
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
          <CardFooter>
            <div className="flex justify-end gap-2 w-full">
              <Button
                variant="outline"
                onClick={() => setLocation('/standards')}
              >
                Hủy
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  saveEditorsContent();
                  toast({
                    title: 'Đã lưu nháp',
                    description: 'Tiêu chuẩn đã được lưu dưới dạng nháp',
                  });
                }}
              >
                <Save className="mr-2 h-4 w-4" /> Lưu Nháp
              </Button>
              <Button onClick={handleSubmit}>
                {isEditMode ? 'Cập Nhật' : 'Tạo Tiêu Chuẩn'}
              </Button>
            </div>
          </CardFooter>
        </Card>
      </div>
    </MainLayout>
  );
}

export default StandardsTabsEditorAdvanced;