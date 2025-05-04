import React, { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code,
  FileText,
  Filter,
  History,
  Search,
  XCircle,
} from 'lucide-react';

// Define interface for Standards
interface Standard {
  id: number;
  code: string;
  name: string;
  version: string;
  status: string;
  createdAt: string;
  details?: string;
  requirements?: string;
  effectiveDate?: string;
  expiryDate?: string;
  description?: string;
}

// Props interface
interface StandardsComparisonViewProps {
  standards: Standard[];
}

export const StandardsComparisonView: React.FC<StandardsComparisonViewProps> = ({
  standards,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStandards, setSelectedStandards] = useState<number[]>([]);
  const [viewTab, setViewTab] = useState<string>('table');
  const [detailView, setDetailView] = useState<Standard | null>(null);
  
  // Filter standards based on search term
  const filteredStandards = standards.filter((standard) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      standard.code.toLowerCase().includes(searchLower) ||
      standard.name.toLowerCase().includes(searchLower) ||
      standard.version.toLowerCase().includes(searchLower) ||
      (standard.details && standard.details.toLowerCase().includes(searchLower))
    );
  });
  
  // Toggle selection of a standard
  const toggleStandardSelection = (id: number) => {
    if (selectedStandards.includes(id)) {
      setSelectedStandards(selectedStandards.filter((stdId) => stdId !== id));
    } else if (selectedStandards.length < 2) {
      setSelectedStandards([...selectedStandards, id]);
    }
  };
  
  // Get only the selected standards
  const getSelectedStandards = () => {
    return standards.filter((std) => selectedStandards.includes(std.id));
  };
  
  // Function to highlight differences in text
  const highlightDifferences = (text1: string = '', text2: string = '') => {
    // Simple diff highlighting for demo purposes
    const words1 = text1.split(' ');
    const words2 = text2.split(' ');
    
    return words1.map((word, index) => {
      const isChanged = words2[index] !== word;
      return (
        <span
          key={index}
          className={isChanged ? 'bg-yellow-100 dark:bg-yellow-900' : ''}
        >
          {word}{' '}
        </span>
      );
    });
  };
  
  // Parse requirements into an array of key-value pairs
  const parseRequirements = (reqString: string = '') => {
    try {
      return JSON.parse(reqString);
    } catch {
      // If not valid JSON, return as a single item
      return [{
        parameter: 'Requirements',
        criteria: reqString,
      }];
    }
  };
  
  // Compare requirements between two standards
  const compareRequirements = (std1: Standard, std2: Standard) => {
    const reqs1 = parseRequirements(std1.requirements);
    const reqs2 = parseRequirements(std2.requirements);
    
    // Create a mapping of parameters for easy comparison
    const allParameters = new Set<string>();
    reqs1.forEach((req: any) => allParameters.add(req.parameter));
    reqs2.forEach((req: any) => allParameters.add(req.parameter));
    
    return Array.from(allParameters).map((param) => {
      const req1 = reqs1.find((r: any) => r.parameter === param);
      const req2 = reqs2.find((r: any) => r.parameter === param);
      
      return {
        parameter: param,
        criteria1: req1?.criteria || 'Not specified',
        criteria2: req2?.criteria || 'Not specified',
        isChanged: req1?.criteria !== req2?.criteria,
      };
    });
  };
  
  // Render table comparison view
  const renderTableView = () => {
    return (
      <div className="overflow-x-auto">
        <Table className="min-w-max">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Select</TableHead>
              <TableHead>Standard Code</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Version</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredStandards.map((standard) => (
              <TableRow key={standard.id}>
                <TableCell>
                  <Button
                    variant={selectedStandards.includes(standard.id) ? "default" : "outline"}
                    size="sm"
                    onClick={() => toggleStandardSelection(standard.id)}
                    disabled={
                      selectedStandards.length >= 2 &&
                      !selectedStandards.includes(standard.id)
                    }
                  >
                    {selectedStandards.includes(standard.id) ? 
                      <CheckCircle2 className="h-4 w-4" /> :
                      <ChevronRight className="h-4 w-4" />
                    }
                  </Button>
                </TableCell>
                <TableCell className="font-medium">{standard.code}</TableCell>
                <TableCell>{standard.name}</TableCell>
                <TableCell>{standard.version}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      standard.status === 'active'
                        ? 'default'
                        : standard.status === 'draft'
                        ? 'secondary'
                        : 'outline'
                    }
                  >
                    {standard.status}
                  </Badge>
                </TableCell>
                <TableCell>{new Date(standard.createdAt).toLocaleDateString()}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDetailView(standard)}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {filteredStandards.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  No standards found matching your search.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    );
  };
  
  // Render comparison view
  const renderComparisonView = () => {
    const selected = getSelectedStandards();
    
    if (selected.length !== 2) {
      return (
        <div className="flex items-center justify-center h-[300px] border rounded-md">
          <div className="text-center">
            <History className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">
              Please select two standards to compare
            </h3>
            <p className="text-sm text-muted-foreground">
              Use the checkbox on each row to select standards for comparison
            </p>
          </div>
        </div>
      );
    }
    
    const [std1, std2] = selected;
    const comparedRequirements = compareRequirements(std1, std2);
    
    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row gap-4">
          <Card className="flex-1">
            <CardHeader className="pb-2">
              <Badge variant="outline" className="w-fit mb-1">{std1.version}</Badge>
              <CardTitle className="flex items-center">
                <Code className="h-4 w-4 mr-2" />
                {std1.code}
              </CardTitle>
              <CardDescription>{std1.name}</CardDescription>
            </CardHeader>
            <CardContent>
              {std1.effectiveDate && (
                <div className="flex items-center text-sm mb-1">
                  <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                  Effective: {new Date(std1.effectiveDate).toLocaleDateString()}
                </div>
              )}
              {std1.description && (
                <p className="text-sm mt-2">{std1.description}</p>
              )}
            </CardContent>
          </Card>
          
          <Card className="flex-1">
            <CardHeader className="pb-2">
              <Badge variant="outline" className="w-fit mb-1">{std2.version}</Badge>
              <CardTitle className="flex items-center">
                <Code className="h-4 w-4 mr-2" />
                {std2.code}
              </CardTitle>
              <CardDescription>{std2.name}</CardDescription>
            </CardHeader>
            <CardContent>
              {std2.effectiveDate && (
                <div className="flex items-center text-sm mb-1">
                  <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                  Effective: {new Date(std2.effectiveDate).toLocaleDateString()}
                </div>
              )}
              {std2.description && (
                <p className="text-sm mt-2">{std2.description}</p>
              )}
            </CardContent>
          </Card>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Requirements Comparison</CardTitle>
            <CardDescription>
              Comparing requirements between {std1.code} v{std1.version} and {std2.code} v{std2.version}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {comparedRequirements.map((req, index) => (
                <AccordionItem 
                  key={index} 
                  value={`item-${index}`}
                  className={req.isChanged ? "border-yellow-300 dark:border-yellow-800" : ""}
                >
                  <AccordionTrigger>
                    <div className="flex items-center">
                      {req.parameter}
                      {req.isChanged && (
                        <Badge variant="outline" className="ml-2 bg-yellow-100 dark:bg-yellow-900">
                          Changed
                        </Badge>
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className={req.isChanged ? "bg-yellow-50 dark:bg-yellow-950 p-2 rounded" : "p-2"}>
                        <p className="text-sm font-medium mb-1">{std1.code} v{std1.version}:</p>
                        <p>{req.criteria1}</p>
                      </div>
                      <div className={req.isChanged ? "bg-yellow-50 dark:bg-yellow-950 p-2 rounded" : "p-2"}>
                        <p className="text-sm font-medium mb-1">{std2.code} v{std2.version}:</p>
                        <p>{req.criteria2}</p>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
        
        {/* Detail text comparison */}
        <Card>
          <CardHeader>
            <CardTitle>Details Comparison</CardTitle>
            <CardDescription>
              Comparing detailed text between the two standards
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3 border rounded">
                <h4 className="text-sm font-medium mb-2">{std1.code} v{std1.version}</h4>
                <div className="text-sm">
                  {highlightDifferences(std1.details, std2.details)}
                </div>
              </div>
              <div className="p-3 border rounded">
                <h4 className="text-sm font-medium mb-2">{std2.code} v{std2.version}</h4>
                <div className="text-sm">
                  {highlightDifferences(std2.details, std1.details)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };
  
  // Render standard detail view dialog
  const renderDetailView = () => {
    if (!detailView) return null;
    
    return (
      <Dialog open={!!detailView} onOpenChange={() => setDetailView(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <BookOpen className="h-5 w-5 mr-2" />
              {detailView.code} - {detailView.name} ({detailView.version})
            </DialogTitle>
            <DialogDescription>
              Created on {new Date(detailView.createdAt).toLocaleDateString()}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">
                <Clock className="h-3 w-3 mr-1" />
                {detailView.status}
              </Badge>
              {detailView.effectiveDate && (
                <Badge variant="outline">
                  <Calendar className="h-3 w-3 mr-1" />
                  Effective: {new Date(detailView.effectiveDate).toLocaleDateString()}
                </Badge>
              )}
              {detailView.expiryDate && (
                <Badge variant="outline">
                  <Calendar className="h-3 w-3 mr-1" />
                  Expires: {new Date(detailView.expiryDate).toLocaleDateString()}
                </Badge>
              )}
            </div>
            
            {detailView.description && (
              <div>
                <h3 className="text-md font-medium mb-1">Description</h3>
                <p className="text-sm">{detailView.description}</p>
              </div>
            )}
            
            {detailView.requirements && (
              <div>
                <h3 className="text-md font-medium mb-2">Requirements</h3>
                <div className="border rounded">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Parameter</TableHead>
                        <TableHead>Criteria</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parseRequirements(detailView.requirements).map((req: any, idx: number) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{req.parameter}</TableCell>
                          <TableCell>{req.criteria}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
            
            {detailView.details && (
              <div>
                <h3 className="text-md font-medium mb-1">Details</h3>
                <div className="text-sm border rounded-md p-3 whitespace-pre-wrap">
                  {detailView.details}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  };
  
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search standards..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex flex-wrap gap-2">
          <Tabs value={viewTab} onValueChange={setViewTab}>
            <TabsList>
              <TabsTrigger value="table">Table View</TabsTrigger>
              <TabsTrigger 
                value="comparison"
                disabled={getSelectedStandards().length !== 2}
              >
                Comparison
              </TabsTrigger>
            </TabsList>
          </Tabs>
          
          <Button variant="outline" size="sm">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
        </div>
      </div>
      
      <div>
        <TabsContent value="table" className="mt-0">
          {renderTableView()}
        </TabsContent>
        
        <TabsContent value="comparison" className="mt-0">
          {renderComparisonView()}
        </TabsContent>
      </div>
      
      {/* Standard Detail View */}
      {renderDetailView()}
    </div>
  );
};

export default StandardsComparisonView;