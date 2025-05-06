import React, { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { GitCompare, Eye, Download, History, Calendar, Info } from 'lucide-react';
import { useLocation } from 'wouter';
import { formatDate } from '@/lib/utils';

interface Standard {
  id: number;
  code: string;
  name: string;
  version: string;
  status: string;
  createdAt: string;
}

interface StandardsComparisonViewProps {
  standards: Standard[];
  productName?: string;
}

export default function StandardsComparisonView({ standards, productName }: StandardsComparisonViewProps) {
  const [_, setLocation] = useLocation();
  const [selectedTab, setSelectedTab] = useState<string>('versions');
  
  // Find the latest two versions by sorting by createdAt
  const sortedStandards = [...standards].sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
  
  // Only show this component if we have at least 2 standards
  if (standards.length < 2) {
    return null;
  }
  
  return (
    <Card className="mt-6">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-center">
          <CardTitle className="text-lg">
            Quản lý tiêu chuẩn {productName || ''}
          </CardTitle>
          <Button 
            variant="outline"
            size="sm"
            onClick={() => setLocation('/standards/upload-document')}
          >
            Tải lên phiên bản mới
          </Button>
        </div>
        <CardDescription>
          Quản lý và so sánh các phiên bản tiêu chuẩn
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col md:flex-row gap-6 mb-6">
          <div className="w-full md:w-1/3">
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Thông tin tiêu chuẩn</h3>
              <div className="text-sm text-muted-foreground">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline">{sortedStandards[0].code}</Badge>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <Info className="h-4 w-4" />
                  <span>Trạng thái: {sortedStandards[0].status}</span>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-4 w-4" />
                  <span>Phiên bản mới nhất: {sortedStandards[0].version}</span>
                </div>
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4" />
                  <span>Cập nhật: {formatDate(new Date(sortedStandards[0].createdAt))}</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="w-full md:w-2/3">
            <h3 className="text-lg font-semibold mb-3">Phiên bản tài liệu</h3>
            <div className="space-y-3">
              {sortedStandards.map((standard, index) => (
                <div 
                  key={standard.id} 
                  className="flex justify-between items-center p-3 border rounded-md hover:bg-muted/50"
                >
                  <div>
                    <div className="font-medium">Phiên bản {standard.version}</div>
                    <div className="text-sm text-muted-foreground">
                      {formatDate(new Date(standard.createdAt))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setLocation(`/standards/${standard.id}`)}>
                      <Eye className="h-4 w-4 mr-1" /> Xem
                    </Button>
                    {index > 0 && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => setLocation(`/standards/document-comparison?doc1=${standard.id}&doc2=${sortedStandards[0].id}`)}
                      >
                        <GitCompare className="h-4 w-4 mr-1" /> So sánh
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <Tabs defaultValue="versions" value={selectedTab} onValueChange={setSelectedTab} className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="versions">Tất cả phiên bản</TabsTrigger>
            <TabsTrigger value="compare">So sánh phiên bản mới nhất</TabsTrigger>
          </TabsList>
          
          <TabsContent value="versions" className="space-y-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-3">
                Đã tìm thấy {standards.length} phiên bản tiêu chuẩn cho sản phẩm này.
              </p>
              <Button 
                onClick={() => setSelectedTab('compare')}
                className="inline-flex items-center"
              >
                <GitCompare className="mr-2 h-4 w-4" />
                So sánh 2 phiên bản gần nhất
              </Button>
            </div>
          </TabsContent>
          
          <TabsContent value="compare" className="space-y-4">
            {sortedStandards.length >= 2 ? (
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-3">
                  So sánh phiên bản {sortedStandards[0].version} với phiên bản {sortedStandards[1].version}
                </p>
                <Button 
                  onClick={() => setLocation(`/standards/document-comparison?doc1=${sortedStandards[1].id}&doc2=${sortedStandards[0].id}`)}
                  className="inline-flex items-center"
                >
                  <GitCompare className="mr-2 h-4 w-4" />
                  Xem phân tích chi tiết
                </Button>
              </div>
            ) : (
              <p className="text-center text-muted-foreground">
                Cần có ít nhất 2 phiên bản để so sánh.
              </p>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
