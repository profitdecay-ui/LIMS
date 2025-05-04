import { useState } from 'react';
import { MainLayout } from '../components/layout';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { SimpleEditor } from '../components/SimpleEditor';
import { useToast } from '../hooks/use-toast';
import { useLocation } from 'wouter';
import axios from 'axios';
import { ArrowLeft, Save } from 'lucide-react';

export function StandardsSimpleEditor() {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [version, setVersion] = useState('');
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleSave = async () => {
    if (!code || !name || !version) {
      toast({
        title: 'Không thể lưu tiêu chuẩn',
        description: 'Vui lòng điền đầy đủ mã, tên và phiên bản tiêu chuẩn.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsSaving(true);
      const response = await axios.post('/api/standards', {
        code,
        name,
        version,
        status: 'draft',
        details: content,
      });

      if (response.data && response.data.id) {
        toast({
          title: 'Đã lưu tiêu chuẩn thành công',
          description: `Tiêu chuẩn ${name} đã được lưu với mã ${code}`,
        });
        setLocation('/standards');
      } else {
        throw new Error('Không nhận được phản hồi từ máy chủ');
      }
    } catch (error) {
      console.error('Lỗi khi lưu tiêu chuẩn:', error);
      toast({
        title: 'Lỗi khi lưu tiêu chuẩn',
        description: error instanceof Error ? error.message : 'Có lỗi xảy ra khi lưu tiêu chuẩn',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <MainLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Soạn thảo Tiêu chuẩn</h1>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setLocation('/standards')}
              className="flex items-center"
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Quay lại
            </Button>
            <Button
              onClick={handleSave}
              className="flex items-center"
              disabled={isSaving}
            >
              <Save className="mr-2 h-4 w-4" /> Lưu Tiêu chuẩn
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Thông tin Tiêu chuẩn</CardTitle>
              <CardDescription>Nhập thông tin cơ bản về tiêu chuẩn</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="code">Mã Tiêu chuẩn</Label>
                  <Input
                    id="code"
                    placeholder="Ví dụ: STD-001"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="name">Tên Tiêu chuẩn</Label>
                  <Input
                    id="name"
                    placeholder="Nhập tên tiêu chuẩn"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="version">Phiên bản</Label>
                  <Input
                    id="version"
                    placeholder="Ví dụ: 1.0"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Nội dung Tiêu chuẩn</CardTitle>
              <CardDescription>
                Soạn thảo nội dung chi tiết của tiêu chuẩn sử dụng trình soạn thảo Word
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SimpleEditor
                initialContent={content}
                onChange={setContent}
                height="500px"
                placeholder="Soạn thảo nội dung tiêu chuẩn..."
              />
            </CardContent>
            <CardFooter className="flex justify-between">
              <p className="text-sm text-muted-foreground">
                Chỉnh sửa văn bản, bảng biểu, công thức toán học và chèn ký tự đặc biệt.
              </p>
              <Button onClick={handleSave} disabled={isSaving}>
                <Save className="mr-2 h-4 w-4" /> Lưu Tiêu chuẩn
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}

export default StandardsSimpleEditor;