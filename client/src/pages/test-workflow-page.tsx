import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MainLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Beaker,
  Clipboard,
  FileText,
  Plus,
  Search,
  Calendar,
  AlertCircle,
  CheckCircle,
  ChevronRight,
  FlaskConical,
  ListChecks,
  Timer,
  UserCheck,
  AlignLeft,
  TrendingUp,
  MoreHorizontal,
  HelpCircle,
  Eye,
  PenSquare,
} from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Link, useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

// Status workflow visualization component
const StatusTimeline = ({ status }: { status: string }) => {
  const statusOrder = [
    { key: "pending", label: "Pending", icon: <HelpCircle /> },
    { key: "received", label: "Received", icon: <Clipboard /> },
    { key: "assigned", label: "Assigned", icon: <UserCheck /> },
    { key: "testing", label: "Testing", icon: <Beaker /> },
    { key: "reviewed", label: "Reviewed", icon: <AlertCircle /> },
    { key: "completed", label: "Completed", icon: <CheckCircle /> },
  ];

  const currentIndex = statusOrder.findIndex((s) => s.key === status);
  
  return (
    <div className="w-full">
      <div className="flex items-center">
        {statusOrder.map((s, index) => (
          <React.Fragment key={s.key}>
            {/* Status step */}
            <div 
              className={`flex flex-col items-center relative ${
                index <= currentIndex ? "text-primary" : "text-neutral-300"
              }`}
            >
              {/* Icon */}
              <div className={`
                w-10 h-10 rounded-full flex items-center justify-center 
                ${index <= currentIndex ? "bg-primary text-white" : "bg-neutral-100 text-neutral-300"}
                ${index === currentIndex ? "ring-4 ring-primary/20" : ""}
              `}>
                {s.icon}
              </div>
              
              {/* Label */}
              <span className={`text-xs mt-1 font-medium ${
                index <= currentIndex ? "text-neutral-700" : "text-neutral-400"
              }`}>
                {s.label}
              </span>
            </div>
            
            {/* Connector line */}
            {index < statusOrder.length - 1 && (
              <div className={`flex-1 h-0.5 mx-1 ${
                index < currentIndex ? "bg-primary" : "bg-neutral-200"
              }`} />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

// Create test request schema
const createTestRequestSchema = z.object({
  name: z.string().min(1, "Test name is required"),
  product_id: z.string().min(1, "Product is required"),
  batch_number: z.string().min(1, "Batch number is required"),
  test_type: z.string().min(1, "Test type is required"),
  priority: z.string().min(1, "Priority is required"),
  notes: z.string().optional(),
});

type CreateTestRequestValues = z.infer<typeof createTestRequestSchema>;

// Record chemical/solution usage schema
const recordUsageSchema = z.object({
  bottleId: z.string().min(1, "Bottle is required"),
  testRequestId: z.string().min(1, "Test request is required"),
  quantity: z.number().min(0.01, "Quantity must be greater than 0"),
  unit: z.string().min(1, "Unit is required"),
  notes: z.string().optional(),
});

type RecordUsageValues = z.infer<typeof recordUsageSchema>;

export default function TestWorkflowPage() {
  const [location, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRequestId, setSelectedRequestId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState("requests");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [recordUsageDialog, setRecordUsageDialog] = useState(false);
  const [selectedStandardId, setSelectedStandardId] = useState<number | null>(null);
  const [selectedTestMethodId, setSelectedTestMethodId] = useState<number | null>(null);
  
  const queryClient = useQueryClient();

  // Fetch test requests
  const { data, isLoading } = useQuery({
    queryKey: ['/api/test-requests'],
  });
  
  // Parse test requests data
  const testRequests = data?.data || [];

  // Fetch products for the form
  const { data: productsData = [] } = useQuery({
    queryKey: ['/api/products'],
  });
  
  const products = Array.isArray(productsData) ? productsData : [];

  // Fetch standards for the form
  const { data: standardsData = [] } = useQuery({
    queryKey: ['/api/standards'],
  });
  
  const standards = Array.isArray(standardsData) ? standardsData : [];
  
  // Fetch test methods for selected standard
  const { data: testMethodsData = [], isLoading: testMethodsLoading } = useQuery({
    queryKey: ['/api/standards', selectedStandardId, 'test-methods'],
    enabled: !!selectedStandardId,
  });
  
  const testMethods = Array.isArray(testMethodsData) ? testMethodsData : [];
  
  // Fetch materials for selected test method
  const { data: testMethodMaterialsData = [], isLoading: materialsLoading } = useQuery({
    queryKey: ['/api/test-methods', selectedTestMethodId, 'materials'],
    enabled: !!selectedTestMethodId,
  });
  
  const testMethodMaterials = Array.isArray(testMethodMaterialsData) ? testMethodMaterialsData : [];

  // Fetch chemical bottles for usage records
  const { data: chemicalBottlesData = [] } = useQuery({
    queryKey: ['/api/chemical-bottles'],
  });
  
  const chemicalBottles = Array.isArray(chemicalBottlesData) ? chemicalBottlesData : [];

  // Fetch test request details
  const { data: selectedRequestData, isLoading: requestDetailsLoading } = useQuery({
    queryKey: ['/api/test-requests', selectedRequestId],
    enabled: !!selectedRequestId,
  });
  
  const selectedRequest = selectedRequestData || null;

  // Fetch bottles used in the selected test request
  const { data: bottlesUsedData = [], isLoading: bottlesUsedLoading } = useQuery({
    queryKey: ['/api/test-requests', selectedRequestId, 'bottles'],
    enabled: !!selectedRequestId,
  });
  
  const bottlesUsed = Array.isArray(bottlesUsedData) ? bottlesUsedData : [];

  // Fetch solution batches for usage recording
  const { data: solutionBatchesData = [] } = useQuery({
    queryKey: ['/api/solution-batches'],
  });
  
  const solutionBatches = Array.isArray(solutionBatchesData) ? solutionBatchesData : [];

  // Create test request form
  const form = useForm<CreateTestRequestValues>({
    resolver: zodResolver(createTestRequestSchema),
    defaultValues: {
      name: "",
      product_id: "",
      batch_number: "",
      test_type: "quality_control",
      priority: "medium",
      notes: "",
    },
  });

  // Record usage form
  const usageForm = useForm<RecordUsageValues>({
    resolver: zodResolver(recordUsageSchema),
    defaultValues: {
      bottleId: "",
      testRequestId: selectedRequestId ? String(selectedRequestId) : "",
      quantity: 0,
      unit: "ml",
      notes: "",
    },
  });

  // Reset usage form when selected request changes
  React.useEffect(() => {
    if (selectedRequestId) {
      usageForm.setValue("testRequestId", String(selectedRequestId));
    }
  }, [selectedRequestId, usageForm]);

  // Create test request mutation
  const createTestRequestMutation = useMutation({
    mutationFn: async (data: CreateTestRequestValues) => {
      return apiRequest('/api/test-requests', {
        method: 'POST',
        data: {
          ...data,
          product_id: parseInt(data.product_id),
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/test-requests'] });
      setDialogOpen(false);
      form.reset();
      toast({
        title: "Test request created",
        description: "The test request has been created successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create test request. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Record bottle usage mutation
  const recordUsageMutation = useMutation({
    mutationFn: async (data: RecordUsageValues) => {
      return apiRequest('/api/bottle-usage', {
        method: 'POST',
        data: {
          ...data,
          bottleId: parseInt(data.bottleId),
          testRequestId: parseInt(data.testRequestId),
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ['/api/test-requests', selectedRequestId, 'bottles'] 
      });
      setRecordUsageDialog(false);
      usageForm.reset({
        bottleId: "",
        testRequestId: selectedRequestId ? String(selectedRequestId) : "",
        quantity: 0,
        unit: "ml",
        notes: "",
      });
      toast({
        title: "Usage recorded",
        description: "The bottle usage has been recorded successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to record bottle usage. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: CreateTestRequestValues) => {
    createTestRequestMutation.mutate(data);
  };

  // Handle usage form submission
  const onSubmitUsage = (data: RecordUsageValues) => {
    recordUsageMutation.mutate(data);
  };

  // Status badge component
  const StatusBadge = ({ status }: { status: string }) => {
    let color;
    let icon;
    
    switch (status) {
      case "pending":
        color = "bg-blue-100 text-blue-800";
        icon = <HelpCircle className="h-3 w-3 mr-1" />;
        break;
      case "received":
        color = "bg-blue-100 text-blue-800";
        icon = <Clipboard className="h-3 w-3 mr-1" />;
        break;
      case "assigned":
        color = "bg-green-100 text-green-800";
        icon = <UserCheck className="h-3 w-3 mr-1" />;
        break;
      case "testing":
        color = "bg-amber-100 text-amber-800";
        icon = <Beaker className="h-3 w-3 mr-1" />;
        break;
      case "reviewed":
        color = "bg-cyan-100 text-cyan-800";
        icon = <AlertCircle className="h-3 w-3 mr-1" />;
        break;
      case "completed":
        color = "bg-green-100 text-green-800";
        icon = <CheckCircle className="h-3 w-3 mr-1" />;
        break;
      case "rejected":
        color = "bg-red-100 text-red-800";
        icon = <AlertCircle className="h-3 w-3 mr-1" />;
        break;
      default:
        color = "bg-neutral-100 text-neutral-800";
        icon = null;
    }
    
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${color}`}>
        {icon}{status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  // Priority badge component
  const PriorityBadge = ({ priority }: { priority: string }) => {
    let color;
    let icon;
    
    switch (priority) {
      case "high":
        color = "bg-red-100 text-red-800";
        icon = <Timer className="h-3 w-3 mr-1" />;
        break;
      case "medium":
        color = "bg-amber-100 text-amber-800";
        icon = <Timer className="h-3 w-3 mr-1" />;
        break;
      case "low":
        color = "bg-blue-100 text-blue-800";
        icon = <Timer className="h-3 w-3 mr-1" />;
        break;
      default:
        color = "bg-neutral-100 text-neutral-800";
        icon = null;
    }
    
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${color}`}>
        {icon}{priority.charAt(0).toUpperCase() + priority.slice(1)}
      </span>
    );
  };

  // Make sure test requests data is an array
  const filteredRequests = Array.isArray(testRequests) 
    ? testRequests.filter((request) => {
        const searchFields = [
          request.code,
          request.batch_number,
          request.status,
          request.priority,
        ];
        
        return searchFields.some(field => 
          field?.toLowerCase?.()?.includes(searchTerm.toLowerCase()) || false
        );
      })
    : [];

  return (
    <MainLayout title="Test Workflow">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Laboratory Testing Workflow</h1>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> New Test Request
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="requests">
            <Clipboard className="mr-2 h-4 w-4" />
            Test Requests
          </TabsTrigger>
          <TabsTrigger value="samples">
            <Beaker className="mr-2 h-4 w-4" />
            Samples
          </TabsTrigger>
          <TabsTrigger value="testing">
            <ListChecks className="mr-2 h-4 w-4" />
            Testing
          </TabsTrigger>
          <TabsTrigger value="results">
            <TrendingUp className="mr-2 h-4 w-4" />
            Results
          </TabsTrigger>
        </TabsList>

        <TabsContent value="requests">
          <Card>
            <CardHeader>
              <CardTitle>Test Requests</CardTitle>
              <CardDescription>
                Manage sample testing requests and track their status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-neutral-500" />
                  <Input
                    placeholder="Search requests..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              {isLoading ? (
                <div className="text-center py-6">Loading test requests...</div>
              ) : filteredRequests.length === 0 ? (
                <div className="text-center py-8 border rounded-md">
                  <div className="flex flex-col items-center">
                    <Clipboard className="h-12 w-12 text-neutral-300 mb-2" />
                    <h3 className="text-lg font-medium mb-1">No test requests found</h3>
                    <p className="text-neutral-500 mb-4">
                      Create a new test request to get started with testing workflow
                    </p>
                    <Button onClick={() => setDialogOpen(true)}>
                      <Plus className="mr-2 h-4 w-4" /> New Test Request
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="border rounded-md">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Request ID</TableHead>
                        <TableHead>Batch Number</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRequests.map((request) => (
                        <TableRow 
                          key={request.id}
                          className="cursor-pointer hover:bg-neutral-50"
                          onClick={() => setSelectedRequestId(request.id)}
                        >
                          <TableCell className="font-medium">{request.code}</TableCell>
                          <TableCell>{request.batch_number}</TableCell>
                          <TableCell>
                            <PriorityBadge priority={request.priority} />
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={request.status} />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Calendar className="h-4 w-4 mr-2 text-neutral-500" />
                              {request.due_date ? new Date(request.due_date).toLocaleDateString() : 'Not set'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button variant="outline" size="sm" onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRequestId(request.id);
                                setActiveTab("testing");
                              }}>
                                <Beaker className="h-4 w-4 mr-1" /> Testing
                              </Button>
                              <Button variant="outline" size="sm" onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRequestId(request.id);
                              }}>
                                <FileText className="h-4 w-4 mr-1" /> View
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {selectedRequestId && (
            <Card className="mt-6">
              <CardHeader className="pb-2">
                <CardTitle>Test Request Details</CardTitle>
              </CardHeader>
              <CardContent>
                {requestDetailsLoading ? (
                  <div className="text-center py-4">Loading details...</div>
                ) : !selectedRequest ? (
                  <div className="text-center py-4">Test request not found</div>
                ) : (
                  <div className="space-y-6">
                    <div className="mb-6">
                      <StatusTimeline status={selectedRequest?.status || 'pending'} />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h3 className="text-lg font-medium mb-3">Request Information</h3>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between border-b pb-2">
                            <span className="text-neutral-500">Request ID:</span>
                            <span className="font-medium">{selectedRequest?.code || 'Unknown'}</span>
                          </div>
                          <div className="flex items-center justify-between border-b pb-2">
                            <span className="text-neutral-500">Batch Number:</span>
                            <span>{selectedRequest?.batch_number || 'N/A'}</span>
                          </div>
                          <div className="flex items-center justify-between border-b pb-2">
                            <span className="text-neutral-500">Status:</span>
                            <StatusBadge status={selectedRequest?.status || 'pending'} />
                          </div>
                          <div className="flex items-center justify-between border-b pb-2">
                            <span className="text-neutral-500">Priority:</span>
                            <PriorityBadge priority={selectedRequest?.priority || 'medium'} />
                          </div>
                          <div className="flex items-center justify-between border-b pb-2">
                            <span className="text-neutral-500">Due Date:</span>
                            <span>{selectedRequest?.due_date ? new Date(selectedRequest.due_date).toLocaleDateString() : 'Not set'}</span>
                          </div>
                          <div className="flex items-center justify-between pb-2">
                            <span className="text-neutral-500">Created At:</span>
                            <span>{selectedRequest.created_at ? new Date(selectedRequest.created_at).toLocaleDateString() : 'Not set'}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-lg font-medium">Chemicals & Solutions Used</h3>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => setRecordUsageDialog(true)}
                          >
                            <Plus className="h-3 w-3 mr-1" /> Record Usage
                          </Button>
                        </div>
                        
                        {bottlesUsedLoading ? (
                          <div className="text-center py-4">Loading...</div>
                        ) : bottlesUsed.length === 0 ? (
                          <div className="text-center py-4 border rounded-md">
                            <div className="flex flex-col items-center">
                              <FlaskConical className="h-6 w-6 text-neutral-300 mb-2" />
                              <p className="text-sm text-neutral-500">
                                No chemicals or solutions recorded
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="border rounded-md overflow-hidden">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Bottle/Solution</TableHead>
                                  <TableHead>Quantity</TableHead>
                                  <TableHead>Used By</TableHead>
                                  <TableHead>Date</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {bottlesUsed.map((usage, index) => (
                                  <TableRow key={index}>
                                    <TableCell className="font-medium">
                                      {usage.bottle_name || `Bottle #${usage.bottleId}`}
                                    </TableCell>
                                    <TableCell>
                                      {usage.quantity} {usage.unit}
                                    </TableCell>
                                    <TableCell>{usage.userName}</TableCell>
                                    <TableCell>{usage.usageDate ? new Date(usage.usageDate).toLocaleDateString() : 'Not set'}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-medium mb-3">Notes</h3>
                      <div className="border rounded-md p-3 bg-neutral-50">
                        <p className="text-neutral-700 whitespace-pre-line">
                          {selectedRequest.notes || "No notes available"}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex justify-end space-x-2">
                      <Button 
                        variant="outline" 
                        onClick={() => setSelectedRequestId(null)}
                      >
                        Close
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setRecordUsageDialog(true)}
                      >
                        <Beaker className="mr-2 h-4 w-4" />
                        Record Chemical Usage
                      </Button>
                      <Button>
                        <FileText className="mr-2 h-4 w-4" />
                        Generate Report
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="samples">
          <Card>
            <CardHeader>
              <CardTitle>Sample Management</CardTitle>
              <CardDescription>
                Receive, store, and manage test samples
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center py-8">
              <Beaker className="h-12 w-12 mx-auto text-neutral-300 mb-2" />
              <h3 className="text-lg font-medium">Sample Management Coming Soon</h3>
              <p className="text-neutral-500 max-w-md mx-auto mt-2">
                This feature is currently under development. Please check back later.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="testing">
          <Card>
            <CardHeader>
              <CardTitle>Testing Procedures</CardTitle>
              <CardDescription>
                Manage and execute test procedures
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedRequestId ? (
                <>
                  <div className="mb-6">
                    <h3 className="text-lg font-medium mb-4">Standard Selection</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <div>
                        <Label htmlFor="standard">Select Standard</Label>
                        <Select 
                          onValueChange={(value) => {
                            setSelectedStandardId(parseInt(value));
                            setSelectedTestMethodId(null);
                          }}
                          value={selectedStandardId ? String(selectedStandardId) : ""}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select a standard" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.isArray(standards) && standards.map((standard: any) => (
                              <SelectItem key={standard.id} value={String(standard.id)}>
                                {standard.code} - {standard.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    {selectedStandardId && (
                      <div className="mb-6">
                        <h3 className="text-lg font-medium mb-4">Test Methods</h3>
                        {testMethodsLoading ? (
                          <div className="text-center py-4">Loading test methods...</div>
                        ) : !Array.isArray(testMethods) || testMethods.length === 0 ? (
                          <div className="text-center py-4 border rounded-md">
                            <div className="flex flex-col items-center">
                              <Beaker className="h-6 w-6 text-neutral-300 mb-2" />
                              <p className="text-sm text-neutral-500">
                                No test methods available for this standard
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {testMethods.map((method: any) => (
                              <Card key={method.id} className={`cursor-pointer transition border ${selectedTestMethodId === method.id ? 'border-blue-500 shadow-sm' : 'hover:border-neutral-300'}`} onClick={() => setSelectedTestMethodId(method.id)}>
                                <CardHeader className="p-4 pb-2">
                                  <CardTitle className="text-base">{method.name}</CardTitle>
                                </CardHeader>
                                <CardContent className="p-4 pt-1">
                                  <p className="text-sm text-neutral-500 line-clamp-2 mb-2">{method.description}</p>
                                  <div className="flex items-center justify-between">
                                    <Badge variant="outline">{method.category}</Badge>
                                    <Button 
                                      size="sm" 
                                      variant="ghost"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedTestMethodId(method.id);
                                      }}
                                    >
                                      <Eye className="h-3.5 w-3.5 mr-1" /> View Details
                                    </Button>
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    
                    {selectedTestMethodId && (
                      <div>
                        <h3 className="text-lg font-medium mb-4">Required Materials</h3>
                        {materialsLoading ? (
                          <div className="text-center py-4">Loading materials...</div>
                        ) : !Array.isArray(testMethodMaterials) || testMethodMaterials.length === 0 ? (
                          <div className="text-center py-4 border rounded-md">
                            <div className="flex flex-col items-center">
                              <Beaker className="h-6 w-6 text-neutral-300 mb-2" />
                              <p className="text-sm text-neutral-500">
                                No materials listed for this test method
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="border rounded-md overflow-hidden">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Material Type</TableHead>
                                  <TableHead>Name</TableHead>
                                  <TableHead>Quantity</TableHead>
                                  <TableHead>Unit</TableHead>
                                  <TableHead>Actions</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {testMethodMaterials.map((material: any) => (
                                  <TableRow key={material.id}>
                                    <TableCell className="capitalize">{material.materialType}</TableCell>
                                    <TableCell>{material.materialName}</TableCell>
                                    <TableCell>{material.quantity}</TableCell>
                                    <TableCell>{material.unit}</TableCell>
                                    <TableCell>
                                      <Button 
                                        size="sm" 
                                        variant="outline"
                                        onClick={() => setRecordUsageDialog(true)}
                                      >
                                        <PenSquare className="h-3.5 w-3.5 mr-1" /> Record Usage
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-center py-8 border rounded-md">
                  <div className="flex flex-col items-center">
                    <Beaker className="h-12 w-12 text-neutral-300 mb-2" />
                    <h3 className="text-lg font-medium mb-1">Select a Test Request</h3>
                    <p className="text-neutral-500 mb-4">
                      Choose a test request from the list to view detailed test procedures
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="results">
          <Card>
            <CardHeader>
              <CardTitle>Test Results</CardTitle>
              <CardDescription>
                View and manage test results and reports
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center py-8">
              <TrendingUp className="h-12 w-12 mx-auto text-neutral-300 mb-2" />
              <h3 className="text-lg font-medium">Results Management Coming Soon</h3>
              <p className="text-neutral-500 max-w-md mx-auto mt-2">
                This feature is currently under development. Please check back later.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Test Request Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Test Request</DialogTitle>
            <DialogDescription>
              Create a new test request to start the testing workflow
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
              <FormField
                control={form.control}
                name="product_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select product" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem key={product.id} value={String(product.id)}>
                            {product.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="batch_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Batch Number</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter batch number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="test_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Test Type</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select test type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="quality_control">Quality Control (KH)</SelectItem>
                        <SelectItem value="research">Research (NC)</SelectItem>
                        <SelectItem value="stability">Stability (ĐD)</SelectItem>
                        <SelectItem value="validation">Validation (VL)</SelectItem>
                        <SelectItem value="development">Development (PT)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Test Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter test name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Enter any additional notes"
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="mt-6">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  disabled={createTestRequestMutation.isPending}
                >
                  {createTestRequestMutation.isPending ? "Creating..." : "Create Test Request"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Record Chemical Usage Dialog */}
      <Dialog open={recordUsageDialog} onOpenChange={setRecordUsageDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Record Chemical Usage</DialogTitle>
            <DialogDescription>
              Record the usage of chemicals or solutions for this test request
            </DialogDescription>
          </DialogHeader>

          <Form {...usageForm}>
            <form onSubmit={usageForm.handleSubmit(onSubmitUsage)} className="space-y-4 py-2">
              <FormField
                control={usageForm.control}
                name="bottleId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Chemical or Solution</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select chemical or solution" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="" disabled>
                          -- Chemicals --
                        </SelectItem>
                        {chemicalBottles.map((bottle) => (
                          <SelectItem key={`chemical-${bottle.id}`} value={String(bottle.id)}>
                            {bottle.chemicalName} (Batch: {bottle.batch_number})
                          </SelectItem>
                        ))}
                        <SelectItem value="" disabled>
                          -- Solutions --
                        </SelectItem>
                        {solutionBatches.map((solution) => (
                          <SelectItem key={`solution-${solution.id}`} value={String(solution.id)}>
                            {solution.solutionName} (Batch: {solution.batch_number})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={usageForm.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantity</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="0.00"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={usageForm.control}
                  name="unit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unit</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select unit" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="ml">ml</SelectItem>
                          <SelectItem value="mg">mg</SelectItem>
                          <SelectItem value="g">g</SelectItem>
                          <SelectItem value="piece">piece</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={usageForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Enter any additional notes"
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="mt-6">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setRecordUsageDialog(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  disabled={recordUsageMutation.isPending}
                >
                  {recordUsageMutation.isPending ? "Recording..." : "Record Usage"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}