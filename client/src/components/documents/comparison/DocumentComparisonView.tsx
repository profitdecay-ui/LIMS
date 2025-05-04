import React, { useState } from 'react';
import { 
  DocumentComparison, 
  DiffPart,
  DocumentInfo 
} from './types';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { FileText, ChevronRight, Calendar, Clock, ArrowUpDown, Percent, BarChart3, FileDigit } from 'lucide-react';

interface DocumentComparisonViewProps {
  comparison: DocumentComparison;
}

const DocumentComparisonView: React.FC<DocumentComparisonViewProps> = ({ comparison }) => {
  const [activeTab, setActiveTab] = useState('word');
  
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
              Version {doc.version}
            </Badge>
            {!isOlder && (
              <Badge variant="secondary" className="mb-2">
                Latest
              </Badge>
            )}
          </div>
          <CardTitle className="text-lg">{doc.fileName}</CardTitle>
          <CardDescription>
            {(doc.fileSize / 1024).toFixed(2)} KB
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm">
          <div className="flex items-center mb-1">
            <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>Uploaded on {formatDate(doc.uploadedAt)}</span>
          </div>
          <div className="flex items-center">
            <FileDigit className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>Document ID: {doc.id}</span>
          </div>
        </CardContent>
      </Card>
    );
  };
  
  // Render statistics overview
  const renderStats = () => {
    const { characters, words, lines } = comparison.stats;
    const { summary } = comparison;
    
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center">
            <BarChart3 className="h-5 w-5 mr-2" />
            Comparison Statistics
          </CardTitle>
          <CardDescription>
            Overview of changes between document versions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Characters</h4>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Added ({characters.added})</span>
                  <span className="font-medium">{characters.addedPercentage}%</span>
                </div>
                <Progress value={Number(characters.addedPercentage)} className="h-2 bg-muted" />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Removed ({characters.removed})</span>
                  <span className="font-medium">{characters.removedPercentage}%</span>
                </div>
                <Progress value={Number(characters.removedPercentage)} className="h-2 bg-muted" />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Unchanged ({characters.unchanged})</span>
                  <span className="font-medium">{characters.unchangedPercentage}%</span>
                </div>
                <Progress value={Number(characters.unchangedPercentage)} className="h-2 bg-muted" />
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Words</h4>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Added ({words.added})</span>
                  <span className="font-medium">{words.addedPercentage}%</span>
                </div>
                <Progress value={Number(words.addedPercentage)} className="h-2 bg-muted" />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Removed ({words.removed})</span>
                  <span className="font-medium">{words.removedPercentage}%</span>
                </div>
                <Progress value={Number(words.removedPercentage)} className="h-2 bg-muted" />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Unchanged ({words.unchanged})</span>
                  <span className="font-medium">{words.unchangedPercentage}%</span>
                </div>
                <Progress value={Number(words.unchangedPercentage)} className="h-2 bg-muted" />
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Lines</h4>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Added ({lines.added})</span>
                  <span className="font-medium">{lines.addedPercentage}%</span>
                </div>
                <Progress value={Number(lines.addedPercentage)} className="h-2 bg-muted" />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Removed ({lines.removed})</span>
                  <span className="font-medium">{lines.removedPercentage}%</span>
                </div>
                <Progress value={Number(lines.removedPercentage)} className="h-2 bg-muted" />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Unchanged ({lines.unchanged})</span>
                  <span className="font-medium">{lines.unchangedPercentage}%</span>
                </div>
                <Progress value={Number(lines.unchangedPercentage)} className="h-2 bg-muted" />
              </div>
            </div>
          </div>
          
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Summary</TableHead>
                <TableHead className="text-right">Count</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>Lines Added</TableCell>
                <TableCell className="text-right">{summary.addedLines}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Lines Removed</TableCell>
                <TableCell className="text-right">{summary.removedLines}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Total Changed Lines</TableCell>
                <TableCell className="text-right font-medium">{summary.totalChangedLines}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    );
  };
  
  return (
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
            Document Comparison
          </CardTitle>
          <CardDescription>
            See the differences between document versions
          </CardDescription>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-3 w-full max-w-md">
              <TabsTrigger value="char">Characters</TabsTrigger>
              <TabsTrigger value="word">Words</TabsTrigger>
              <TabsTrigger value="line">Lines</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <TabsContent value="char" className="mt-0">
            <div className="border rounded-md p-4 font-mono text-sm whitespace-pre-wrap">
              {comparison.charDiff.map(renderDiffPart)}
            </div>
          </TabsContent>
          
          <TabsContent value="word" className="mt-0">
            <div className="border rounded-md p-4 font-mono text-sm whitespace-pre-wrap">
              {comparison.wordDiff.map(renderDiffPart)}
            </div>
          </TabsContent>
          
          <TabsContent value="line" className="mt-0">
            <div className="border rounded-md p-4 font-mono text-sm whitespace-pre-wrap">
              {comparison.lineDiff.map(renderDiffPart)}
            </div>
          </TabsContent>
        </CardContent>
        <CardFooter className="text-xs text-muted-foreground">
          <div className="flex items-center space-x-4">
            <div className="flex items-center">
              <div className="h-3 w-3 bg-green-100 dark:bg-green-900/30 mr-1 rounded"></div>
              <span>Added</span>
            </div>
            <div className="flex items-center">
              <div className="h-3 w-3 bg-red-100 dark:bg-red-900/30 mr-1 rounded"></div>
              <span>Removed</span>
            </div>
            <div className="flex items-center">
              <div className="h-3 w-3 bg-transparent border border-muted mr-1 rounded"></div>
              <span>Unchanged</span>
            </div>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

export default DocumentComparisonView;