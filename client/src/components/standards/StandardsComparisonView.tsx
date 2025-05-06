import React, { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GitCompare } from 'lucide-react';
import { useLocation } from 'wouter';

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
  
  // Find the latest two versions by sorting by createdAt
  const sortedStandards = [...standards].sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
  
  const latestTwo = sortedStandards.slice(0, 2);
  
  // Only show this component if we have at least 2 standards
  if (latestTwo.length < 2) {
    return null;
  }
  
  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="text-lg">
          So sánh phiên bản tiêu chuẩn {productName ? `cho ${productName}` : ''}
        </CardTitle>
        <CardDescription>
          So sánh hai phiên bản tiêu chuẩn gần nhất để thấy những thay đổi
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Đã tìm thấy {standards.length} phiên bản tiêu chuẩn cho sản phẩm này. 
              Nhấn vào nút dưới đây để so sánh phiên bản mới nhất.
            </p>
            <div className="flex justify-center">
              <Button 
                onClick={() => setLocation(`/standards/document-comparison?doc1=${latestTwo[1].id}&doc2=${latestTwo[0].id}`)}
                className="flex items-center"
              >
                <GitCompare className="mr-2 h-4 w-4" />
                So sánh phiên bản mới nhất
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
