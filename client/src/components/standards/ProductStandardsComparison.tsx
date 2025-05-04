import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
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
  User,
  Layers,
  GitCompare,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

// Types for the component
interface Product {
  id: number;
  code: string;
  name: string;
}

interface Standard {
  id: number;
  code: string;
  name: string;
  version: string;
  productId: number;
  status: string;
  description?: string;
  details?: string;
  requirements?: string;
  effectiveDate?: string;
  expiryDate?: string;
  createdBy: number;
  createdAt: string;
  approvedBy?: number;
  approvedAt?: string;
}

interface User {
  id: number;
  username: string;
  fullName: string;
}

interface ProductStandardsComparisonProps {
  products: Product[];
  standards: Standard[];
  users?: User[];
}

const ProductStandardsComparison: React.FC<ProductStandardsComparisonProps> = ({
  products,
  standards,
  users = [],
}) => {
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [productStandards, setProductStandards] = useState<Standard[]>([]);
  const [selectedStandards, setSelectedStandards] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewTab, setViewTab] = useState<string>('table');
  const [detailView, setDetailView] = useState<Standard | null>(null);
  
  // Filter standards based on selected product
  useEffect(() => {
    if (selectedProductId) {
      const productId = parseInt(selectedProductId);
      const filtered = standards.filter(standard => standard.productId === productId);
      setProductStandards(filtered);
      setSelectedStandards([]);
    } else {
      setProductStandards([]);
      setSelectedStandards([]);
    }
  }, [selectedProductId, standards]);
  
  // Filter product standards based on search term
  const filteredStandards = productStandards.filter((standard) => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    return (
      standard.code.toLowerCase().includes(searchLower) ||
      standard.name.toLowerCase().includes(searchLower) ||
      standard.version.toLowerCase().includes(searchLower) ||
      (standard.description && standard.description.toLowerCase().includes(searchLower))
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
    return productStandards.filter((std) => selectedStandards.includes(std.id));
  };
  
  // Function to highlight differences in text
  const highlightDifferences = (text1: string = '', text2: string = '') => {
    // Simple diff highlighting for demo purposes
    const words1 = text1.split(' ');
    const words2 = text2.split(' ');
    let result = '';
    
    words1.forEach((word, index) => {
      if (words2[index] && word !== words2[index]) {
        result += `<span class="bg-yellow-100 dark:bg-yellow-900">${word}</span> `;
      } else {
        result += word + ' ';
      }
    });
    
    return <div dangerouslySetInnerHTML={{ __html: result }} />;
  };
  
  // Compare requirements between two standards
  const compareRequirements = (std1: Standard, std2: Standard) => {
    // Extract requirements and split into separate items
    const req1 = std1.requirements ? std1.requirements.split('\n').filter(line => line.trim()) : [];
    const req2 = std2.requirements ? std2.requirements.split('\n').filter(line => line.trim()) : [];
    
    // Simple comparison (advanced diff would be better in a real app)
    return {
      std1Only: req1.filter(r => !req2.includes(r)),
      std2Only: req2.filter(r => !req1.includes(r)),
      common: req1.filter(r => req2.includes(r)),
    };
  };
  
  // Helper to get user name by ID
  const getUserName = (userId?: number) => {
    if (!userId) return 'Unknown';
    const user = users.find(u => u.id === userId);
    return user ? (user.fullName || user.username) : 'Unknown';
  };
  
  // Render table comparison view
  const renderTableView = () => {
    if (filteredStandards.length === 0) {
      return (
        <Card>
          <CardContent className="py-10">
            <div className="text-center">
              <Layers className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No Standards Available</h3>
              <p className="text-muted-foreground">
                {selectedProductId 
                  ? "There are no standards for the selected product." 
                  : "Please select a product to view its standards."}
              </p>
            </div>
          </CardContent>
        </Card>
      );
    }
    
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
                  <Checkbox
                    checked={selectedStandards.includes(standard.id)}
                    onCheckedChange={() => toggleStandardSelection(standard.id)}
                    disabled={selectedStandards.length >= 2 && !selectedStandards.includes(standard.id)}
                  />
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
            <GitCompare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">
              Please select two standards to compare
            </h3>
            <p className="text-sm text-muted-foreground">
              Use the checkboxes on each row to select standards for comparison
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
                  <span>Effective: {formatDate(new Date(std1.effectiveDate))}</span>
                </div>
              )}
              <div className="flex items-center text-sm mb-3">
                <User className="h-4 w-4 mr-2 text-muted-foreground" />
                <span>Created by: {getUserName(std1.createdBy)}</span>
              </div>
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
                  <span>Effective: {formatDate(new Date(std2.effectiveDate))}</span>
                </div>
              )}
              <div className="flex items-center text-sm mb-3">
                <User className="h-4 w-4 mr-2 text-muted-foreground" />
                <span>Created by: {getUserName(std2.createdBy)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Requirements comparison */}
        <Card>
          <CardHeader>
            <CardTitle>Requirements Comparison</CardTitle>
            <CardDescription>
              Comparing requirements between different versions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="multiple" className="w-full">
              <AccordionItem value="common">
                <AccordionTrigger className="text-green-600">
                  <div className="flex items-center">
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Common Requirements ({comparedRequirements.common.length})
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  {comparedRequirements.common.length > 0 ? (
                    <ul className="list-disc pl-6 space-y-1">
                      {comparedRequirements.common.map((req, i) => (
                        <li key={i} className="text-sm">{req}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No common requirements found</p>
                  )}
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="std1">
                <AccordionTrigger className="text-blue-600">
                  <div className="flex items-center">
                    <ChevronRight className="h-4 w-4 mr-2" />
                    Only in {std1.code} v{std1.version} ({comparedRequirements.std1Only.length})
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  {comparedRequirements.std1Only.length > 0 ? (
                    <ul className="list-disc pl-6 space-y-1">
                      {comparedRequirements.std1Only.map((req, i) => (
                        <li key={i} className="text-sm">{req}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No unique requirements in this version</p>
                  )}
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="std2">
                <AccordionTrigger className="text-purple-600">
                  <div className="flex items-center">
                    <ChevronRight className="h-4 w-4 mr-2" />
                    Only in {std2.code} v{std2.version} ({comparedRequirements.std2Only.length})
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  {comparedRequirements.std2Only.length > 0 ? (
                    <ul className="list-disc pl-6 space-y-1">
                      {comparedRequirements.std2Only.map((req, i) => (
                        <li key={i} className="text-sm">{req}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No unique requirements in this version</p>
                  )}
                </AccordionContent>
              </AccordionItem>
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
              <FileText className="h-5 w-5 mr-2" />
              {detailView.name}
            </DialogTitle>
            <DialogDescription>
              <span className="text-sm font-medium mt-1 text-muted-foreground">
                Standard {detailView.code}, Version {detailView.version}
              </span>
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
            <div>
              <h3 className="text-lg font-semibold mb-3">Standard Information</h3>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Description</h4>
                  <p className="mt-1">{detailView.description || 'No description available'}</p>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Created By</h4>
                  <div className="flex items-center mt-1">
                    <User className="h-4 w-4 mr-2 text-muted-foreground" />
                    <p>{getUserName(detailView.createdBy)}</p>
                  </div>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Effective Date</h4>
                  <div className="flex items-center mt-1">
                    <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                    <p>{detailView.effectiveDate ? new Date(detailView.effectiveDate).toLocaleDateString() : 'Not set'}</p>
                  </div>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Expiry Date</h4>
                  <div className="flex items-center mt-1">
                    <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                    <p>{detailView.expiryDate ? new Date(detailView.expiryDate).toLocaleDateString() : 'Not set'}</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-3">Requirements</h3>
              
              <div className="border rounded-md p-4 bg-muted/20">
                {detailView.requirements ? (
                  <div className="whitespace-pre-line text-sm">
                    {detailView.requirements}
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">No requirements specified</div>
                )}
              </div>
            </div>
          </div>
          
          <div className="mt-6">
            <h3 className="text-lg font-semibold mb-3">Details</h3>
            
            <div className="border rounded-md p-4 bg-muted/20">
              {detailView.details ? (
                <div className="whitespace-pre-line text-sm">
                  {detailView.details}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">No detailed information available</div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  };
  
  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div className="flex-1">
          <Select
            value={selectedProductId}
            onValueChange={setSelectedProductId}
          >
            <SelectTrigger className="w-full md:w-[300px]">
              <SelectValue placeholder="Select a product" />
            </SelectTrigger>
            <SelectContent>
              {products.map((product) => (
                <SelectItem key={product.id} value={product.id.toString()}>
                  {product.code} - {product.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="relative w-full md:w-[300px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search standards..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            disabled={!selectedProductId}
          />
        </div>
      </div>
      
      {selectedProductId && (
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
        </div>
      )}
      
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

export default ProductStandardsComparison;