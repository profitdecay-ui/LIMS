import React, { useState, useRef, useEffect } from 'react';
import { Editor } from '@tinymce/tinymce-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { useToast } from '../hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Label } from '../components/ui/label';

export function StandardEditorDemo() {
  const { toast } = useToast();
  const [standards, setStandards] = useState<any[]>([]);
  const [selectedStandardId, setSelectedStandardId] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [editorContent, setEditorContent] = useState<string>(`
    <h2>1.3. Chất lượng thành phẩm:</h2>
    <h3>1.3.1. Tính chất:</h3>
    <p>Viên nén bao phim màu trắng, thành và cạnh viền lành lặn</p>
    <h3>1.3.2. Độ đồng đều khối lượng:</h3>
    <p>Khối lượng trung bình ± 5%.</p>
    <h3>1.3.3. Định tính:</h3>
    <p>Chế phẩm phải có phản ứng định tính của Atorvastatin và Ezetimib</p>
    <h3>1.3.4. Độ hòa tan:</h3>
    <p>Không dưới 70% (Q) Atorvastatin, C<sub>33</sub>H<sub>35</sub>FN<sub>2</sub>O<sub>5</sub> và Ezetimib, C<sub>24</sub>H<sub>21</sub>F<sub>2</sub>NO<sub>3</sub> so với hàm lượng ghi trên nhãn được hòa tan trong vòng 45 phút.</p>
    
    <table border="1" style="width: 100%; border-collapse: collapse;">
      <thead>
        <tr>
          <th>Mức</th>
          <th>Yêu cầu</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>S1:</strong> Tiến hành thử độ hòa tan trên 6 viên</td>
          <td>Độ hòa tan mỗi viên ≥ Q+5% (≥75%)</td>
        </tr>
        <tr>
          <td><strong>S2:</strong> Nếu kết quả S1 không đạt, tiến hành thử độ hòa tan trên 6 viên khác: tổng cộng 12 viên gồm 6 viên của S1 và 6 viên của S2</td>
          <td>Độ hòa tan trung bình của 12 viên: (S1+S2) ≥ Q (≥70%) <br>và không có viên nào < Q-15% (<55%)</td>
        </tr>
        <tr>
          <td><strong>S3:</strong> Nếu kết quả S2 không đạt, tiến hành thử độ hòa tan trên 12 viên khác: tổng cộng 24 viên gồm 6 viên của S1, 6 viên của S2 và 12 viên của S3</td>
          <td>Độ hòa tan trung bình của 24 viên: (S1+S2+S3) ≥ Q (≥70%) <br>và không có viên nào <Q-25% (<45%)</td>
        </tr>
      </tbody>
    </table>
    
    <h3>1.3.5. Định lượng:</h3>
    <p>Mỗi viên phải chứa Atorvastatin, C<sub>33</sub>H<sub>35</sub>FN<sub>2</sub>O<sub>5</sub> và Ezetimib, C<sub>24</sub>H<sub>21</sub>F<sub>2</sub>NO<sub>3</sub> từ 90-110% so với hàm lượng trên nhãn và tính theo khối lượng trung bình viên.</p>
    
    <h3>1.3.6. Giới hạn nhiễm khuẩn:</h3>
    <table border="1" style="width: 100%; border-collapse: collapse;">
      <tbody>
        <tr>
          <td>Tổng số vi sinh vật hiếu khí</td>
          <td>: Không quá 10<sup>3</sup> CFU/g.</td>
        </tr>
        <tr>
          <td>Tổng số nấm</td>
          <td>: Không quá 10<sup>2</sup> CFU/g.</td>
        </tr>
        <tr>
          <td>Không có vi gây bệnh</td>
          <td>: Không có <em>Escherichia coli</em> trong 1 g.</td>
        </tr>
      </tbody>
    </table>
  `);
  
  const editorRef = useRef<any>(null);
  
  // Load standards when component mounts
  useEffect(() => {
    fetchStandards();
  }, []);
  
  // Fetch all standards
  const fetchStandards = async () => {
    try {
      const response = await fetch('/api/standards');
      if (response.ok) {
        const data = await response.json();
        setStandards(data);
      } else {
        toast({
          title: "Lỗi",
          description: "Không thể tải danh sách tiêu chuẩn.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error("Error fetching standards:", error);
      toast({
        title: "Lỗi",
        description: "Có lỗi xảy ra khi tải danh sách tiêu chuẩn.",
        variant: "destructive"
      });
    }
  };
  
  // Load standard details when a standard is selected
  const handleStandardSelect = async (value: string) => {
    setSelectedStandardId(value);
    if (!value) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(`/api/standards/${value}`);
      if (response.ok) {
        const data = await response.json();
        if (data.details) {
          setEditorContent(data.details);
        }
      } else {
        toast({
          title: "Lỗi",
          description: "Không thể tải thông tin tiêu chuẩn.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error("Error fetching standard details:", error);
      toast({
        title: "Lỗi",
        description: "Có lỗi xảy ra khi tải thông tin tiêu chuẩn.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Save content to selected standard
  const saveContent = async () => {
    if (!editorRef.current) return;
    
    if (!selectedStandardId) {
      toast({
        title: "Cảnh báo",
        description: "Vui lòng chọn một tiêu chuẩn trước khi lưu.",
        variant: "destructive"
      });
      return;
    }
    
    const content = editorRef.current.getContent();
    setEditorContent(content);
    
    setIsSaving(true);
    try {
      const response = await fetch(`/api/standards/${selectedStandardId}/details`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ detailsHtml: content }),
      });
      
      if (response.ok) {
        toast({
          title: "Thành công",
          description: "Nội dung tiêu chuẩn đã được lưu.",
        });
      } else {
        const errorData = await response.json();
        toast({
          title: "Lỗi",
          description: errorData.message || "Không thể lưu nội dung tiêu chuẩn.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error("Error saving standard details:", error);
      toast({
        title: "Lỗi",
        description: "Có lỗi xảy ra khi lưu nội dung tiêu chuẩn.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">Biên soạn Tiêu chuẩn Sản phẩm</h1>
      
      <Tabs defaultValue="editor">
        <TabsList>
          <TabsTrigger value="editor">Trình soạn thảo</TabsTrigger>
          <TabsTrigger value="preview">Xem trước</TabsTrigger>
        </TabsList>
        
        <TabsContent value="editor">
          <Card>
            <CardHeader>
              <CardTitle>Soạn thảo Tiêu chuẩn</CardTitle>
            </CardHeader>
            <CardContent>
              <Editor
                apiKey="no-api-key"
                onInit={(evt, editor) => editorRef.current = editor}
                initialValue={editorContent}
                init={{
                  height: 700,
                  menubar: true,
                  plugins: [
                    'advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'preview',
                    'anchor', 'searchreplace', 'visualblocks', 'code', 'fullscreen',
                    'insertdatetime', 'media', 'table', 'code', 'help', 'wordcount'
                  ],
                  toolbar: 'undo redo | blocks | ' +
                    'bold italic forecolor | alignleft aligncenter ' +
                    'alignright alignjustify | bullist numlist outdent indent | ' +
                    'removeformat | table | subscript superscript | help',
                  content_style: 'body { font-family:Helvetica,Arial,sans-serif; font-size:14px }',
                  table_default_attributes: {
                    border: '1'
                  },
                  table_default_styles: {
                    width: '100%',
                    borderCollapse: 'collapse'
                  }
                }}
              />
              <div className="mt-4">
                <Button onClick={saveContent}>Lưu tiêu chuẩn</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="preview">
          <Card>
            <CardHeader>
              <CardTitle>Xem trước Tiêu chuẩn</CardTitle>
            </CardHeader>
            <CardContent>
              <div 
                className="border p-4 rounded-md bg-white" 
                dangerouslySetInnerHTML={{ __html: editorContent }}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default StandardEditorDemo;