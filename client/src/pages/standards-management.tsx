import React, { useState, useEffect } from 'react';
import { useLocation, useRoute } from 'wouter';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { StandardEditor } from '../components/StandardEditor';
import { 
  ArrowUpDown, 
  FileText, 
  Plus, 
  Search,
  Edit,
  Eye,
  Copy,
  ArrowLeft
} from 'lucide-react';

export function StandardsManagement() {
  const [location, setLocation] = useLocation();
  const [match, params] = useRoute('/standards/:id');
  const [matchNew] = useRoute('/standards/new');
  const [standards, setStandards] = useState<any[]>([]);
  const [filteredStandards, setFilteredStandards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchStandards();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = standards.filter(standard => 
        standard.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        standard.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (standard.description && standard.description.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setFilteredStandards(filtered);
    } else {
      setFilteredStandards(standards);
    }
  }, [searchTerm, standards]);

  const fetchStandards = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/standards');
      if (response.ok) {
        const data = await response.json();
        setStandards(data);
        setFilteredStandards(data);
      } else {
        console.error('Failed to fetch standards');
      }
    } catch (error) {
      console.error('Error fetching standards:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleCreateStandard = async (standardData: any) => {
    try {
      const response = await fetch('/api/standards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(standardData),
      });
      
      if (response.ok) {
        const data = await response.json();
        setStandards(prev => [...prev, data]);
        setLocation(`/standards/${data.id}`);
      } else {
        alert('Lỗi khi tạo tiêu chuẩn mới');
      }
    } catch (error) {
      console.error('Error creating standard:', error);
    }
  };

  const handleCreateNewVersion = async (standardId: number) => {
    try {
      const response = await fetch(`/api/standards/${standardId}/versions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          changeReason: 'Cập nhật tiêu chuẩn',
          changeSummary: 'Phiên bản mới'
        }),
      });
      
      if (response.ok) {
        const data = await response.json();
        fetchStandards(); // Reload standards after creating a new version
        setLocation(`/standards/${data.data.newStandard.id}`);
      } else {
        alert('Lỗi khi tạo phiên bản mới');
      }
    } catch (error) {
      console.error('Error creating new version:', error);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
  };

  if (match && params.id) {
    return (
      <div className="container mx-auto py-6">
        <Button 
          variant="outline" 
          className="mb-4"
          onClick={() => setLocation('/standards')}
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Quay lại danh sách
        </Button>
        
        <div className="mb-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Chi tiết tiêu chuẩn</h1>
          
          <div className="space-x-2">
            <Button
              variant="outline"
              onClick={() => handleCreateNewVersion(parseInt(params.id))}
            >
              <Copy className="mr-2 h-4 w-4" /> Tạo phiên bản mới
            </Button>
          </div>
        </div>
        
        <StandardEditor 
          standardId={params.id} 
          onSave={(data) => {
            setStandards(prev => prev.map(s => s.id === data.id ? data : s));
          }}
          readOnly={false}
        />
      </div>
    );
  }

  if (matchNew) {
    return (
      <div className="container mx-auto py-6">
        <Button 
          variant="outline" 
          className="mb-4"
          onClick={() => setLocation('/standards')}
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Quay lại danh sách
        </Button>
        
        <Card>
          <CardHeader>
            <CardTitle>Thêm tiêu chuẩn mới</CardTitle>
            <CardDescription>Điền thông tin cơ bản của tiêu chuẩn</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const standardData = {
                name: formData.get('name') as string,
                code: formData.get('code') as string,
                description: formData.get('description') as string,
                version: formData.get('version') as string || 'v1.0',
                productId: parseInt(formData.get('productId') as string) || null,
                status: 'active',
                createdBy: 1, // Default to admin user
              };
              handleCreateStandard(standardData);
            }}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Tên tiêu chuẩn</Label>
                  <Input id="name" name="name" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="code">Mã tiêu chuẩn</Label>
                  <Input id="code" name="code" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="version">Phiên bản</Label>
                  <Input id="version" name="version" defaultValue="v1.0" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="productId">ID Sản phẩm (nếu có)</Label>
                  <Input id="productId" name="productId" type="number" />
                </div>
              </div>
              <div className="space-y-2 mb-4">
                <Label htmlFor="description">Mô tả</Label>
                <Input id="description" name="description" />
              </div>
              <Button type="submit">Tạo tiêu chuẩn</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Quản lý Tiêu chuẩn Sản phẩm</h1>
        <div className="flex space-x-2">
          <Button 
            variant="outline"
            onClick={() => setLocation('/standards/import')}
          >
            <FileText className="mr-2 h-4 w-4" /> Nhập từ tài liệu
          </Button>
          <Button onClick={() => setLocation('/standards/new')}>
            <Plus className="mr-2 h-4 w-4" /> Thêm tiêu chuẩn mới
          </Button>
        </div>
      </div>
      
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm kiếm tiêu chuẩn..."
            value={searchTerm}
            onChange={handleSearch}
            className="pl-8"
          />
        </div>
      </div>
      
      <div className="bg-white rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Mã</TableHead>
              <TableHead>Tên tiêu chuẩn</TableHead>
              <TableHead>Phiên bản</TableHead>
              <TableHead>Ngày tạo</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  Đang tải dữ liệu...
                </TableCell>
              </TableRow>
            ) : filteredStandards.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  Không có tiêu chuẩn nào
                </TableCell>
              </TableRow>
            ) : (
              filteredStandards.map((standard) => (
                <TableRow key={standard.id}>
                  <TableCell className="font-medium">{standard.code}</TableCell>
                  <TableCell>{standard.name}</TableCell>
                  <TableCell>{standard.version}</TableCell>
                  <TableCell>{formatDate(standard.createdAt)}</TableCell>
                  <TableCell>
                    <span
                      className={`px-2 py-1 rounded text-xs ${
                        standard.status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : standard.status === 'draft'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-gray-100'
                      }`}
                    >
                      {standard.status === 'active' ? 'Đang sử dụng' : 
                       standard.status === 'draft' ? 'Bản nháp' : 
                       standard.status === 'archived' ? 'Đã lưu trữ' : standard.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setLocation(`/standards/${standard.id}`)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCreateNewVersion(standard.id)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export default StandardsManagement;