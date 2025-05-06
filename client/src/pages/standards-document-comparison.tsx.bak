import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { MainLayout } from '@/components/layout';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, ArrowLeft, FileText, ArrowUpDown, Check, ChevronRight, History, Upload, Download, GitCompare } from 'lucide-react';
import { useLocation, useSearch } from 'wouter';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface DocumentInfo {
  id: number;
  version: string;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
}

interface DiffPart {
  value: string;
  added: boolean;
  removed: boolean;
}

interface DiffStats {
  added: number;
  removed: number;
  unchanged: number;
  total: number;
  addedPercentage: string | number;
  removedPercentage: string | number;
  unchangedPercentage: string | number;
}

interface DocumentComparison {
  document1: DocumentInfo;
  document2: DocumentInfo;
  charDiff: DiffPart[];
  wordDiff: DiffPart[];
  lineDiff: DiffPart[];
  stats: {
    characters: DiffStats;
    words: DiffStats;
    lines: DiffStats;
  };
  summary: {
    addedLines: number;
    removedLines: number;
    totalChangedLines: number;
  };
  status: string;
}

export default function StandardsDocumentComparisonPage() {
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const doc1Id = params.get('doc1');
  const doc2Id = params.get('doc2');
  const isAuto = params.get('auto') === 'true';
  const standardId = params.get('standardId');
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<string>('word');
  const [selectedDoc1, setSelectedDoc1] = useState<string>(doc1Id || '');
  const [selectedDoc2, setSelectedDoc2] = useState<string>(doc2Id || '');
  const [standardCode, setStandardCode] = useState<string>('');
  
  // Fetch all standard documents for the selection interface
  const { data: standardDocuments, isLoading: loadingDocuments } = useQuery({
    queryKey: ['standard-documents', standardId],
    queryFn: async () => {
      const url = standardId 
        ? `/api/standards/${standardId}/documents` 
        : '/api/standards/documents';
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to load documents');
      }
      const data = await response.json();
      if (standardId && data.standard) {
        setStandardCode(data.standard.code);
      }
      return data.documents || [];
    },
  });
  
  const { data: comparison, isLoading, error } = useQuery<DocumentComparison>({
    queryKey: ['comparison', doc1Id, doc2Id],
    queryFn: async () => {
      if (!doc1Id || !doc2Id) {
        throw new Error('Two document IDs are required for comparison');
      }
      
      const response = await fetch(`/api/standards/documents/compare`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ document1Id: doc1Id, document2Id: doc2Id }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to compare documents');
      }
      
      const data = await response.json();
      return data.comparison;
    },
    enabled: !!doc1Id && !!doc2Id,
  });
  
  useEffect(() => {
    if (!doc1Id || !doc2Id) {
      toast({
        title: "Missing Document IDs",
        description: "Please select two documents to compare",
        variant: "destructive",
      });
    }
  }, [doc1Id, doc2Id, toast]);
  
  // Format document date
  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };
  
  // Render a diff part with appropriate styling
  const renderDiffPart = (part: DiffPart, index: number) => {
    let className = '';
    if (part.added) {
      className = 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
    } else if (part.removed) {
      className = 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
    }
    
    return (
      <span key={index} className={className}>
        {part.value}
      </span>
    );
  };
  
  // Render document info card
  const renderDocumentCard = (doc: DocumentInfo, isOlder: boolean) => {
    return (
      <Card className={isOlder ? 'border-muted-foreground/20' : 'border-primary/50'}>
        <CardHeader className="pb-2">
          <div className="flex justify-between items-start">
            <Badge variant={isOlder ? 'outline' : 'default'} className="mb-2">
              Phiên bản {doc.version}
            </Badge>
            {!isOlder && (
              <Badge variant="secondary" className="mb-2">
                Mới nhất
              </Badge>
            )}
          </div>
          <CardTitle className="text-lg">{doc.fileName}</CardTitle>
          <CardDescription>
            Kích thước: {Math.round(doc.fileSize / 1024)} KB
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground">
            Thời gian tải lên: {formatDate(doc.uploadedAt)}
          </div>
        </CardContent>
      </Card>
    );
  };
  
  // Render stats card
  const renderStats = () => {
    if (!comparison) return null;
    
    const { stats, summary } = comparison;
    
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center">
            <History className="h-5 w-5 mr-2" />
            Thống kê thay đổi
          </CardTitle>
          <CardDescription>
            So sánh thay đổi giữa hai phiên bản
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium">Dòng thay đổi</span>
                <span>{stats.lines.addedPercentage}% thay đổi</span>
              </div>
              <div className="flex h-2 overflow-hidden rounded bg-muted">
                <div 
                  className="bg-green-500" 
                  style={{ width: `${stats.lines.addedPercentage}%` }}
                ></div>
                <div 
                  className="bg-red-500" 
                  style={{ width: `${stats.lines.removedPercentage}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>+{stats.lines.added} thêm</span>
                <span>-{stats.lines.removed} xóa</span>
              </div>
            </div>
            
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium">Từ thay đổi</span>
                <span>{stats.words.addedPercentage}% thay đổi</span>
              </div>
              <div className="flex h-2 overflow-hidden rounded bg-muted">
                <div 
                  className="bg-green-500" 
                  style={{ width: `${stats.words.addedPercentage}%` }}
                ></div>
                <div 
                  className="bg-red-500" 
                  style={{ width: `${stats.words.removedPercentage}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>+{stats.words.added} thêm</span>
                <span>-{stats.words.removed} xóa</span>
              </div>
            </div>
          </div>
          
          <Separator className="my-4" />
          
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center">
              <div className="mr-2 h-4 w-4 rounded-full bg-green-500"></div>
              <div>
                <div className="text-sm font-medium">Nội dung thêm vào</div>
                <div className="text-xs text-muted-foreground">{summary.addedLines} dòng</div>
              </div>
            </div>
            <div className="flex items-center">
              <div className="mr-2 h-4 w-4 rounded-full bg-red-500"></div>
              <div>
                <div className="text-sm font-medium">Nội dung bị xóa</div>
                <div className="text-xs text-muted-foreground">{summary.removedLines} dòng</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };
  
  return (
    <MainLayout>
      <Helmet>
        <title>So sánh tài liệu tiêu chuẩn | Hệ thống LIMS</title>
      </Helmet>
      
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <Button 
              variant="ghost" 
              onClick={() => setLocation('/standards')}
              className="mr-2"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Quay lại
            </Button>
            <h1 className="text-2xl font-bold">So sánh phiên bản tài liệu</h1>
          </div>
        </div>
        
        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2">Đang so sánh tài liệu...</span>
          </div>
        ) : error ? (
          <Alert variant="destructive">
            <AlertTitle>Lỗi</AlertTitle>
            <AlertDescription>
              Không thể so sánh tài liệu. Vui lòng thử lại sau.
            </AlertDescription>
          </Alert>
        ) : !comparison ? (
          <Card>
            <CardHeader>
              <CardTitle>{standardCode ? `So sánh phiên bản tiêu chuẩn: ${standardCode}` : 'So sánh phiên bản tài liệu'}</CardTitle>
              <CardDescription>
                Chọn hai phiên bản tài liệu để xem sự khác biệt
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingDocuments ? (
                <div className="flex justify-center items-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="ml-2">Đang tải danh sách tài liệu...</span>
                </div>
              ) : standardDocuments && standardDocuments.length >= 2 ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="doc1">Tài liệu cũ</Label>
                      <Select 
                        value={selectedDoc1} 
                        onValueChange={(value) => {
                          setSelectedDoc1(value);
                        }}
                      >
                        <SelectTrigger id="doc1">
                          <SelectValue placeholder="Chọn tài liệu cũ" />
                        </SelectTrigger>
                        <SelectContent>
                          {standardDocuments
                            .filter(doc => doc.id?.toString() !== selectedDoc2)
                            .map((doc: any) => (
                              <SelectItem key={doc.id} value={doc.id.toString()}>
                                {doc.version} - {doc.file_name} ({formatDate(doc.uploaded_at)})
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="doc2">Tài liệu mới</Label>
                      <Select 
                        value={selectedDoc2} 
                        onValueChange={(value) => {
                          setSelectedDoc2(value);
                        }}
                      >
                        <SelectTrigger id="doc2">
                          <SelectValue placeholder="Chọn tài liệu mới" />
                        </SelectTrigger>
                        <SelectContent>
                          {standardDocuments
                            .filter(doc => doc.id?.toString() !== selectedDoc1)
                            .map((doc: any) => (
                              <SelectItem key={doc.id} value={doc.id.toString()}>
                                {doc.version} - {doc.file_name} ({formatDate(doc.uploaded_at)})
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="flex justify-center mt-6">
                    <Button 
                      disabled={!selectedDoc1 || !selectedDoc2} 
                      onClick={() => {
                        setLocation(`/standards/document-comparison?doc1=${selectedDoc1}&doc2=${selectedDoc2}${standardId ? `&standardId=${standardId}` : ''}`);
                      }}
                    >
                      <GitCompare className="mr-2 h-4 w-4" />
                      So sánh tài liệu
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-medium mb-2">Không đủ tài liệu để so sánh</h3>
                  <p className="text-muted-foreground mb-6">
                    Cần ít nhất 2 tài liệu để thực hiện so sánh. Vui lòng tải lên thêm tài liệu.
                  </p>
                  <Button onClick={() => setLocation(`/standards/upload-document${standardId ? `?standardId=${standardId}` : ''}`)}>
                    <Upload className="mr-2 h-4 w-4" />
                    Tải lên tài liệu
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Document info cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderDocumentCard(comparison.document1, true)}
              <div className="hidden md:flex items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                  <ArrowUpDown className="h-6 w-6 text-muted-foreground" />
                </div>
              </div>
              {renderDocumentCard(comparison.document2, false)}
            </div>
            
            {/* Stats overview */}
            {renderStats()}
            
            {/* Diff visualization */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  So sánh nội dung
                </CardTitle>
                <CardDescription>
                  Xem sự khác biệt giữa các phiên bản tài liệu
                </CardDescription>
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabsList className="grid grid-cols-3 w-full max-w-md">
                    <TabsTrigger value="char">Ký tự</TabsTrigger>
                    <TabsTrigger value="word">Từ</TabsTrigger>
                    <TabsTrigger value="line">Dòng</TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardHeader>
              <CardContent>
                <div className="border rounded-md p-4 bg-muted/30 overflow-x-auto">
                  <pre className="text-sm font-mono whitespace-pre-wrap">
                    <TabsContent value="char" className="mt-0 p-0">
                      {comparison.charDiff.map(renderDiffPart)}
                    </TabsContent>
                    <TabsContent value="word" className="mt-0 p-0">
                      {comparison.wordDiff.map(renderDiffPart)}
                    </TabsContent>
                    <TabsContent value="line" className="mt-0 p-0">
                      {comparison.lineDiff.map(renderDiffPart)}
                    </TabsContent>
                  </pre>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <div className="text-sm text-muted-foreground">
                  <span className="inline-block w-3 h-3 bg-green-100 dark:bg-green-900/30 mr-1"></span>
                  Thêm vào
                  <span className="inline-block w-3 h-3 bg-red-100 dark:bg-red-900/30 mr-1 ml-4"></span>
                  Xóa đi
                </div>
                <div className="text-sm text-muted-foreground">
                  Tổng số thay đổi: {comparison.summary.totalChangedLines}
                </div>
              </CardFooter>
            </Card>
            
            <div className="flex justify-end">
              <Button 
                variant="default" 
                onClick={() => window.print()} 
                className="mr-2"
              >
                In báo cáo so sánh
              </Button>
              <Button variant="outline" onClick={() => setLocation('/standards')}>
                Quay lại danh sách
              </Button>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}