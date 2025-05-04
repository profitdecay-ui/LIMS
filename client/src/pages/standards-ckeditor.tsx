import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import CKEditorComponent from '../components/CKEditorComponent';
import { useToast } from '@/hooks/use-toast';

export function StandardsCKEditor() {
  const [standardContent, setStandardContent] = useState<string>('');
  const [savedContent, setSavedContent] = useState<string>('');
  const { toast } = useToast();

  const handleSave = () => {
    setSavedContent(standardContent);
    toast({
      title: 'Đã lưu',
      description: 'Nội dung tiêu chuẩn đã được lưu thành công.',
      variant: 'default',
    });
  };

  return (
    <div className="container mx-auto py-6">
      <h1 className="text-3xl font-bold mb-6">Soạn thảo Tiêu chuẩn</h1>

      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Soạn thảo tiêu chuẩn bằng trình soạn thảo chuyên nghiệp</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="edit" className="w-full">
              <TabsList className="mb-4">
                <TabsTrigger value="edit">Soạn thảo</TabsTrigger>
                <TabsTrigger value="preview">Xem trước</TabsTrigger>
              </TabsList>

              <TabsContent value="edit">
                <div className="mb-4">
                  <CKEditorComponent
                    initialContent={standardContent}
                    onChange={(content) => setStandardContent(content)}
                    height="500px"
                  />
                </div>
                <div className="flex justify-end">
                  <Button onClick={handleSave}>Lưu tiêu chuẩn</Button>
                </div>
              </TabsContent>

              <TabsContent value="preview">
                <Card className="p-4 min-h-[500px] border">
                  <div 
                    dangerouslySetInnerHTML={{ __html: savedContent || '<p>Chưa có nội dung được lưu</p>' }}
                    className="prose max-w-none"
                  />
                </Card>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default StandardsCKEditor;