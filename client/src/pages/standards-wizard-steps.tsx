import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { CalendarIcon, ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { MainLayout } from '@/components/layout';
import EnhancedQuillEditor from '@/components/EnhancedQuillEditor';
import { useToast } from '@/hooks/use-toast';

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

// Component chính
export function StandardsWizardSteps() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  
  // State cho các bước trong wizard
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedFormulations, setSelectedFormulations] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [testMethodType, setTestMethodType] = useState('dissolution');
  const [documentCode, setDocumentCode] = useState('');
  const [standardVersion, setStandardVersion] = useState('1.0');
  const [standardStatus, setStandardStatus] = useState('draft');
  const [effectiveDate, setEffectiveDate] = useState<Date | undefined>(undefined);
  const [expiryDate, setExpiryDate] = useState<Date | undefined>(undefined);
  const [standardName, setStandardName] = useState('');
  const [requirements, setRequirements] = useState('');
  const [details, setDetails] = useState('');
  
  // Tạo mã tài liệu tự động dựa trên sản phẩm được chọn
  useEffect(() => {
    if (selectedProduct) {
      // Format: ĐS-{product_code}-{test_method_type}-v{version}
      const methodCode = testMethodType.substring(0, 3).toUpperCase();
      setDocumentCode(`ĐS-${selectedProduct.code}-${methodCode}-v${standardVersion}`);
      setStandardName(`${testMethodType} Standard for ${selectedProduct.name}`);
    }
  }, [selectedProduct, testMethodType, standardVersion]);
  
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
  
  // Lọc sản phẩm theo từ khóa tìm kiếm
  const filteredProducts = products?.filter(product => 
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    product.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.description.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  // Format ngày
  const formatDate = (date: Date) => {
    return date.toISOString().split('T')[0];
  };
  
  // Xử lý chọn sản phẩm
  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product);
    setSelectedFormulations([]); // Reset danh sách công thức đã chọn
  };
  
  // Xử lý chọn công thức
  const handleFormulationSelect = (formulationId: number, checked: boolean) => {
    if (checked) {
      setSelectedFormulations(prev => [...prev, formulationId]);
    } else {
      setSelectedFormulations(prev => prev.filter(id => id !== formulationId));
    }
  };
  
  // Tiến sang bước tiếp theo
  const goToNextStep = () => {
    // Validate trước khi đi tới bước tiếp theo
    if (currentStep === 1 && !selectedProduct) {
      toast({
        title: 'Lỗi',
        description: 'Vui lòng chọn một sản phẩm để tiếp tục',
        variant: 'destructive',
      });
      return;
    }
    
    if (currentStep === 2 && selectedFormulations.length === 0) {
      toast({
        title: 'Lỗi',
        description: 'Vui lòng chọn ít nhất một công thức để tiếp tục',
        variant: 'destructive',
      });
      return;
    }
    
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };
  
  // Quay lại bước trước
  const goToPreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  // Xử lý khi submit form
  const handleSubmit = async () => {
    try {
      // Chuẩn bị dữ liệu
      const standardData = {
        code: documentCode,
        name: standardName,
        version: standardVersion,
        product_id: selectedProduct?.id,
        formulation_id: selectedFormulations.length > 0 ? selectedFormulations[0] : null,
        effective_date: effectiveDate ? formatDate(effectiveDate) : undefined,
        expiry_date: expiryDate ? formatDate(expiryDate) : undefined,
        status: standardStatus,
        description: details, 
        requirements: requirements,
      };
      
      // Gửi dữ liệu đến API
      const response = await fetch('/api/standards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(standardData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Có lỗi xảy ra');
      }
      
      const result = await response.json();
      
      toast({
        title: 'Tạo tiêu chuẩn thành công',
        description: `Tiêu chuẩn ${result.code} đã được tạo.`,
      });
      
      // Chuyển hướng về trang danh sách tiêu chuẩn
      setLocation('/standards');
    } catch (error) {
      console.error('Error submitting standard:', error);
      toast({
        title: 'Lỗi',
        description: error instanceof Error ? error.message : 'Không thể tạo tiêu chuẩn',
        variant: 'destructive',
      });
    }
  };
  
  return (
    <MainLayout>
      <Helmet>
        <title>Tạo Tiêu Chuẩn Mới (Theo Bước) | Phương Pháp Thử</title>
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
          <h1 className="text-2xl font-bold">Tạo Tiêu Chuẩn Mới (Wizard)</h1>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Khởi Tạo Tiêu Chuẩn Phương Pháp Thử</CardTitle>
            <CardDescription>Thực hiện các bước để tạo tiêu chuẩn mới</CardDescription>
          </CardHeader>
          
          <CardContent>
            {/* Thanh tiến trình của các bước */}
            <div className="grid grid-cols-4 gap-2 mb-6">
              <div 
                className={`p-3 text-center rounded-l-md relative ${
                  currentStep === 1 ? 'bg-primary text-white' : 'bg-muted'
                }`}
              >
                <div className="font-medium">1. Chọn Sản Phẩm</div>
                {currentStep === 1 && <div className="absolute bottom-0 left-0 right-0 h-1 bg-white"></div>}
              </div>
              <div 
                className={`p-3 text-center relative ${
                  currentStep === 2 ? 'bg-primary text-white' : 'bg-muted'
                }`}
              >
                <div className="font-medium">2. Chọn Công Thức</div>
                {currentStep === 2 && <div className="absolute bottom-0 left-0 right-0 h-1 bg-white"></div>}
              </div>
              <div 
                className={`p-3 text-center relative ${
                  currentStep === 3 ? 'bg-primary text-white' : 'bg-muted'
                }`}
              >
                <div className="font-medium">3. Thiết Lập Tiêu Chuẩn</div>
                {currentStep === 3 && <div className="absolute bottom-0 left-0 right-0 h-1 bg-white"></div>}
              </div>
              <div 
                className={`p-3 text-center rounded-r-md relative ${
                  currentStep === 4 ? 'bg-primary text-white' : 'bg-muted'
                }`}
              >
                <div className="font-medium">4. Xem Lại & Lưu</div>
                {currentStep === 4 && <div className="absolute bottom-0 left-0 right-0 h-1 bg-white"></div>}
              </div>
            </div>
            
            {/* Bước 1: Chọn Sản Phẩm */}
            {currentStep === 1 && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Chọn Sản Phẩm</h3>
                
                <div className="mb-4">
                  <div className="relative w-full">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                    <Input
                      placeholder="Tìm kiếm sản phẩm theo tên, mã..."
                      className="pl-10"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
                
                <div className="border rounded-md overflow-hidden mb-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[60px]"></TableHead>
                        <TableHead className="w-[120px]">Mã Sản Phẩm</TableHead>
                        <TableHead>Tên Sản Phẩm</TableHead>
                        <TableHead>Mô Tả</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoadingProducts ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4">Đang tải dữ liệu...</TableCell>
                        </TableRow>
                      ) : filteredProducts && filteredProducts.length > 0 ? (
                        filteredProducts.map((product) => (
                          <TableRow 
                            key={product.id}
                            className={selectedProduct?.id === product.id ? 'bg-muted' : ''}
                            onClick={() => handleProductSelect(product)}
                          >
                            <TableCell>
                              <input 
                                type="radio" 
                                name="product" 
                                checked={selectedProduct?.id === product.id}
                                onChange={() => handleProductSelect(product)}
                                className="h-4 w-4"
                              />
                            </TableCell>
                            <TableCell className="font-medium">{product.code}</TableCell>
                            <TableCell>{product.name}</TableCell>
                            <TableCell>{product.description}</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4">
                            {searchTerm ? 'Không tìm thấy sản phẩm phù hợp' : 'Không có sản phẩm nào'}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                
                <div className="grid grid-cols-2 gap-6 mb-4">
                  <div>
                    <label className="block font-medium mb-2">Loại Phương Pháp Thử:</label>
                    <Select value={testMethodType} onValueChange={setTestMethodType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn loại phương pháp thử" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="dissolution">Dissolution Test</SelectItem>
                        <SelectItem value="assay">Assay</SelectItem>
                        <SelectItem value="identification">Identification</SelectItem>
                        <SelectItem value="uniformity">Uniformity of Dosage Units</SelectItem>
                        <SelectItem value="microbial">Microbial Limits</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <label className="block font-medium mb-2">Mã Tiêu Chuẩn:</label>
                    <Input 
                      placeholder="Mã tài liệu sẽ được tạo tự động"
                      value={documentCode}
                      onChange={(e) => setDocumentCode(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}
            
            {/* Bước 2: Chọn Công Thức */}
            {currentStep === 2 && (
              <div>
                <h3 className="text-lg font-semibold mb-4">
                  Chọn Công Thức Áp Dụng cho {selectedProduct?.name}
                </h3>
                <p className="mb-4">Chọn các công thức mà tiêu chuẩn này sẽ áp dụng:</p>
                
                <div className="border rounded-md overflow-hidden mb-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[60px]"></TableHead>
                        <TableHead className="w-[120px]">Mã Công Thức</TableHead>
                        <TableHead>Mô Tả</TableHead>
                        <TableHead className="w-[100px]">Trạng Thái</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoadingFormulations ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4">Đang tải dữ liệu...</TableCell>
                        </TableRow>
                      ) : formulations && formulations.length > 0 ? (
                        formulations.map((formulation) => (
                          <TableRow key={formulation.id}>
                            <TableCell>
                              <Checkbox
                                checked={selectedFormulations.includes(formulation.id)}
                                onCheckedChange={(checked) => 
                                  handleFormulationSelect(formulation.id, checked as boolean)
                                }
                              />
                            </TableCell>
                            <TableCell className="font-medium">{formulation.code}</TableCell>
                            <TableCell>{formulation.description}</TableCell>
                            <TableCell>
                              <Badge 
                                variant={formulation.status === 'active' ? 'default' : 'secondary'}
                              >
                                {formulation.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4">
                            Không có công thức nào cho sản phẩm này
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
            
            {/* Bước 3: Thiết Lập Tiêu Chuẩn */}
            {currentStep === 3 && (
              <div>
                <h3 className="text-lg font-semibold mb-4">
                  Thiết Lập Tiêu Chuẩn {testMethodType} cho {selectedProduct?.name}
                </h3>
                
                <div className="grid grid-cols-3 gap-6 mb-6">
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
                </div>
                
                <div className="grid grid-cols-2 gap-6 mb-6">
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
                
                <div className="mb-6">
                  <label className="block font-medium mb-2">Yêu Cầu Tiêu Chuẩn:</label>
                  <div className="border rounded-md overflow-hidden">
                    <EnhancedQuillEditor
                      value={requirements}
                      onChange={setRequirements}
                      placeholder="Nhập yêu cầu tiêu chuẩn ở đây..."
                      height={350}
                    />
                  </div>
                  <div className="mt-2 text-xs text-gray-500">
                    * Sử dụng công cụ định dạng trên thanh công cụ để định dạng nội dung
                    * Sử dụng table icon để tạo bảng
                  </div>
                </div>
                
                <div className="mb-6">
                  <label className="block font-medium mb-2">Chi Tiết Quy Trình:</label>
                  <div className="border rounded-md overflow-hidden">
                    <EnhancedQuillEditor
                      value={details}
                      onChange={setDetails}
                      placeholder="Nhập chi tiết quy trình ở đây..."
                      height={350}
                    />
                  </div>
                  <div className="mt-2 text-xs text-gray-500">
                    * Sử dụng công cụ định dạng trên thanh công cụ để định dạng nội dung
                  </div>
                </div>
              </div>
            )}
            
            {/* Bước 4: Xem Lại Và Lưu */}
            {currentStep === 4 && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Xem Lại Và Lưu</h3>
                
                <div className="bg-muted p-6 rounded-md mb-6">
                  <h4 className="text-md font-semibold mb-3">Thông Tin Cơ Bản</h4>
                  <div className="grid grid-cols-2 gap-6 mb-6">
                    <div>
                      <div className="font-medium">Mã Tiêu Chuẩn:</div>
                      <div>{documentCode}</div>
                    </div>
                    <div>
                      <div className="font-medium">Tên Tiêu Chuẩn:</div>
                      <div>{standardName}</div>
                    </div>
                    <div>
                      <div className="font-medium">Sản Phẩm:</div>
                      <div>{selectedProduct?.name} ({selectedProduct?.code})</div>
                    </div>
                    <div>
                      <div className="font-medium">Phiên Bản:</div>
                      <div>{standardVersion}</div>
                    </div>
                    <div>
                      <div className="font-medium">Trạng Thái:</div>
                      <div>{standardStatus}</div>
                    </div>
                    <div>
                      <div className="font-medium">Loại Phương Pháp Thử:</div>
                      <div>{testMethodType}</div>
                    </div>
                    <div>
                      <div className="font-medium">Ngày Hiệu Lực:</div>
                      <div>{effectiveDate ? formatDate(effectiveDate) : 'Chưa thiết lập'}</div>
                    </div>
                    <div>
                      <div className="font-medium">Ngày Hết Hạn:</div>
                      <div>{expiryDate ? formatDate(expiryDate) : 'Chưa thiết lập'}</div>
                    </div>
                  </div>
                  
                  <h4 className="text-md font-semibold mb-3">Áp Dụng Cho Các Công Thức</h4>
                  <div className="mb-6">
                    {formulations?.filter(f => selectedFormulations.includes(f.id)).map(f => (
                      <Badge key={f.id} className="mr-2 mb-2">{f.code || `Công thức ${f.id}`}</Badge>
                    ))}
                    {selectedFormulations.length === 0 && <div>Chưa chọn công thức nào</div>}
                  </div>
                  
                  <h4 className="text-md font-semibold mb-3">Yêu Cầu Tiêu Chuẩn</h4>
                  <div 
                    className="border p-4 rounded-md mb-6 bg-white"
                    dangerouslySetInnerHTML={{ __html: requirements || 'Chưa có nội dung' }}
                  ></div>
                  
                  <h4 className="text-md font-semibold mb-3">Chi Tiết Quy Trình</h4>
                  <div 
                    className="border p-4 rounded-md bg-white"
                    dangerouslySetInnerHTML={{ __html: details || 'Chưa có nội dung' }}
                  ></div>
                </div>
              </div>
            )}
            
          </CardContent>
          
          <CardFooter className="flex justify-between">
            <Button
              variant="outline"
              onClick={goToPreviousStep}
              disabled={currentStep === 1}
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Quay Lại
            </Button>
            
            {currentStep < 4 ? (
              <Button onClick={goToNextStep}>
                Tiếp Theo <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit}>
                Lưu Tiêu Chuẩn
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>
    </MainLayout>
  );
}

export default StandardsWizardSteps;