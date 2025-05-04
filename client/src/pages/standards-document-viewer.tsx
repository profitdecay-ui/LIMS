import { useEffect, useRef, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle 
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLocation, useSearch } from 'wouter';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle, DialogTrigger 
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import { Check, CloudUpload, Download, FileText, Upload, X } from 'lucide-react';
import { api } from '@/lib/api';

// Định nghĩa kiểu dữ liệu cho tiêu chuẩn
interface StandardDocument {
  id?: number;
  code: string;
  name: string;
  version: string;
  productId?: number;
  filePath: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  description?: string;
  uploadedBy: number;
  uploadedAt: string;
  status: 'draft' | 'review' | 'approved' | 'obsolete';
}

interface Product {
  id: number;
  code: string;
  name: string;
}

// Interface for the document analysis results
interface DocumentAnalysis {
  title: string;
  code: string;
  requirements: Array<{
    name: string;
    description: string;
  }>;
  methods: Array<{
    name: string;
    description: string;
    method_type: string;
    procedure_steps: string[];
    acceptance_criteria: string[];
    references: string[];
    materials: {
      chemicals: string[];
      equipment: string[];
      reference_standards: string[];
    }
  }>;
  chemicals: string[];
  equipment: string[];
}

export default function StandardsDocumentViewer() {
  // State cho danh sách tiêu chuẩn
  const [standards, setStandards] = useState<StandardDocument[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [selectedStandard, setSelectedStandard] = useState<StandardDocument | null>(null);
  const [documentContent, setDocumentContent] = useState<string>("");
  const [documentAnalysis, setDocumentAnalysis] = useState<DocumentAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState('documents');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingContent, setLoadingContent] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const params = useSearch();
  
  // Form state cho việc tải lên tài liệu mới
  const [documentCode, setDocumentCode] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [documentVersion, setDocumentVersion] = useState('1.0');
  const [documentDescription, setDocumentDescription] = useState('');
  const [documentStatus, setDocumentStatus] = useState<'draft' | 'review' | 'approved' | 'obsolete'>('draft');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  
  // Tải dữ liệu khi component mount và xử lý tham số ID từ URL nếu có
  useEffect(() => {
    fetchStandards();
    fetchProducts();
    
    // Kiểm tra xem có tham số id từ URL không (khi được mở từ trang danh sách)
    if (params && typeof params === 'object' && 'id' in params && params.id) {
      const standardId = params.id;
      fetchStandardDetail(Number(standardId));
    }
  }, [params]);
  
  // Tải danh sách tiêu chuẩn
  const fetchStandards = async () => {
    try {
      // Sử dụng API standards để tải tài liệu thay vì api/standards/documents
      const response = await api.get('/api/standards');
      if (response.data && Array.isArray(response.data)) {
        // Chuyển đổi dữ liệu từ standards API thành dạng dữ liệu cần thiết
        const formattedStandards = response.data.map((standard: any) => ({
          id: standard.id,
          code: standard.code,
          name: standard.name,
          version: standard.version || "1.0",
          productId: standard.productId || standard.product_id,
          filePath: standard.filePath || standard.file_path || "",
          fileName: standard.fileName || standard.file_name || `${standard.code}.pdf`,
          fileType: standard.fileType || standard.file_type || "application/pdf",
          fileSize: standard.fileSize || standard.file_size || 0,
          description: standard.description || "",
          uploadedBy: standard.uploadedBy || standard.uploaded_by || 1,
          uploadedAt: standard.uploadedAt || standard.uploaded_at || new Date().toISOString(),
          status: standard.status || "draft"
        }));
        setStandards(formattedStandards);
      }
    } catch (error) {
      console.error('Error fetching standards documents:', error);
      toast({
        variant: 'destructive',
        title: 'Lỗi',
        description: 'Không thể tải danh sách tài liệu tiêu chuẩn',
      });
    }
  };
  
  // Lấy chi tiết tiêu chuẩn theo ID
  const fetchStandardDetail = async (standardId: number) => {
    setIsLoading(true);
    try {
      const response = await api.get(`/api/standards/documents/${standardId}`);
      
      if (response.data && response.data.success) {
        setSelectedStandard(response.data.document);
        
        // Nếu có nội dung tài liệu, thì tải nội dung
        if (response.data.document) {
          fetchDocumentContent(standardId);
        }
      } else {
        // Fallback to try the regular standards endpoint if the document endpoint fails
        try {
          console.log('Trying fallback to standard endpoint');
          const standardResponse = await api.get(`/api/standards/${standardId}`);
          if (standardResponse.data) {
            setSelectedStandard({
              id: standardResponse.data.id,
              code: standardResponse.data.code,
              name: standardResponse.data.name,
              version: standardResponse.data.version,
              status: standardResponse.data.status || 'draft',
              productId: standardResponse.data.productId,
              fileName: `${standardResponse.data.code}_v${standardResponse.data.version}.html`,
              fileType: 'text/html',
              fileSize: 0,
              description: standardResponse.data.description,
              uploadedBy: standardResponse.data.createdBy,
              uploadedAt: standardResponse.data.createdAt,
              filePath: ''
            });
            
            // Try to get document content if available
            fetchDocumentContent(standardId);
          } else {
            throw new Error('Standard not found');
          }
        } catch (fallbackError) {
          console.error('Fallback error:', fallbackError);
          toast({
            variant: 'destructive',
            title: 'Không tìm thấy',
            description: `Không tìm thấy tiêu chuẩn với ID ${standardId}`,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching standard detail:', error);
      // Try fallback to regular standards endpoint
      try {
        console.log('Trying fallback to standard endpoint after catch');
        const standardResponse = await api.get(`/api/standards/${standardId}`);
        if (standardResponse.data) {
          setSelectedStandard({
            id: standardResponse.data.id,
            code: standardResponse.data.code,
            name: standardResponse.data.name,
            version: standardResponse.data.version,
            status: standardResponse.data.status || 'draft',
            productId: standardResponse.data.productId,
            fileName: `${standardResponse.data.code}_v${standardResponse.data.version}.html`,
            fileType: 'text/html',
            fileSize: 0,
            description: standardResponse.data.description,
            uploadedBy: standardResponse.data.createdBy,
            uploadedAt: standardResponse.data.createdAt,
            filePath: ''
          });
          
          // Try to get document content if available
          fetchDocumentContent(standardId);
        } else {
          toast({
            variant: 'destructive',
            title: 'Không tìm thấy',
            description: `Không tìm thấy tiêu chuẩn với ID ${standardId}`,
          });
        }
      } catch (fallbackError) {
        console.error('Fallback error:', fallbackError);
        toast({
          variant: 'destructive',
          title: 'Lỗi',
          description: 'Không thể tải thông tin chi tiết tiêu chuẩn',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  // Tải nội dung tài liệu
  const fetchDocumentContent = async (documentId: number) => {
    setLoadingContent(true);
    try {
      const response = await api.get(`/api/documents/content/${documentId}`);
      if (response.data && response.data.success) {
        setDocumentContent(response.data.content || 'Không thể trích xuất nội dung văn bản từ file này.');
      } else {
        setDocumentContent('Không thể tải nội dung văn bản.');
      }
    } catch (error) {
      console.error('Error fetching document content:', error);
      setDocumentContent('Đã xảy ra lỗi khi tải nội dung văn bản.');
    } finally {
      setLoadingContent(false);
    }
  };
  
  // Tải danh sách sản phẩm
  const fetchProducts = async () => {
    try {
      const response = await api.get('/api/products');
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };
  
  // Xử lý khi người dùng chọn file
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    setDocumentFile(file);
    
    // Nếu chưa có tên tài liệu, dùng tên file (không có phần đuôi)
    if (!documentName) {
      const fileName = file.name.replace(/\.[^/.]+$/, "");
      setDocumentName(fileName);
    }
    
    // Tạo mã tự động từ tên file nếu chưa có
    if (!documentCode) {
      const code = file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/[^\w\s]/gi, '')
        .replace(/\s+/g, '-')
        .slice(0, 15)
        .toUpperCase();
      setDocumentCode(`STD-${code}`);
    }
  };
  
  // Tải lên tài liệu mới
  const handleUploadDocument = async () => {
    if (!documentFile) {
      toast({
        variant: 'destructive',
        title: 'Thiếu file',
        description: 'Vui lòng chọn file tài liệu để tải lên',
      });
      return;
    }
    
    if (!documentCode || !documentName) {
      toast({
        variant: 'destructive',
        title: 'Thiếu thông tin',
        description: 'Vui lòng nhập mã và tên tài liệu',
      });
      return;
    }
    
    setUploading(true);
    
    try {
      // 1. Tải file lên trước
      const formData = new FormData();
      formData.append('document', documentFile);
      
      const uploadResponse = await api.post('/api/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      if (!uploadResponse.data.success) {
        throw new Error(uploadResponse.data.message || 'Lỗi tải lên file');
      }
      
      const fileInfo = uploadResponse.data.file;
      
      // 2. Tạo bản ghi tiêu chuẩn mới với thông tin file
      const standardData = {
        code: documentCode,
        name: documentName,
        version: documentVersion,
        productId: selectedProductId ? parseInt(selectedProductId) : undefined,
        filePath: fileInfo.path,
        fileName: fileInfo.originalname,
        fileType: fileInfo.mimetype,
        fileSize: fileInfo.size,
        description: documentDescription,
        status: documentStatus
      };
      
      const createResponse = await api.post('/api/standards/documents', standardData);
      
      if (createResponse.data.success) {
        toast({
          title: 'Thành công',
          description: 'Tài liệu tiêu chuẩn đã được tải lên',
        });
        
        // Làm mới danh sách tiêu chuẩn
        fetchStandards();
        
        // Đóng dialog và reset form
        setShowUploadDialog(false);
        resetUploadForm();
      } else {
        throw new Error(createResponse.data.message || 'Lỗi tạo tiêu chuẩn');
      }
    } catch (error: any) {
      console.error('Error uploading document:', error);
      toast({
        variant: 'destructive',
        title: 'Lỗi tải lên',
        description: error.message || 'Không thể tải lên tài liệu',
      });
    } finally {
      setUploading(false);
    }
  };
  
  // Reset form tải lên
  const resetUploadForm = () => {
    setDocumentFile(null);
    setDocumentCode('');
    setDocumentName('');
    setDocumentVersion('1.0');
    setDocumentDescription('');
    setDocumentStatus('draft');
    setSelectedProductId('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  // Xử lý khi chọn một tiêu chuẩn để xem
  const handleViewStandard = async (standard: StandardDocument) => {
    setSelectedStandard(standard);
    setLoadingContent(true);
    
    // Ghi nhớ xem tiêu chuẩn
    try {
      await api.post('/api/activity/log', {
        action: 'VIEW',
        entityType: 'standard_document',
        details: {
          documentId: standard.id,
          documentName: standard.name
        }
      });
      
      // Tải nội dung tài liệu
      if (standard.id) {
        await fetchDocumentContent(standard.id);
      }
    } catch (error) {
      // Bỏ qua lỗi ghi nhật ký
      console.error('Error logging view activity or fetching content:', error);
      setLoadingContent(false);
    }
  };
  
  // Download tài liệu
  const handleDownloadDocument = async (standard: StandardDocument) => {
    try {
      const response = await api.get(`/api/documents/download/${standard.id}`, {
        responseType: 'blob',
      });
      
      // Tạo URL để download
      const blob = new Blob([response.data], { type: standard.fileType });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = standard.fileName;
      document.body.appendChild(a);
      a.click();
      
      // Dọn dẹp
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading document:', error);
      toast({
        variant: 'destructive',
        title: 'Lỗi tải xuống',
        description: 'Không thể tải xuống tài liệu',
      });
    }
  };
  
  // Phân tích nội dung tài liệu để trích xuất thông tin
  const analyzeDocument = async (documentId: number) => {
    if (!documentId) {
      toast({
        variant: 'destructive',
        title: 'Lỗi',
        description: 'Không tìm thấy ID tài liệu để phân tích',
      });
      return;
    }
    
    console.log(`Analyzing document with ID: ${documentId}`);
    setIsAnalyzing(true);
    setDocumentAnalysis(null);
    
    try {
      // Use the server-side API which will handle communication with the Python NLP service
      // No need to check Python API health directly from frontend anymore
      
      const response = await api.post(`/api/documents/analyze/${documentId}`);
      console.log('Analysis response:', response.data);
      
      if (response.data && response.data.success) {
        setDocumentAnalysis(response.data.analysis);
        toast({
          title: 'Thành công',
          description: 'Đã phân tích nội dung tài liệu thành công',
        });
      } else {
        throw new Error(response.data?.message || 'Không thể phân tích tài liệu');
      }
    } catch (error: any) {
      console.error('Error analyzing document:', error);
      toast({
        variant: 'destructive',
        title: 'Lỗi phân tích',
        description: error.message || 'Không thể phân tích nội dung tài liệu',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  // Hiển thị trạng thái tiêu chuẩn
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">Bản nháp</span>;
      case 'review':
        return <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-800">Đang xem xét</span>;
      case 'approved':
        return <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">Đã phê duyệt</span>;
      case 'obsolete':
        return <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800">Không còn hiệu lực</span>;
      default:
        return <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-500">{status}</span>;
    }
  };
  
  // Lọc tiêu chuẩn theo sản phẩm
  const filteredStandards = selectedProduct && selectedProduct !== null 
    ? standards.filter(s => s.productId === selectedProduct)
    : standards;
  
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Quản lý Tài liệu Tiêu chuẩn</h1>
        <div className="flex gap-2">
          <Button onClick={() => setShowUploadDialog(true)}>
            <Upload className="mr-2 h-4 w-4" />
            Tải lên tài liệu
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Danh sách tiêu chuẩn - chiếm 5/12 hoặc toàn bộ nếu không có tiêu chuẩn nào được chọn */}
        <div className={`${selectedStandard ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-4`}>
          <Card className="overflow-hidden">
            <CardHeader className="bg-muted/50 py-4">
              <div className="flex flex-col sm:flex-row justify-between gap-4">
                <div>
                  <CardTitle>Tài liệu tiêu chuẩn</CardTitle>
                  <CardDescription>
                    Danh sách tất cả tài liệu tiêu chuẩn
                  </CardDescription>
                </div>
                <div className="w-full sm:w-64">
                  <Select 
                    value={selectedProduct?.toString() || 'all'} 
                    onValueChange={(value) => setSelectedProduct(value !== 'all' ? parseInt(value) : null)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Lọc theo sản phẩm" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả sản phẩm</SelectItem>
                      {products && products.length > 0 ? products.map((product) => (
                        <SelectItem key={product.id} value={product.id ? product.id.toString() : `product-${product.code}`}>
                          {product.name} ({product.code})
                        </SelectItem>
                      )) : null}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted/50 border-b">
                      <th className="px-4 py-3 text-left">Mã</th>
                      <th className="px-4 py-3 text-left">Tên tài liệu</th>
                      <th className="px-4 py-3 text-left">Phiên bản</th>
                      <th className="px-4 py-3 text-left hidden md:table-cell">Loại</th>
                      <th className="px-4 py-3 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStandards.length > 0 ? (
                      filteredStandards.map((standard) => (
                        <tr 
                          key={standard.id} 
                          className={`border-b hover:bg-muted/30 cursor-pointer ${selectedStandard?.id === standard.id ? 'bg-primary/10' : ''}`}
                          onClick={() => handleViewStandard(standard)}
                        >
                          <td className="px-4 py-3">{standard.code}</td>
                          <td className="px-4 py-3">{standard.name}</td>
                          <td className="px-4 py-3">{standard.version}</td>
                          <td className="px-4 py-3 hidden md:table-cell">
                            {standard.fileType?.includes('pdf') ? 'PDF' : 
                             standard.fileType?.includes('word') || standard.fileType?.includes('doc') ? 'DOC' : 
                             standard.fileName?.split('.').pop()?.toUpperCase() || 'Unknown'}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex justify-center gap-2" onClick={(e) => e.stopPropagation()}>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadDocument(standard);
                                }}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                          Không có tài liệu nào. Hãy tải lên tài liệu mới.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Khu vực xem tài liệu - chiếm 7/12 */}
        {selectedStandard && (
          <div className="lg:col-span-7 space-y-4">
            <Card className="overflow-hidden h-full flex flex-col">
              <CardHeader className="py-4 bg-muted/50">
                <div className="flex flex-col md:flex-row justify-between md:items-center gap-2">
                  <div>
                    <CardTitle>{selectedStandard.name}</CardTitle>
                    <CardDescription>
                      Mã: {selectedStandard.code} | Phiên bản: {selectedStandard.version} | {renderStatusBadge(selectedStandard.status)}
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownloadDocument(selectedStandard)}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Tải xuống
                  </Button>
                </div>
              </CardHeader>
              
              <Tabs defaultValue="document" className="flex-1 flex flex-col">
                <div className="px-4 pt-2 border-b">
                  <TabsList className="w-full">
                    <TabsTrigger value="document" className="flex-1">Nội dung tài liệu</TabsTrigger>
                    <TabsTrigger value="metadata" className="flex-1">Thông tin chi tiết</TabsTrigger>
                    <TabsTrigger value="analysis" className="flex-1">
                      Phân tích nội dung
                      {isAnalyzing && <span className="ml-2 inline-block w-3 h-3 rounded-full bg-primary animate-pulse"></span>}
                    </TabsTrigger>
                  </TabsList>
                </div>
                
                <TabsContent value="document" className="flex-1 p-4 overflow-hidden flex flex-col">
                  <div className="flex-1 border rounded-md overflow-hidden">
                    {loadingContent ? (
                      <div className="flex justify-center items-center h-48">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        <span className="ml-2">Đang tải nội dung tài liệu...</span>
                      </div>
                    ) : selectedStandard.fileType?.includes('pdf') ? (
                      <div className="w-full h-full min-h-[600px]" style={{ height: 'calc(100vh - 300px)' }}>
                        <iframe 
                          src={`/api/documents/direct-view/${selectedStandard.id}`}
                          className="w-full h-full border-0"
                          title={selectedStandard.name}
                        />
                      </div>
                    ) : selectedStandard.fileType?.includes('word') || selectedStandard.fileType?.includes('doc') ? (
                      <div className="h-full flex flex-col">
                        <div className="p-2 bg-muted/20 rounded-t-md border-b">
                          <p className="text-sm text-muted-foreground">Xem trước nội dung từ file Word:</p>
                        </div>
                        {documentContent ? (
                          <div className="p-6 overflow-y-auto prose prose-sm flex-1" style={{ height: 'calc(100vh - 350px)' }}>
                            <div dangerouslySetInnerHTML={{ __html: documentContent }} />
                          </div>
                        ) : (
                          <div className="p-6 text-center flex-1 flex flex-col items-center justify-center">
                            <p className="mb-4">Không thể trích xuất nội dung từ file Word này.</p>
                            <Button
                              onClick={() => handleDownloadDocument(selectedStandard)}
                              variant="outline"
                            >
                              <Download className="mr-2 h-4 w-4" />
                              Tải xuống để xem
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-4 text-center h-full flex flex-col justify-center items-center">
                        <p className="mb-4">Không hỗ trợ xem trước loại file này.</p>
                        <Button
                          onClick={() => handleDownloadDocument(selectedStandard)}
                          variant="outline"
                        >
                          <Download className="mr-2 h-4 w-4" />
                          Tải xuống để xem
                        </Button>
                      </div>
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="metadata" className="p-4">
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>File:</Label>
                        <div className="flex items-center gap-2 mt-1">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <span>{selectedStandard.fileName}</span>
                          <span className="text-sm text-muted-foreground">
                            ({(selectedStandard.fileSize / 1024).toFixed(2)} KB)
                          </span>
                        </div>
                      </div>
                      
                      <div>
                        <Label>Sản phẩm:</Label>
                        <div className="mt-1">
                          {selectedStandard.productId 
                            ? products.find(p => p.id === selectedStandard.productId)?.name || '-' 
                            : 'Không áp dụng cho sản phẩm cụ thể'}
                        </div>
                      </div>
                      
                      <div>
                        <Label>Ngày tải lên:</Label>
                        <div className="mt-1">
                          {new Date(selectedStandard.uploadedAt).toLocaleString('vi-VN')}
                        </div>
                      </div>
                      
                      <div>
                        <Label>Người tải lên:</Label>
                        <div className="mt-1">
                          Admin
                        </div>
                      </div>
                    </div>
                    
                    {selectedStandard.description && (
                      <div>
                        <Label>Mô tả:</Label>
                        <div className="mt-1 p-3 border rounded-md bg-muted/30">
                          {selectedStandard.description}
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="analysis" className="p-4 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 250px)' }}>
                  {isAnalyzing ? (
                    <div className="flex flex-col items-center justify-center h-48">
                      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mb-4"></div>
                      <p>Đang phân tích nội dung tài liệu...</p>
                      <p className="text-sm text-muted-foreground mt-2">Quá trình này có thể mất một chút thời gian.</p>
                    </div>
                  ) : !documentAnalysis ? (
                    <div className="text-center p-8 border rounded-md">
                      <p className="mb-4">Chưa có dữ liệu phân tích cho tài liệu này.</p>
                      <Button onClick={() => selectedStandard?.id && analyzeDocument(selectedStandard.id)}>
                        Phân tích tài liệu
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="border rounded-md overflow-hidden">
                        <div className="bg-primary/10 p-3 font-medium border-b">
                          Thông tin tổng quan
                        </div>
                        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label>Tên tiêu chuẩn:</Label>
                            <div className="mt-1 font-medium">{documentAnalysis.title}</div>
                          </div>
                          <div>
                            <Label>Mã tiêu chuẩn:</Label>
                            <div className="mt-1">{documentAnalysis.code}</div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Phương pháp thử */}
                      {documentAnalysis.methods && documentAnalysis.methods.length > 0 && (
                        <div className="border rounded-md overflow-hidden">
                          <div className="bg-primary/10 p-3 font-medium border-b">
                            Phương pháp thử ({documentAnalysis.methods.length})
                          </div>
                          <div className="divide-y">
                            {documentAnalysis.methods.map((method, index) => (
                              <div key={index} className="p-4">
                                <div className="flex justify-between mb-2">
                                  <h3 className="font-semibold">{method.name}</h3>
                                  <span className="px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-800">
                                    {method.method_type}
                                  </span>
                                </div>
                                
                                {method.procedure_steps && method.procedure_steps.length > 0 && (
                                  <div className="mt-2">
                                    <Label className="text-sm">Các bước thực hiện:</Label>
                                    <ul className="mt-1 pl-5 list-disc text-sm space-y-1">
                                      {method.procedure_steps.map((step, stepIndex) => (
                                        <li key={stepIndex}>{step}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                
                                {method.acceptance_criteria && method.acceptance_criteria.length > 0 && (
                                  <div className="mt-3">
                                    <Label className="text-sm">Tiêu chí chấp nhận:</Label>
                                    <ul className="mt-1 pl-5 list-disc text-sm space-y-1">
                                      {method.acceptance_criteria.map((criterion, criterionIndex) => (
                                        <li key={criterionIndex}>{criterion}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                
                                {/* Vật liệu thử */}
                                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {/* Hóa chất */}
                                  {method.materials.chemicals && method.materials.chemicals.length > 0 && (
                                    <div>
                                      <Label className="text-sm">Hóa chất sử dụng:</Label>
                                      <div className="mt-1 flex flex-wrap gap-1">
                                        {method.materials.chemicals.map((chemical, chemIndex) => (
                                          <span 
                                            key={chemIndex}
                                            className="inline-flex items-center px-2 py-1 rounded-md text-xs bg-green-50 text-green-700 border border-green-200"
                                          >
                                            {chemical}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  
                                  {/* Thiết bị */}
                                  {method.materials.equipment && method.materials.equipment.length > 0 && (
                                    <div>
                                      <Label className="text-sm">Thiết bị sử dụng:</Label>
                                      <div className="mt-1 flex flex-wrap gap-1">
                                        {method.materials.equipment.map((equipment, equipIndex) => (
                                          <span 
                                            key={equipIndex}
                                            className="inline-flex items-center px-2 py-1 rounded-md text-xs bg-purple-50 text-purple-700 border border-purple-200"
                                          >
                                            {equipment}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                                
                                {/* Chất chuẩn */}
                                {method.materials.reference_standards && method.materials.reference_standards.length > 0 && (
                                  <div className="mt-3">
                                    <Label className="text-sm">Chất chuẩn sử dụng:</Label>
                                    <div className="mt-1 flex flex-wrap gap-1">
                                      {method.materials.reference_standards.map((rs, rsIndex) => (
                                        <span 
                                          key={rsIndex}
                                          className="inline-flex items-center px-2 py-1 rounded-md text-xs bg-amber-50 text-amber-700 border border-amber-200"
                                        >
                                          {rs}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Yêu cầu chất lượng */}
                      {documentAnalysis.requirements && documentAnalysis.requirements.length > 0 && (
                        <div className="border rounded-md overflow-hidden">
                          <div className="bg-primary/10 p-3 font-medium border-b">
                            Yêu cầu chất lượng ({documentAnalysis.requirements.length})
                          </div>
                          <div className="divide-y">
                            {documentAnalysis.requirements.map((req, index) => (
                              <div key={index} className="p-4">
                                <Label className="font-medium">{req.name}:</Label>
                                <div className="mt-1 text-sm">{req.description}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Tổng hợp hóa chất và thiết bị */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Hóa chất */}
                        {documentAnalysis.chemicals && documentAnalysis.chemicals.length > 0 && (
                          <div className="border rounded-md overflow-hidden">
                            <div className="bg-primary/10 p-3 font-medium border-b">
                              Tất cả hóa chất ({documentAnalysis.chemicals.length})
                            </div>
                            <div className="p-4">
                              <div className="flex flex-wrap gap-1">
                                {documentAnalysis.chemicals.map((chemical, index) => (
                                  <span 
                                    key={index}
                                    className="inline-flex items-center px-2 py-1 rounded-md text-xs bg-green-50 text-green-700 border border-green-200"
                                  >
                                    {chemical}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                        
                        {/* Thiết bị */}
                        {documentAnalysis.equipment && documentAnalysis.equipment.length > 0 && (
                          <div className="border rounded-md overflow-hidden">
                            <div className="bg-primary/10 p-3 font-medium border-b">
                              Tất cả thiết bị ({documentAnalysis.equipment.length})
                            </div>
                            <div className="p-4">
                              <div className="flex flex-wrap gap-1">
                                {documentAnalysis.equipment.map((equipment, index) => (
                                  <span 
                                    key={index}
                                    className="inline-flex items-center px-2 py-1 rounded-md text-xs bg-purple-50 text-purple-700 border border-purple-200"
                                  >
                                    {equipment}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </Card>
          </div>
        )}
      </div>
      
      {/* Dialog xem chi tiết tài liệu */}
      {selectedStandard && (
        <Dialog open={!!selectedStandard} onOpenChange={(open) => !open && setSelectedStandard(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedStandard.name}</DialogTitle>
              <DialogDescription>
                Mã: {selectedStandard.code} | Phiên bản: {selectedStandard.version}
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <Label>File:</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <span>{selectedStandard.fileName}</span>
                    <span className="text-sm text-muted-foreground">
                      ({(selectedStandard.fileSize / 1024).toFixed(2)} KB)
                    </span>
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={() => handleDownloadDocument(selectedStandard)}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Tải xuống
                </Button>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Sản phẩm:</Label>
                  <div className="mt-1">
                    {selectedStandard.productId 
                      ? products.find(p => p.id === selectedStandard.productId)?.name || '-' 
                      : 'Không áp dụng cho sản phẩm cụ thể'}
                  </div>
                </div>
                
                <div>
                  <Label>Trạng thái:</Label>
                  <div className="mt-1">
                    {renderStatusBadge(selectedStandard.status)}
                  </div>
                </div>
                
                <div>
                  <Label>Ngày tải lên:</Label>
                  <div className="mt-1">
                    {new Date(selectedStandard.uploadedAt).toLocaleString('vi-VN')}
                  </div>
                </div>
                
                <div>
                  <Label>Người tải lên:</Label>
                  <div className="mt-1">
                    Admin
                  </div>
                </div>
              </div>
              
              {selectedStandard.description && (
                <div>
                  <Label>Mô tả:</Label>
                  <div className="mt-1 p-3 border rounded-md bg-muted/30">
                    {selectedStandard.description}
                  </div>
                </div>
              )}
              
              <div className="mt-6">
                <Label>Xem tài liệu:</Label>
                <div className="mt-2 border rounded-md overflow-hidden">
                  {selectedStandard && selectedStandard.id ? (
                    <div className="w-full">
                      {loadingContent ? (
                        <div className="flex justify-center items-center h-48">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                          <span className="ml-2">Đang tải nội dung tài liệu...</span>
                        </div>
                      ) : selectedStandard.fileType?.includes('pdf') ? (
                        <div className="w-full" style={{ height: '600px' }}>
                          <iframe 
                            src={`/api/documents/direct-view/${selectedStandard.id}`}
                            className="w-full h-full border-0"
                            title={selectedStandard.name}
                          />
                        </div>
                      ) : selectedStandard.fileType?.includes('word') || selectedStandard.fileType?.includes('doc') ? (
                        <div>
                          <div className="p-4 bg-muted/20 rounded-t-md border-b">
                            <p className="text-sm text-muted-foreground">Xem trước nội dung từ file Word:</p>
                          </div>
                          {documentContent ? (
                            <div className="p-6 max-h-[500px] overflow-y-auto prose prose-sm">
                              <div dangerouslySetInnerHTML={{ __html: documentContent }} />
                            </div>
                          ) : (
                            <div className="p-6 text-center">
                              <p className="mb-4">Không thể trích xuất nội dung từ file Word này.</p>
                              <Button
                                onClick={() => handleDownloadDocument(selectedStandard)}
                                variant="outline"
                              >
                                <Download className="mr-2 h-4 w-4" />
                                Tải xuống để xem
                              </Button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="p-4 text-center">
                          <p className="mb-4">Không hỗ trợ xem trước loại file này.</p>
                          <Button
                            onClick={() => handleDownloadDocument(selectedStandard)}
                            variant="outline"
                          >
                            <Download className="mr-2 h-4 w-4" />
                            Tải xuống để xem
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-6 text-center text-muted-foreground">
                      <p>Không có tài liệu để xem.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedStandard(null)}>
                Đóng
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      
      {/* Dialog tải lên tài liệu mới */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tải lên tài liệu tiêu chuẩn mới</DialogTitle>
            <DialogDescription>
              Tải lên file PDF hoặc DOC/DOCX cho tài liệu tiêu chuẩn
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid w-full items-center gap-1.5">
              <Label htmlFor="documentFile">File tài liệu</Label>
              <div className={`border border-dashed rounded-md p-6 ${documentFile ? 'bg-muted/30' : ''}`}>
                <div className="flex flex-col items-center justify-center text-center">
                  {documentFile ? (
                    <>
                      <FileText className="h-8 w-8 text-primary mb-2" />
                      <p className="font-medium">{documentFile.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {(documentFile.size / 1024).toFixed(2)} KB
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-2"
                        onClick={() => {
                          setDocumentFile(null);
                          if (fileInputRef.current) {
                            fileInputRef.current.value = '';
                          }
                        }}
                      >
                        <X className="h-4 w-4 mr-1" />
                        Xóa
                      </Button>
                    </>
                  ) : (
                    <>
                      <CloudUpload className="h-8 w-8 text-muted-foreground mb-2" />
                      <p className="text-sm font-medium">Kéo và thả hoặc nhấp để tải lên</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Hỗ trợ PDF, DOC, DOCX
                      </p>
                    </>
                  )}
                  <input
                    id="documentFile"
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  {!documentFile && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Chọn file
                    </Button>
                  )}
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="documentCode">Mã tiêu chuẩn</Label>
                <Input
                  id="documentCode"
                  placeholder="Ví dụ: STD-PRODUCT-001"
                  value={documentCode}
                  onChange={(e) => setDocumentCode(e.target.value)}
                />
              </div>
              
              <div className="space-y-1.5">
                <Label htmlFor="documentVersion">Phiên bản</Label>
                <Input
                  id="documentVersion"
                  placeholder="Ví dụ: 1.0"
                  value={documentVersion}
                  onChange={(e) => setDocumentVersion(e.target.value)}
                />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <Label htmlFor="documentName">Tên tiêu chuẩn</Label>
              <Input
                id="documentName"
                placeholder="Nhập tên tiêu chuẩn"
                value={documentName}
                onChange={(e) => setDocumentName(e.target.value)}
              />
            </div>
            
            <div className="space-y-1.5">
              <Label htmlFor="productId">Sản phẩm liên quan (tùy chọn)</Label>
              <Select value={selectedProductId || "none"} onValueChange={setSelectedProductId}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn sản phẩm" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Không chọn sản phẩm</SelectItem>
                  {products && products.length > 0 ? products.map((product) => (
                    <SelectItem key={product.id} value={product.id ? product.id.toString() : `product-${product.code}`}>
                      {product.name} ({product.code})
                    </SelectItem>
                  )) : null}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-1.5">
              <Label htmlFor="documentStatus">Trạng thái</Label>
              <Select value={documentStatus} onValueChange={(value: any) => setDocumentStatus(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Bản nháp</SelectItem>
                  <SelectItem value="review">Đang xem xét</SelectItem>
                  <SelectItem value="approved">Đã phê duyệt</SelectItem>
                  <SelectItem value="obsolete">Không còn hiệu lực</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-1.5">
              <Label htmlFor="documentDescription">Mô tả (tùy chọn)</Label>
              <Textarea
                id="documentDescription"
                placeholder="Nhập mô tả về tài liệu tiêu chuẩn này"
                value={documentDescription}
                onChange={(e) => setDocumentDescription(e.target.value)}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowUploadDialog(false);
                resetUploadForm();
              }}
              disabled={uploading}
            >
              Hủy
            </Button>
            <Button
              onClick={handleUploadDocument}
              disabled={uploading || !documentFile}
            >
              {uploading ? (
                <>Đang tải lên...</>
              ) : (
                <>
                  <Check className="mr-2 h-4 w-4" />
                  Tải lên
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}