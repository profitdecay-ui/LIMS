import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { MainLayout } from '@/components/layout';
import DocumentProcessor from '@/components/documents/DocumentProcessor';
import { ExtractedInfo } from '@/utils/documentExtraction';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCaption,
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
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';
import {
  AlertTriangle,
  ArrowRight,
  Book,
  CheckCircle2,
  ChevronRight,
  Clipboard,
  ClipboardCheck,
  Download,
  FileText,
  FilePlus2,
  Filter,
  List,
  Loader2,
  LucideBookMarked,
  PlusCircle,
  RotateCcw,
  Save,
  Search,
  Upload,
  Waves,
  X,
} from 'lucide-react';

// Define the form schema
const standardFormSchema = z.object({
  productId: z.string().min(1, { message: 'Product is required' }),
  batchNumber: z.string().min(1, { message: 'Batch number is required' }),
  code: z.string().min(1, { message: 'Standard code is required' }),
  name: z.string().min(1, { message: 'Standard name is required' }),
  version: z.string().min(1, { message: 'Version is required' }),
  effectiveDate: z.string().optional(),
  expiryDate: z.string().optional(),
  status: z.string().default('draft'),
  description: z.string().optional(),
});

type StandardFormValues = z.infer<typeof standardFormSchema>;

// Define interfaces for our data
interface Product {
  id: number;
  code: string;
  name: string;
  status: string;
}

interface Batch {
  id: number;
  productId: number;
  batchNumber: string;
  manufactureDate: string;
  status: string;
}

interface Standard {
  id: number;
  code: string;
  name: string;
  version: string;
  productId?: number;
  status: string;
  createdAt: string;
  details?: string;
  requirements?: string;
  effectiveDate?: string;
  expiryDate?: string;
  description?: string;
}

interface TestMethod {
  id: number;
  code: string;
  name: string;
  description?: string;
  standardId: number;
}

const StandardsEnhancedManagementPage: React.FC = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<string>('create');
  const [documentDialogOpen, setDocumentDialogOpen] = useState<boolean>(false);
  const [extractedInfo, setExtractedInfo] = useState<ExtractedInfo | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [selectedStandard, setSelectedStandard] = useState<Standard | null>(null);
  const [requirementsText, setRequirementsText] = useState<string>('');
  const [detailsText, setDetailsText] = useState<string>('');
  const [requestedDocumentUpload, setRequestedDocumentUpload] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  
  // Initialize react-hook-form
  const form = useForm<StandardFormValues>({
    resolver: zodResolver(standardFormSchema),
    defaultValues: {
      productId: '',
      batchNumber: '',
      code: '',
      name: '',
      version: '1.0',
      status: 'draft',
      description: '',
    },
  });
  
  // Query for products
  const { 
    data: products, 
    isLoading: productsLoading 
  } = useQuery({
    queryKey: ['/api/products'],
    queryFn: async () => {
      const response = await fetch('/api/products');
      if (!response.ok) throw new Error('Failed to fetch products');
      return response.json();
    }
  });
  
  // Query for batches (dependent on selected product)
  const { 
    data: batches, 
    isLoading: batchesLoading 
  } = useQuery({
    queryKey: ['/api/batches', selectedProduct],
    queryFn: async () => {
      if (!selectedProduct) return [];
      const response = await fetch(`/api/products/${selectedProduct}/batches`);
      if (!response.ok) throw new Error('Failed to fetch batches');
      return response.json();
    },
    enabled: !!selectedProduct,
  });
  
  // Query for standards
  const { 
    data: standards,
    isLoading: standardsLoading,
    refetch: refetchStandards
  } = useQuery({
    queryKey: ['/api/standards'],
    queryFn: async () => {
      const response = await fetch('/api/standards');
      if (!response.ok) throw new Error('Failed to fetch standards');
      return response.json();
    }
  });
  
  // Mutation for creating a standard
  const createStandardMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/standards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create standard');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Standard created',
        description: 'The standard has been created successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/standards'] });
      form.reset();
      setRequirementsText('');
      setDetailsText('');
      setExtractedInfo(null);
      
      // Switch to list tab after creation
      setActiveTab('list');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error creating standard',
        description: error.message,
        variant: 'destructive',
      });
    }
  });
  
  // Handle extracted data from document
  const handleExtractedData = (data: ExtractedInfo) => {
    setExtractedInfo(data);
    setDocumentDialogOpen(false);
    
    // Auto-fill form fields if possible
    if (data.standards && data.standards.length > 0) {
      const firstStandard = data.standards[0];
      
      // Try to extract code and version from standard code (e.g., "USP-NF 43" -> code: "USP-NF", version: "43")
      const codeMatch = firstStandard.code.match(/^([A-Za-z\-]+)\s?(\d+\.?\d*)?$/);
      if (codeMatch) {
        form.setValue('code', codeMatch[1], { shouldValidate: true });
        if (codeMatch[2]) {
          form.setValue('version', codeMatch[2], { shouldValidate: true });
        }
      } else {
        form.setValue('code', firstStandard.code, { shouldValidate: true });
      }
      
      // Set name field if we have context
      if (firstStandard.context) {
        // Clean up the context to create a more suitable name
        const cleanedContext = firstStandard.context
          .replace(/["']/g, '')  // Remove quotes
          .replace(/\s{2,}/g, ' ')  // Replace multiple spaces with a single space
          .trim();
        
        form.setValue('name', cleanedContext.substring(0, 100), { shouldValidate: true });
      }
    }
    
    // Convert extracted requirements to a structured format
    if (data.requirements && data.requirements.length > 0) {
      const formattedRequirements = data.requirements.map(req => ({
        parameter: 'Parameter',
        criteria: req.text,
        importance: 'major'
      }));
      
      setRequirementsText(JSON.stringify(formattedRequirements, null, 2));
    }
    
    // Set details text from extracted text content if available
    if (data.textContent) {
      setDetailsText(data.textContent);
    } else if (data.requirements && data.requirements.length > 0) {
      // If no specific text content, use the concatenated requirements
      const contextTexts = data.requirements
        .filter(req => req.context)
        .map(req => req.context)
        .join('\n\n');
      
      setDetailsText(contextTexts || 'Extracted from document');
    }
    
    toast({
      title: 'Document processed',
      description: 'The document data has been extracted and form fields are auto-filled where possible.',
    });
  };
  
  // Handle form submission
  const onSubmit = (values: StandardFormValues) => {
    // Build the complete standard data
    const standardData = {
      ...values,
      productId: parseInt(values.productId, 10),
      requirements: requirementsText || '[]',
      details: detailsText || '',
    };
    
    // Submit the form
    createStandardMutation.mutate(standardData);
  };
  
  // Handle product selection
  const handleProductChange = (value: string) => {
    setSelectedProduct(value);
    form.setValue('productId', value, { shouldValidate: true });
  };
  
  // Handle standard selection
  const handleStandardSelect = (standard: Standard) => {
    setSelectedStandard(standard);
    
    // Fetch additional details for the selected standard
    fetch(`/api/standards/${standard.id}`)
      .then(response => {
        if (!response.ok) throw new Error('Failed to fetch standard details');
        return response.json();
      })
      .then(data => {
        setSelectedStandard(data);
      })
      .catch(error => {
        toast({
          title: 'Error fetching standard details',
          description: error.message,
          variant: 'destructive',
        });
      });
  };
  
  // Filter standards based on search and status
  const filteredStandards = standards ? standards.filter((standard: Standard) => {
    // Filter by search query
    const matchesSearch = searchQuery === '' || 
      standard.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      standard.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Filter by status
    const matchesStatus = filterStatus === 'all' || standard.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  }) : [];
  
  // Reset form
  const resetForm = () => {
    form.reset();
    setRequirementsText('');
    setDetailsText('');
    setExtractedInfo(null);
    setSelectedProduct(null);
  };
  
  // Process document button
  const handleProcessDocument = () => {
    // Check if product and batch are selected
    if (!form.getValues('productId') || !form.getValues('batchNumber')) {
      toast({
        title: 'Required fields missing',
        description: 'Please select a product and batch number before uploading a document.',
        variant: 'destructive',
      });
      return;
    }
    
    setRequestedDocumentUpload(true);
    setDocumentDialogOpen(true);
  };
  
  return (
    <MainLayout>
      <div className="container px-4 py-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Standards Management</h1>
            <p className="text-muted-foreground">
              Create, view, and manage quality standards for pharmaceutical products
            </p>
          </div>
          
          <div className="flex space-x-2 mt-4 md:mt-0">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList>
                <TabsTrigger value="create">
                  <FilePlus2 className="h-4 w-4 mr-2" />
                  Create
                </TabsTrigger>
                <TabsTrigger value="list">
                  <List className="h-4 w-4 mr-2" />
                  View All
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>
        
        <TabsContent value="create" className="space-y-6 mt-0">
          <Card>
            <CardHeader>
              <CardTitle>Create New Standard</CardTitle>
              <CardDescription>
                Create a new standard specification for a product and batch
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="productId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Product <span className="text-destructive">*</span></FormLabel>
                            <Select 
                              onValueChange={(value) => handleProductChange(value)} 
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select product" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {productsLoading ? (
                                  <div className="flex items-center justify-center p-4">
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    Loading products...
                                  </div>
                                ) : products && products.length > 0 ? (
                                  products.map((product: Product) => (
                                    <SelectItem 
                                      key={product.id} 
                                      value={product.id.toString()}
                                    >
                                      {product.code} - {product.name}
                                    </SelectItem>
                                  ))
                                ) : (
                                  <div className="p-2 text-center text-muted-foreground">
                                    No products available
                                  </div>
                                )}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="batchNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Batch Number <span className="text-destructive">*</span></FormLabel>
                            <Select 
                              onValueChange={field.onChange} 
                              defaultValue={field.value}
                              disabled={!selectedProduct}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder={
                                    selectedProduct 
                                      ? batchesLoading 
                                        ? "Loading batches..." 
                                        : "Select batch" 
                                      : "Select product first"
                                  } />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {batchesLoading ? (
                                  <div className="flex items-center justify-center p-4">
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    Loading batches...
                                  </div>
                                ) : batches && batches.length > 0 ? (
                                  batches.map((batch: Batch) => (
                                    <SelectItem 
                                      key={batch.id} 
                                      value={batch.batchNumber}
                                    >
                                      {batch.batchNumber}
                                    </SelectItem>
                                  ))
                                ) : (
                                  <div className="p-2 text-center text-muted-foreground">
                                    No batches available for this product
                                  </div>
                                )}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <div className="flex justify-center my-4">
                        <Button 
                          type="button" 
                          onClick={handleProcessDocument}
                          disabled={!form.getValues('productId') || !form.getValues('batchNumber')}
                          className="w-full"
                        >
                          <Upload className="h-4 w-4 mr-2" />
                          Upload & Process Document
                        </Button>
                      </div>
                      
                      <FormField
                        control={form.control}
                        name="code"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Standard Code <span className="text-destructive">*</span></FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="e.g., USP-NF" />
                            </FormControl>
                            <FormDescription>
                              The unique identifier for this standard
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Standard Name <span className="text-destructive">*</span></FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="e.g., Acetaminophen Monograph" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="version"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Version <span className="text-destructive">*</span></FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="e.g., 1.0" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="status"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Status</FormLabel>
                              <Select 
                                onValueChange={field.onChange} 
                                defaultValue={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select status" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="draft">Draft</SelectItem>
                                  <SelectItem value="review">Under Review</SelectItem>
                                  <SelectItem value="active">Active</SelectItem>
                                  <SelectItem value="retired">Retired</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="effectiveDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Effective Date</FormLabel>
                              <FormControl>
                                <Input type="date" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="expiryDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Expiry Date</FormLabel>
                              <FormControl>
                                <Input type="date" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                              <Textarea 
                                {...field} 
                                placeholder="Enter a brief description of the standard"
                                rows={3}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <div>
                        <Label htmlFor="requirements">Requirements</Label>
                        <div className="mt-1 mb-1 text-sm text-muted-foreground">
                          Define the requirements for this standard in JSON format
                        </div>
                        <Textarea 
                          id="requirements"
                          value={requirementsText}
                          onChange={(e) => setRequirementsText(e.target.value)}
                          placeholder={`[
  {
    "parameter": "Assay",
    "criteria": "98.0% - 102.0%",
    "importance": "critical"
  }
]`}
                          rows={8}
                          className="font-mono text-sm"
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="details">Detailed Content</Label>
                        <div className="mt-1 mb-1 text-sm text-muted-foreground">
                          Provide detailed information about the standard
                        </div>
                        <Textarea 
                          id="details"
                          value={detailsText}
                          onChange={(e) => setDetailsText(e.target.value)}
                          placeholder="Enter detailed information about the standard, including testing methods, acceptance criteria, etc."
                          rows={10}
                        />
                      </div>
                      
                      {extractedInfo && (
                        <Alert className="mt-4">
                          <CheckCircle2 className="h-4 w-4" />
                          <AlertTitle>Document Processed</AlertTitle>
                          <AlertDescription>
                            Document data has been extracted and relevant fields have been populated.
                            {extractedInfo.chemicals.length > 0 && (
                              <div className="mt-2">
                                <span className="font-medium">Chemicals detected:</span> {extractedInfo.chemicals.length}
                              </div>
                            )}
                            {extractedInfo.standards.length > 0 && (
                              <div>
                                <span className="font-medium">Standards referenced:</span> {extractedInfo.standards.length}
                              </div>
                            )}
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-2">
                    <Button type="button" variant="outline" onClick={resetForm}>
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Reset
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createStandardMutation.isPending}
                    >
                      {createStandardMutation.isPending && (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      )}
                      Create Standard
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="list" className="space-y-6 mt-0">
          <Card>
            <CardHeader>
              <div className="flex flex-col md:flex-row justify-between">
                <div>
                  <CardTitle>Standards List</CardTitle>
                  <CardDescription>
                    View and manage all standards
                  </CardDescription>
                </div>
                <div className="flex space-x-2 mt-4 md:mt-0">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search standards..."
                      className="pl-8 w-[200px] md:w-[300px]"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <Select 
                    value={filterStatus} 
                    onValueChange={(value) => setFilterStatus(value)}
                  >
                    <SelectTrigger className="w-[130px]">
                      <Filter className="h-4 w-4 mr-2" />
                      <SelectValue placeholder="Filter" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Standards</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="review">Under Review</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="retired">Retired</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Button variant="outline" onClick={() => refetchStandards()}>
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {standardsLoading ? (
                <div className="flex justify-center items-center py-10">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : standards && standards.length > 0 ? (
                <div>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Code</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Version</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Effective Date</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredStandards.map((standard: Standard) => (
                          <TableRow key={standard.id}>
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
                                    : standard.status === 'review'
                                    ? 'outline'
                                    : 'destructive'
                                }
                              >
                                {standard.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {standard.effectiveDate 
                                ? new Date(standard.effectiveDate).toLocaleDateString()
                                : '-'}
                            </TableCell>
                            <TableCell>
                              {new Date(standard.createdAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleStandardSelect(standard)}
                              >
                                <ChevronRight className="h-4 w-4 mr-1" />
                                View
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  
                  {filteredStandards.length === 0 && (
                    <div className="py-4 text-center text-muted-foreground">
                      No standards match your search criteria
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10">
                  <LucideBookMarked className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-1">No Standards Found</h3>
                  <p className="text-muted-foreground text-center max-w-md mb-4">
                    There are no standards defined in the system yet. Create your first standard to get started.
                  </p>
                  <Button onClick={() => setActiveTab('create')}>
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Create Standard
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
          
          {selectedStandard && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center">
                      <Badge variant="outline" className="mr-2">
                        {selectedStandard.version}
                      </Badge>
                      <CardTitle>{selectedStandard.code} - {selectedStandard.name}</CardTitle>
                    </div>
                    <CardDescription>
                      Created on {new Date(selectedStandard.createdAt).toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setSelectedStandard(null)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h3 className="text-sm font-medium mb-1">Status</h3>
                    <Badge
                      variant={
                        selectedStandard.status === 'active'
                          ? 'default'
                          : selectedStandard.status === 'draft'
                          ? 'secondary'
                          : selectedStandard.status === 'review'
                          ? 'outline'
                          : 'destructive'
                      }
                    >
                      {selectedStandard.status}
                    </Badge>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium mb-1">Product</h3>
                    <p className="text-sm">
                      {selectedStandard.productId 
                        ? products?.find((p: Product) => p.id === selectedStandard.productId)?.name || 
                          `Product ID: ${selectedStandard.productId}`
                        : 'Not associated with a product'}
                    </p>
                  </div>
                  
                  {selectedStandard.effectiveDate && (
                    <div>
                      <h3 className="text-sm font-medium mb-1">Effective Date</h3>
                      <p className="text-sm">
                        {new Date(selectedStandard.effectiveDate).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                  
                  {selectedStandard.expiryDate && (
                    <div>
                      <h3 className="text-sm font-medium mb-1">Expiry Date</h3>
                      <p className="text-sm">
                        {new Date(selectedStandard.expiryDate).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                </div>
                
                {selectedStandard.description && (
                  <div>
                    <h3 className="text-sm font-medium mb-1">Description</h3>
                    <p className="text-sm">{selectedStandard.description}</p>
                  </div>
                )}
                
                <Separator />
                
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="requirements">
                    <AccordionTrigger>
                      <div className="flex items-center">
                        <ClipboardCheck className="h-4 w-4 mr-2" />
                        Requirements
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      {selectedStandard.requirements ? (
                        <div className="rounded-md border">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Parameter</TableHead>
                                <TableHead>Criteria</TableHead>
                                <TableHead>Importance</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {(() => {
                                try {
                                  const requirements = JSON.parse(selectedStandard.requirements);
                                  if (Array.isArray(requirements) && requirements.length > 0) {
                                    return requirements.map((req: any, index: number) => (
                                      <TableRow 
                                        key={index} 
                                        className="cursor-pointer hover:bg-muted/50"
                                        onClick={() => {
                                          // Highlight this requirement for reference
                                          toast({
                                            title: "Requirement highlighted",
                                            description: `"${req.parameter}: ${req.criteria}" copied to clipboard`,
                                          });
                                          
                                          // Copy to clipboard
                                          navigator.clipboard.writeText(
                                            `${req.parameter}: ${req.criteria} (Importance: ${req.importance})`
                                          ).catch(err => {
                                            console.error('Failed to copy text: ', err);
                                          });
                                        }}
                                      >
                                        <TableCell className="font-medium">{req.parameter}</TableCell>
                                        <TableCell>{req.criteria}</TableCell>
                                        <TableCell>
                                          <Badge
                                            variant={
                                              req.importance === 'critical'
                                                ? 'destructive'
                                                : req.importance === 'major'
                                                ? 'default'
                                                : 'secondary'
                                            }
                                          >
                                            {req.importance}
                                          </Badge>
                                        </TableCell>
                                      </TableRow>
                                    ));
                                  } else {
                                    return (
                                      <TableRow>
                                        <TableCell colSpan={3} className="text-center text-muted-foreground">
                                          No requirements defined
                                        </TableCell>
                                      </TableRow>
                                    );
                                  }
                                } catch (e) {
                                  return (
                                    <TableRow>
                                      <TableCell colSpan={3}>
                                        <Alert variant="destructive">
                                          <AlertTriangle className="h-4 w-4" />
                                          <AlertTitle>Invalid Requirements Format</AlertTitle>
                                          <AlertDescription>
                                            The requirements data is not in a valid JSON format.
                                          </AlertDescription>
                                        </Alert>
                                        <div className="mt-2 p-2 bg-muted rounded text-xs font-mono overflow-auto max-h-40">
                                          {selectedStandard.requirements}
                                        </div>
                                      </TableCell>
                                    </TableRow>
                                  );
                                }
                              })()}
                            </TableBody>
                          </Table>
                        </div>
                      ) : (
                        <div className="text-center text-muted-foreground py-4">
                          No requirements defined for this standard
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                  
                  <AccordionItem value="details">
                    <AccordionTrigger>
                      <div className="flex items-center">
                        <FileText className="h-4 w-4 mr-2" />
                        Detailed Content
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      {selectedStandard.details ? (
                        <div className="space-y-4">
                          <div 
                            className="p-4 border rounded-md prose prose-sm max-w-none"
                            dangerouslySetInnerHTML={{ __html: selectedStandard.details }}
                          />
                          <div className="flex justify-end mt-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                // Create a highlighted version by wrapping content in a div with highlight class
                                const highlightedContent = `<div class="bg-yellow-100 dark:bg-yellow-900/30 p-4 rounded-md border-l-4 border-yellow-500">${selectedStandard.details || ''}</div>`;
                                
                                // Copy to clipboard
                                navigator.clipboard.writeText(selectedStandard.details || '')
                                  .then(() => {
                                    toast({
                                      title: "Content copied",
                                      description: "The standard content has been copied to clipboard",
                                    });
                                  })
                                  .catch(err => {
                                    console.error('Failed to copy text: ', err);
                                  });
                              }}
                            >
                              <Clipboard className="h-4 w-4 mr-2" />
                              Copy Content
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center text-muted-foreground py-4">
                          No detailed content available for this standard
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                  
                  <AccordionItem value="test-methods">
                    <AccordionTrigger>
                      <div className="flex items-center">
                        <Clipboard className="h-4 w-4 mr-2" />
                        Test Methods
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      {false ? ( /* Placeholder for when test methods will be added to the standard model */
                        <div className="space-y-4">
                          <div className="border rounded-md overflow-hidden">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Method Name</TableHead>
                                  <TableHead>Context</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {extractedInfo?.testMethods?.map((method, index) => (
                                  <TableRow 
                                    key={index}
                                    className="cursor-pointer hover:bg-muted/50"
                                    onClick={() => {
                                      // Highlight this test method for reference
                                      toast({
                                        title: "Test method highlighted",
                                        description: `"${method.name}" copied to clipboard`,
                                      });
                                      
                                      // Copy to clipboard
                                      navigator.clipboard.writeText(
                                        `Test Method: ${method.name}${method.context ? `\nContext: ${method.context}` : ''}`
                                      ).catch(err => {
                                        console.error('Failed to copy text: ', err);
                                      });
                                    }}
                                  >
                                    <TableCell className="font-medium">{method.name}</TableCell>
                                    <TableCell>{method.context || '-'}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="text-center text-muted-foreground py-4">
                            No test methods defined for this standard yet
                          </div>
                          
                          <Alert>
                            <div className="flex items-center">
                              <div className="mr-2">
                                <Upload className="h-4 w-4" />
                              </div>
                              <div>
                                <AlertTitle>Add test methods</AlertTitle>
                                <AlertDescription>
                                  Upload a document to extract test methods or add them manually.
                                </AlertDescription>
                              </div>
                            </div>
                          </Alert>
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
                
                <div className="flex justify-end space-x-2 pt-4">
                  <Button variant="outline">
                    <ArrowRight className="h-4 w-4 mr-2" />
                    View Test Methods
                  </Button>
                  <Button variant="outline">
                    <Download className="h-4 w-4 mr-2" />
                    Export PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </div>
      
      {/* Document Processor Dialog */}
      <Dialog open={documentDialogOpen} onOpenChange={setDocumentDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Process Document</DialogTitle>
            <DialogDescription>
              Upload a PDF or Word document to automatically extract standards information
            </DialogDescription>
          </DialogHeader>
          <DocumentProcessor 
            onExtractedData={handleExtractedData} 
            onClose={() => setDocumentDialogOpen(false)} 
          />
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default StandardsEnhancedManagementPage;