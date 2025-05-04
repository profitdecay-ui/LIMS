import React, { useState, useRef, useEffect } from 'react';
import TinyMCEEditor from './TinyMCEEditor';
import MathFormula, { processMathInHTML } from './MathFormula';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Input } from './ui/input';
import { Skeleton } from './ui/skeleton';

interface StandardEditorProps {
  standardId?: string;
  onSave?: (data: any) => void;
  readOnly?: boolean;
}

export function StandardEditor({ standardId, onSave, readOnly = false }: StandardEditorProps) {
  const [standard, setStandard] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('requirements');

  // Fetch standard data when ID changes
  useEffect(() => {
    if (standardId) {
      fetchStandard(standardId);
    }
  }, [standardId]);

  const fetchStandard = async (id: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/standards/${id}`);
      if (response.ok) {
        const data = await response.json();
        setStandard(data);
      } else {
        console.error('Failed to fetch standard');
      }
    } catch (error) {
      console.error('Error fetching standard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!standardId || !standard) return;
    
    setSaving(true);
    try {
      // Capture content from both editors and process math formulas
      const requirements = standard.requirements;
      const details = standard.details;
      
      // Process math formulas in content if needed
      const processedRequirements = processMathInHTML(requirements);
      const processedDetails = processMathInHTML(details);
      
      // Update standard data
      const updatedStandard = {
        ...standard,
        requirements: processedRequirements,
        details: processedDetails
      };
      
      // Save to API
      const response = await fetch(`/api/standards/${standardId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedStandard),
      });
      
      if (response.ok) {
        const result = await response.json();
        setStandard(result);
        if (onSave) onSave(result);
        alert('Tiêu chuẩn đã được lưu thành công!');
      } else {
        alert('Lỗi khi lưu tiêu chuẩn!');
      }
    } catch (error) {
      console.error('Error saving standard:', error);
      alert('Có lỗi xảy ra khi lưu tiêu chuẩn!');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-[250px]" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (!standard && standardId) {
    return <div className="p-4 border rounded bg-red-50">Không tìm thấy tiêu chuẩn</div>;
  }

  const renderFields = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
      <div>
        <Label htmlFor="name">Tên tiêu chuẩn</Label>
        <Input 
          id="name" 
          value={standard?.name || ''} 
          readOnly={readOnly} 
          disabled={readOnly}
        />
      </div>
      <div>
        <Label htmlFor="code">Mã tiêu chuẩn</Label>
        <Input 
          id="code" 
          value={standard?.code || ''} 
          readOnly={readOnly} 
          disabled={readOnly}
        />
      </div>
      <div>
        <Label htmlFor="version">Phiên bản</Label>
        <Input 
          id="version" 
          value={standard?.version || ''} 
          readOnly={readOnly} 
          disabled={readOnly}
        />
      </div>
      <div>
        <Label htmlFor="status">Trạng thái</Label>
        <Input 
          id="status" 
          value={standard?.status || ''} 
          readOnly={readOnly} 
          disabled={readOnly}
        />
      </div>
    </div>
  );

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">
        {standardId 
          ? `Tiêu chuẩn: ${standard?.name || ''} (${standard?.code || ''})`
          : 'Tiêu chuẩn mới'}
      </h1>
      
      {renderFields()}
      
      <Tabs 
        defaultValue="requirements" 
        value={activeTab} 
        onValueChange={setActiveTab}
        className="w-full"
      >
        <TabsList className="w-full grid grid-cols-2">
          <TabsTrigger value="requirements">Yêu cầu chất lượng</TabsTrigger>
          <TabsTrigger value="details">Chi tiết cách tiến hành</TabsTrigger>
        </TabsList>
        
        <TabsContent value="requirements">
          <Card>
            <CardHeader>
              <CardTitle>Yêu cầu chất lượng thành phẩm</CardTitle>
            </CardHeader>
            <CardContent>
              <TinyMCEEditor
                value={standard?.requirements || ''}
                onChange={(content: string) => {
                  setStandard({...standard, requirements: content});
                }}
                readOnly={readOnly}
                placeholder="Nhập yêu cầu chất lượng thành phẩm"
                height={500}
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="details">
          <Card>
            <CardHeader>
              <CardTitle>Chi tiết cách tiến hành</CardTitle>
            </CardHeader>
            <CardContent>
              <TinyMCEEditor
                value={standard?.details || ''}
                onChange={(content: string) => {
                  setStandard({...standard, details: content});
                }}
                readOnly={readOnly}
                placeholder="Nhập chi tiết cách tiến hành"
                height={500}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      {!readOnly && (
        <div className="mt-4 flex justify-end">
          <Button 
            onClick={handleSave} 
            disabled={saving || !standardId}
            className="ml-2"
          >
            {saving ? 'Đang lưu...' : 'Lưu tiêu chuẩn'}
          </Button>
        </div>
      )}
    </div>
  );
}