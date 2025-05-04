import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import {
  Calculator,
  Check,
  ChevronDown,
  Clock,
  Download,
  Edit,
  Eye,
  FileText,
  Filter,
  Beaker,
  FormInput,
  ListChecks,
  MoreHorizontal,
  Pencil,
  Play,
  Save,
  Search,
  Slash,
  Sparkles,
  StopCircle,
  Timer,
  Verified,
  X,
} from 'lucide-react';

// Define interfaces and types
interface TestMethod {
  id: number;
  code: string;
  name: string;
  description?: string;
  status: string;
  steps: TestStep[];
  parameters: TestParameter[];
  equipment: TestEquipment[];
  requirements: TestRequirement[];
  calculations: TestCalculation[];
}

interface TestStep {
  id: number;
  order: number;
  description: string;
  estimated_time?: number;
  precautions?: string;
  completed?: boolean;
}

interface TestParameter {
  id: number;
  name: string;
  type: string;
  unit?: string;
  min_value?: number;
  max_value?: number;
  default_value?: number;
  required: boolean;
  description?: string;
}

interface TestEquipment {
  id: number;
  name: string;
  code: string;
  category: string;
  calibration_required: boolean;
  calibration_expiry?: string;
}

interface TestRequirement {
  id: number;
  parameter: string;
  criteria: string;
  importance: 'critical' | 'major' | 'minor';
}

interface TestCalculation {
  id: number;
  name: string;
  formula: string;
  description?: string;
  inputs: string[];
  output: {
    name: string;
    unit?: string;
  };
}

interface TestResult {
  id?: number;
  parameter_id: number;
  parameter_name: string;
  value: string | number;
  unit?: string;
  timestamp?: string;
  operator_id?: number;
  verified?: boolean;
  verifier_id?: number;
  verification_timestamp?: string;
  notes?: string;
  meets_requirements?: boolean;
}

interface ExecutionStatus {
  status: 'not_started' | 'in_progress' | 'paused' | 'completed' | 'verified' | 'rejected';
  start_time?: string;
  completion_time?: string;
  verification_time?: string;
  operator_id?: number;
  operator_name?: string;
  verifier_id?: number;
  verifier_name?: string;
  notes?: string;
}

// Form schemas
const resultFormSchema = z.object({
  value: z.string().min(1, { message: 'Value is required' }),
  notes: z.string().optional(),
});

interface TestMethodExecutionViewProps {
  testMethod?: TestMethod;
  isLoading?: boolean;
  onSaveResults?: (results: TestResult[]) => void;
  onUpdateStatus?: (status: ExecutionStatus) => void;
}

export const TestMethodExecutionView: React.FC<TestMethodExecutionViewProps> = ({
  testMethod,
  isLoading = false,
  onSaveResults,
  onUpdateStatus,
}) => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [results, setResults] = useState<TestResult[]>([]);
  const [executionStatus, setExecutionStatus] = useState<ExecutionStatus>({
    status: 'not_started',
  });
  const [currentStep, setCurrentStep] = useState(0);
  const [calculationResults, setCalculationResults] = useState<Record<string, number>>({});
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [computedRequirementResults, setComputedRequirementResults] = useState<Record<number, boolean>>({});
  
  // Initialize default test method if not provided
  const defaultTestMethod: TestMethod = {
    id: 0,
    code: 'Loading...',
    name: 'Loading...',
    status: 'draft',
    steps: [],
    parameters: [],
    equipment: [],
    requirements: [],
    calculations: []
  };
  
  const method = testMethod || defaultTestMethod;
  
  // Initialize form for result entry
  const form = useForm<z.infer<typeof resultFormSchema>>({
    resolver: zodResolver(resultFormSchema),
    defaultValues: {
      value: '',
      notes: '',
    },
  });
  
  // Initialize results from parameters if they don't exist
  useEffect(() => {
    if (method && method.parameters.length > 0 && results.length === 0) {
      const initialResults = method.parameters.map(param => ({
        parameter_id: param.id,
        parameter_name: param.name,
        value: param.default_value || '',
        unit: param.unit,
      }));
      setResults(initialResults);
    }
  }, [method, results.length]);
  
  // Handle saving a single result
  const handleSaveResult = (parameterId: number, value: string | number, notes?: string) => {
    const updatedResults = results.map(result => {
      if (result.parameter_id === parameterId) {
        return {
          ...result,
          value,
          notes,
          timestamp: new Date().toISOString(),
        };
      }
      return result;
    });
    
    setResults(updatedResults);
    onSaveResults?.(updatedResults);
    
    // Run calculations after updating results
    if (method.calculations.length > 0) {
      executeCalculations(updatedResults);
    }
    
    // Check requirements
    if (method.requirements.length > 0) {
      checkRequirements(updatedResults);
    }
    
    toast({
      title: 'Result saved',
      description: 'The test result has been saved successfully',
    });
  };
  
  // Execute formula calculations
  const executeCalculations = (currentResults: TestResult[]) => {
    const resultsMap: Record<string, number> = {};
    
    // First, map all parameter results to their names
    currentResults.forEach(result => {
      resultsMap[result.parameter_name] = parseFloat(result.value as string) || 0;
    });
    
    // Then execute each calculation if all inputs are available
    const calculatedValues: Record<string, number> = {};
    
    method.calculations.forEach(calc => {
      try {
        // Check if all inputs are available
        const allInputsAvailable = calc.inputs.every(input => 
          resultsMap[input] !== undefined || calculatedValues[input] !== undefined
        );
        
        if (allInputsAvailable) {
          // Create a safe evaluation context
          const evalContext: Record<string, number> = {};
          
          // Add all inputs to context
          calc.inputs.forEach(input => {
            evalContext[input] = calculatedValues[input] !== undefined 
              ? calculatedValues[input] 
              : resultsMap[input];
          });
          
          // Prepare the formula by replacing variable names with context values
          let preparedFormula = calc.formula;
          Object.keys(evalContext).forEach(key => {
            const regex = new RegExp(`\\b${key}\\b`, 'g');
            preparedFormula = preparedFormula.replace(regex, evalContext[key].toString());
          });
          
          // Safely evaluate the formula
          // This is a simplified version - in production, use a proper math library
          const result = eval(preparedFormula);
          
          // Store the result
          calculatedValues[calc.output.name] = result;
        }
      } catch (error) {
        console.error(`Error calculating ${calc.name}:`, error);
      }
    });
    
    setCalculationResults(calculatedValues);
  };
  
  // Check test requirements based on results
  const checkRequirements = (currentResults: TestResult[]) => {
    const requirementResults: Record<number, boolean> = {};
    
    // Map results to parameter names for easy lookup
    const resultMap: Record<string, string | number> = {};
    currentResults.forEach(result => {
      resultMap[result.parameter_name] = result.value;
    });
    
    // Add calculation results to the result map
    Object.entries(calculationResults).forEach(([name, value]) => {
      resultMap[name] = value;
    });
    
    // Check each requirement
    method.requirements.forEach(req => {
      try {
        const parameterValue = resultMap[req.parameter];
        
        if (parameterValue !== undefined) {
          // Parse the criteria and check if the parameter meets it
          const criteriaString = req.criteria.toLowerCase();
          let meetsRequirement = false;
          
          if (criteriaString.includes('between')) {
            // Format: "between X and Y"
            const matches = criteriaString.match(/between\s+(\d+\.?\d*)\s+and\s+(\d+\.?\d*)/i);
            if (matches && matches.length === 3) {
              const [_, min, max] = matches;
              const value = parseFloat(parameterValue as string);
              meetsRequirement = value >= parseFloat(min) && value <= parseFloat(max);
            }
          } else if (criteriaString.includes('<') || criteriaString.includes('>')) {
            // Format: "> X" or "< Y" or ">= X" or "<= Y"
            const matches = criteriaString.match(/(>=|<=|>|<)\s*(\d+\.?\d*)/i);
            if (matches && matches.length === 3) {
              const [_, operator, valueStr] = matches;
              const threshold = parseFloat(valueStr);
              const value = parseFloat(parameterValue as string);
              
              switch (operator) {
                case '>':
                  meetsRequirement = value > threshold;
                  break;
                case '<':
                  meetsRequirement = value < threshold;
                  break;
                case '>=':
                  meetsRequirement = value >= threshold;
                  break;
                case '<=':
                  meetsRequirement = value <= threshold;
                  break;
              }
            }
          } else if (criteriaString.includes('=')) {
            // Format: "= X"
            const matches = criteriaString.match(/=\s*(\d+\.?\d*)/i);
            if (matches && matches.length === 2) {
              const value = parseFloat(parameterValue as string);
              meetsRequirement = value === parseFloat(matches[1]);
            }
          }
          
          requirementResults[req.id] = meetsRequirement;
        }
      } catch (error) {
        console.error(`Error checking requirement ${req.parameter}:`, error);
      }
    });
    
    setComputedRequirementResults(requirementResults);
  };
  
  // Handle test execution status changes
  const updateExecutionStatus = (newStatus: ExecutionStatus['status']) => {
    let updatedStatus = { ...executionStatus, status: newStatus };
    
    switch (newStatus) {
      case 'in_progress':
        if (executionStatus.status === 'not_started') {
          updatedStatus.start_time = new Date().toISOString();
          // In a real app, we would get this from the auth context
          updatedStatus.operator_id = 1;
          updatedStatus.operator_name = 'Current User';
        }
        break;
      case 'completed':
        updatedStatus.completion_time = new Date().toISOString();
        break;
      case 'verified':
        updatedStatus.verification_time = new Date().toISOString();
        // In a real app, we would get this from the auth context
        updatedStatus.verifier_id = 2;
        updatedStatus.verifier_name = 'Verifier User';
        break;
    }
    
    setExecutionStatus(updatedStatus);
    onUpdateStatus?.(updatedStatus);
    
    toast({
      title: 'Status updated',
      description: `Test execution status changed to ${newStatus.replace('_', ' ')}`,
    });
  };
  
  // Handle step completion
  const toggleStepCompletion = (stepId: number, isCompleted: boolean) => {
    if (!method) return;
    
    // In a real app, this would update the step on the server
    // For now, we'll just update the local state
    const updatedSteps = method.steps.map(step => {
      if (step.id === stepId) {
        return {
          ...step,
          completed: isCompleted,
        };
      }
      return step;
    });
    
    // Since we can't mutate the method prop directly, we'd want to update this through a callback
    // In a real implementation, we'd also want to persist this to the database
    console.log('Step completion toggled:', { stepId, isCompleted });
    
    // If all steps are completed, prompt to mark the test as completed
    const allStepsCompleted = updatedSteps.every(step => step.completed);
    if (allStepsCompleted && executionStatus.status === 'in_progress') {
      toast({
        title: 'All steps completed',
        description: 'You can now mark the test as completed',
        action: (
          <Button variant="default" size="sm" onClick={() => updateExecutionStatus('completed')}>
            Complete Test
          </Button>
        ),
      });
    }
  };
  
  // Generate a test report
  const generateReport = async () => {
    const reportElement = document.getElementById('test-report');
    if (!reportElement) return;
    
    try {
      const canvas = await html2canvas(reportElement, {
        scale: 2,
        useCORS: true,
        logging: false,
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      
      const imgWidth = 210; // A4 width in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save(`test-report-${method.code}.pdf`);
      
      toast({
        title: 'Report generated',
        description: 'Test report has been downloaded as PDF',
      });
      
      setReportDialogOpen(false);
    } catch (error) {
      console.error('Error generating report:', error);
      toast({
        title: 'Report generation failed',
        description: 'An error occurred while generating the report',
        variant: 'destructive',
      });
    }
  };
  
  // Verify test results
  const verifyTestResults = (notes?: string) => {
    updateExecutionStatus('verified');
    
    // In a real app, we would update all results with verification data
    const verifiedResults = results.map(result => ({
      ...result,
      verified: true,
      verifier_id: 2, // would come from auth context
      verification_timestamp: new Date().toISOString(),
    }));
    
    setResults(verifiedResults);
    onSaveResults?.(verifiedResults);
  };
  
  // Reject test results
  const rejectTestResults = (notes?: string) => {
    updateExecutionStatus('rejected');
    
    toast({
      title: 'Test rejected',
      description: 'The test results have been rejected',
      variant: 'destructive',
    });
  };
  
  // Render the overview tab
  const renderOverviewTab = () => {
    if (!method) return null;
    
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{method.name}</CardTitle>
                <CardDescription>
                  Code: {method.code} | Status: 
                  <Badge variant="outline" className="ml-2">
                    {method.status}
                  </Badge>
                </CardDescription>
              </div>
              <ExecutionStatusBadge status={executionStatus.status} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {method.description && (
                <div>
                  <h3 className="text-sm font-medium mb-1">Description</h3>
                  <p className="text-sm text-muted-foreground">{method.description}</p>
                </div>
              )}
              
              <div>
                <h3 className="text-sm font-medium mb-2">Required Equipment</h3>
                {method.equipment.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {method.equipment.map((equip) => (
                      <div key={equip.id} className="flex items-center p-2 border rounded-md">
                        <div className="mr-2">
                          <Beaker className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{equip.name}</p>
                          <p className="text-xs text-muted-foreground">{equip.code}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No equipment specified</p>
                )}
              </div>
              
              <div>
                <h3 className="text-sm font-medium mb-2">Test Parameters</h3>
                {method.parameters.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Parameter</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Unit</TableHead>
                        <TableHead>Range</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {method.parameters.map((param) => (
                        <TableRow key={param.id}>
                          <TableCell className="font-medium">{param.name}</TableCell>
                          <TableCell>{param.type}</TableCell>
                          <TableCell>{param.unit || '-'}</TableCell>
                          <TableCell>
                            {param.min_value !== undefined && param.max_value !== undefined
                              ? `${param.min_value} - ${param.max_value}`
                              : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground">No parameters specified</p>
                )}
              </div>
              
              <div>
                <h3 className="text-sm font-medium mb-2">Requirements</h3>
                {method.requirements.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Parameter</TableHead>
                        <TableHead>Criteria</TableHead>
                        <TableHead>Importance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {method.requirements.map((req) => (
                        <TableRow key={req.id}>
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
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground">No requirements specified</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };
  
  // Render the execution tab
  const renderExecutionTab = () => {
    if (!method) return null;
    
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Test Execution</CardTitle>
              <div className="flex space-x-2">
                {executionStatus.status === 'not_started' && (
                  <Button onClick={() => updateExecutionStatus('in_progress')}>
                    <Play className="mr-2 h-4 w-4" />
                    Start Test
                  </Button>
                )}
                
                {executionStatus.status === 'in_progress' && (
                  <>
                    <Button variant="outline" onClick={() => updateExecutionStatus('paused')}>
                      <StopCircle className="mr-2 h-4 w-4" />
                      Pause
                    </Button>
                    <Button onClick={() => updateExecutionStatus('completed')}>
                      <Check className="mr-2 h-4 w-4" />
                      Complete
                    </Button>
                  </>
                )}
                
                {executionStatus.status === 'paused' && (
                  <Button onClick={() => updateExecutionStatus('in_progress')}>
                    <Play className="mr-2 h-4 w-4" />
                    Resume
                  </Button>
                )}
                
                {executionStatus.status === 'completed' && (
                  <Badge variant="outline" className="px-2 py-1">
                    <Check className="mr-2 h-4 w-4" />
                    Test Completed
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-md font-medium">Step {currentStep + 1} of {method.steps.length}</h3>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                    disabled={currentStep === 0}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentStep(Math.min(method.steps.length - 1, currentStep + 1))}
                    disabled={currentStep === method.steps.length - 1}
                  >
                    Next
                  </Button>
                </div>
              </div>
              
              <div className="border rounded-md">
                {method.steps.map((step, index) => (
                  <div
                    key={step.id}
                    className={`p-4 border-b last:border-b-0 ${
                      index === currentStep ? 'bg-muted/40' : ''
                    }`}
                    style={{ display: index === currentStep ? 'block' : 'none' }}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center">
                        <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center mr-2">
                          {index + 1}
                        </div>
                        <h4 className="font-medium">Step {index + 1}</h4>
                      </div>
                      
                      <div className="flex items-center">
                        {step.estimated_time && (
                          <div className="flex items-center text-sm text-muted-foreground mr-4">
                            <Timer className="h-4 w-4 mr-1" />
                            {step.estimated_time} min
                          </div>
                        )}
                        
                        <Checkbox
                          checked={step.completed}
                          onCheckedChange={(checked) => 
                            toggleStepCompletion(step.id, checked as boolean)
                          }
                          disabled={
                            executionStatus.status !== 'in_progress' &&
                            executionStatus.status !== 'paused'
                          }
                        />
                      </div>
                    </div>
                    
                    <p className="text-sm mb-2">{step.description}</p>
                    
                    {step.precautions && (
                      <div className="mt-2 text-sm bg-yellow-50 dark:bg-yellow-950 p-2 rounded border border-yellow-200 dark:border-yellow-800">
                        <p className="font-medium text-yellow-800 dark:text-yellow-300">Precautions:</p>
                        <p className="text-muted-foreground">{step.precautions}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Data Collection</CardTitle>
            <CardDescription>
              Enter the test results for each parameter
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {method.parameters.map((param) => {
                const result = results.find(r => r.parameter_id === param.id);
                
                return (
                  <div key={param.id} className="border rounded-md p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">{param.name}</h4>
                        {param.description && (
                          <p className="text-sm text-muted-foreground">{param.description}</p>
                        )}
                      </div>
                      
                      {result?.timestamp && (
                        <div className="text-xs text-muted-foreground">
                          Last updated: {new Date(result.timestamp).toLocaleString()}
                        </div>
                      )}
                    </div>
                    
                    <Separator className="my-2" />
                    
                    <div className="flex mt-2 items-end space-x-2">
                      <div className="space-y-1 flex-grow">
                        <Label htmlFor={`value-${param.id}`}>Value</Label>
                        <div className="flex">
                          <Input
                            id={`value-${param.id}`}
                            type={param.type === 'numeric' ? 'number' : 'text'}
                            value={result?.value || ''}
                            onChange={(e) => {
                              const updatedResults = results.map(r => {
                                if (r.parameter_id === param.id) {
                                  return {
                                    ...r,
                                    value: e.target.value,
                                  };
                                }
                                return r;
                              });
                              setResults(updatedResults);
                            }}
                            placeholder={`Enter ${param.name}`}
                            className="flex-grow"
                            disabled={
                              executionStatus.status !== 'in_progress' &&
                              executionStatus.status !== 'paused'
                            }
                          />
                          {param.unit && (
                            <div className="inline-flex items-center px-3 border border-l-0 rounded-r-md bg-muted">
                              <span className="text-muted-foreground text-sm">{param.unit}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <Button
                        variant="outline"
                        onClick={() => 
                          handleSaveResult(
                            param.id, 
                            results.find(r => r.parameter_id === param.id)?.value || '', 
                            results.find(r => r.parameter_id === param.id)?.notes
                          )
                        }
                        disabled={
                          !results.find(r => r.parameter_id === param.id)?.value ||
                          (executionStatus.status !== 'in_progress' &&
                            executionStatus.status !== 'paused')
                        }
                      >
                        <Save className="h-4 w-4 mr-1" />
                        Save
                      </Button>
                    </div>
                    
                    <div className="mt-2">
                      <Label htmlFor={`notes-${param.id}`} className="text-sm">Notes</Label>
                      <Textarea
                        id={`notes-${param.id}`}
                        placeholder="Add notes about this result"
                        value={result?.notes || ''}
                        onChange={(e) => {
                          const updatedResults = results.map(r => {
                            if (r.parameter_id === param.id) {
                              return {
                                ...r,
                                notes: e.target.value,
                              };
                            }
                            return r;
                          });
                          setResults(updatedResults);
                        }}
                        rows={2}
                        className="text-sm"
                        disabled={
                          executionStatus.status !== 'in_progress' &&
                          executionStatus.status !== 'paused'
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };
  
  // Render the calculations tab
  const renderCalculationsTab = () => {
    if (!method) return null;
    
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Calculations</CardTitle>
            <CardDescription>
              Automatically calculated results based on test data
            </CardDescription>
          </CardHeader>
          <CardContent>
            {method.calculations.length > 0 ? (
              <div className="space-y-4">
                {method.calculations.map((calc) => {
                  const result = calculationResults[calc.output.name];
                  
                  return (
                    <div key={calc.id} className="border rounded-md p-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">{calc.name}</h4>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => {
                            // Recalculate
                            executeCalculations(results);
                          }}
                        >
                          <Calculator className="h-4 w-4 mr-1" />
                          Recalculate
                        </Button>
                      </div>
                      
                      {calc.description && (
                        <p className="text-sm text-muted-foreground">{calc.description}</p>
                      )}
                      
                      <Separator className="my-2" />
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm">Formula</Label>
                          <div className="p-2 bg-muted/40 rounded-md text-sm font-mono">
                            {calc.formula}
                          </div>
                          
                          <div className="mt-2">
                            <Label className="text-sm">Inputs</Label>
                            <ul className="text-sm space-y-1 mt-1">
                              {calc.inputs.map((input, idx) => {
                                const inputValue = results.find(r => r.parameter_name === input)?.value;
                                return (
                                  <li key={idx}>
                                    {input}: {inputValue || 'Not set'}
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        </div>
                        
                        <div className="border-l pl-4">
                          <Label className="text-sm">Result: {calc.output.name}</Label>
                          <div className="mt-1 flex items-center">
                            <div className="text-xl font-semibold">
                              {result !== undefined ? result.toFixed(4) : 'N/A'}
                            </div>
                            {calc.output.unit && (
                              <div className="ml-2 text-sm text-muted-foreground">
                                {calc.output.unit}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calculator className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Calculations Defined</h3>
                <p className="text-muted-foreground">
                  This test method doesn't have any calculations defined.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };
  
  // Render the verification tab
  const renderVerificationTab = () => {
    if (!method) return null;
    
    const canVerify = executionStatus.status === 'completed';
    const isVerified = executionStatus.status === 'verified';
    
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Verification & Approval</CardTitle>
                <CardDescription>
                  Verify the results of the test method execution
                </CardDescription>
              </div>
              
              <ExecutionStatusBadge status={executionStatus.status} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row justify-between md:items-center p-4 border rounded-md bg-muted/20">
                <div>
                  <h3 className="font-medium">Test Execution Details</h3>
                  <div className="text-sm text-muted-foreground mt-1">
                    {executionStatus.start_time && (
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1" />
                        Started: {new Date(executionStatus.start_time).toLocaleString()}
                      </div>
                    )}
                    {executionStatus.completion_time && (
                      <div className="flex items-center mt-1">
                        <Check className="h-4 w-4 mr-1" />
                        Completed: {new Date(executionStatus.completion_time).toLocaleString()}
                      </div>
                    )}
                    {executionStatus.operator_name && (
                      <div className="flex items-center mt-1">
                        <FormInput className="h-4 w-4 mr-1" />
                        Performed by: {executionStatus.operator_name}
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="mt-4 md:mt-0">
                  {!isVerified ? (
                    <div className="flex flex-col md:flex-row gap-2">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button disabled={!canVerify}>
                            <Verified className="mr-2 h-4 w-4" />
                            Verify & Approve
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Verify Test Results</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to verify and approve these test results?
                              This action indicates that you have reviewed the results and confirm they meet quality standards.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => verifyTestResults()}>
                              Verify & Approve
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                      
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="outline" 
                            disabled={!canVerify}
                          >
                            <X className="mr-2 h-4 w-4" />
                            Reject
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Reject Test Results</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to reject these test results?
                              Please provide a reason for rejection.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <Textarea 
                            placeholder="Reason for rejection" 
                            className="my-4" 
                          />
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => rejectTestResults()}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Reject Results
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Badge className="px-2 py-1">
                        <Check className="mr-2 h-4 w-4" />
                        Verified
                      </Badge>
                      <Button variant="outline" onClick={() => setReportDialogOpen(true)}>
                        <FileText className="mr-2 h-4 w-4" />
                        View Report
                      </Button>
                    </div>
                  )}
                </div>
              </div>
              
              <div>
                <h3 className="font-medium mb-3">Test Results</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Parameter</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Requirement</TableHead>
                      <TableHead>Result</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {method.parameters.map((param) => {
                      const result = results.find(r => r.parameter_id === param.id);
                      const requirement = method.requirements.find(r => r.parameter === param.name);
                      const meetsRequirement = requirement 
                        ? computedRequirementResults[requirement.id] 
                        : undefined;
                      
                      return (
                        <TableRow key={param.id}>
                          <TableCell className="font-medium">{param.name}</TableCell>
                          <TableCell>
                            {result?.value || 'Not set'}
                            {param.unit && <span className="text-muted-foreground ml-1">{param.unit}</span>}
                          </TableCell>
                          <TableCell>{requirement?.criteria || 'No requirement'}</TableCell>
                          <TableCell>
                            {meetsRequirement !== undefined ? (
                              meetsRequirement ? (
                                <Badge variant="outline" className="bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-300">
                                  Pass
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-300">
                                  Fail
                                </Badge>
                              )
                            ) : (
                              <span className="text-muted-foreground">N/A</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    
                    {Object.entries(calculationResults).map(([name, value], idx) => {
                      const requirement = method.requirements.find(r => r.parameter === name);
                      const meetsRequirement = requirement 
                        ? computedRequirementResults[requirement.id] 
                        : undefined;
                      const calculation = method.calculations.find(c => c.output.name === name);
                      
                      return (
                        <TableRow key={`calc-${idx}`}>
                          <TableCell className="font-medium">
                            {name}
                            <span className="text-xs text-muted-foreground block">
                              (Calculated)
                            </span>
                          </TableCell>
                          <TableCell>
                            {value.toFixed(4)}
                            {calculation?.output.unit && (
                              <span className="text-muted-foreground ml-1">
                                {calculation.output.unit}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>{requirement?.criteria || 'No requirement'}</TableCell>
                          <TableCell>
                            {meetsRequirement !== undefined ? (
                              meetsRequirement ? (
                                <Badge variant="outline" className="bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-300">
                                  Pass
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-300">
                                  Fail
                                </Badge>
                              )
                            ) : (
                              <span className="text-muted-foreground">N/A</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              
              <div>
                <h3 className="font-medium mb-3">Verification Notes</h3>
                <Textarea 
                  placeholder="Add verification notes here..."
                  disabled={isVerified}
                  rows={4}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };
  
  // Render the test report dialog
  const renderReportDialog = () => {
    if (!method) return null;
    
    return (
      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Test Report</DialogTitle>
            <DialogDescription>
              Preview and export test report as PDF
            </DialogDescription>
          </DialogHeader>
          
          <div id="test-report" className="p-4 bg-white">
            <div className="text-center border-b pb-4 mb-6">
              <h2 className="text-2xl font-bold">{method.name} - Test Report</h2>
              <p className="text-muted-foreground">Report generated on {new Date().toLocaleDateString()}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="space-y-2">
                <p><strong>Test Code:</strong> {method.code}</p>
                <p><strong>Status:</strong> {executionStatus.status}</p>
                <p><strong>Start Time:</strong> {executionStatus.start_time 
                  ? new Date(executionStatus.start_time).toLocaleString() 
                  : 'N/A'}</p>
                <p><strong>Completion Time:</strong> {executionStatus.completion_time 
                  ? new Date(executionStatus.completion_time).toLocaleString() 
                  : 'N/A'}</p>
              </div>
              
              <div className="space-y-2">
                <p><strong>Performed By:</strong> {executionStatus.operator_name || 'N/A'}</p>
                <p><strong>Verified By:</strong> {executionStatus.verifier_name || 'N/A'}</p>
                <p><strong>Verification Time:</strong> {executionStatus.verification_time 
                  ? new Date(executionStatus.verification_time).toLocaleString() 
                  : 'N/A'}</p>
              </div>
            </div>
            
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">Test Results</h3>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-muted">
                    <th className="border p-2 text-left">Parameter</th>
                    <th className="border p-2 text-left">Value</th>
                    <th className="border p-2 text-left">Requirement</th>
                    <th className="border p-2 text-left">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {method.parameters.map((param) => {
                    const result = results.find(r => r.parameter_id === param.id);
                    const requirement = method.requirements.find(r => r.parameter === param.name);
                    const meetsRequirement = requirement 
                      ? computedRequirementResults[requirement.id] 
                      : undefined;
                    
                    return (
                      <tr key={param.id}>
                        <td className="border p-2">{param.name}</td>
                        <td className="border p-2">
                          {result?.value || 'Not set'}
                          {param.unit && <span className="text-muted-foreground ml-1">{param.unit}</span>}
                        </td>
                        <td className="border p-2">{requirement?.criteria || 'No requirement'}</td>
                        <td className="border p-2">
                          {meetsRequirement !== undefined ? (
                            meetsRequirement ? 'Pass' : 'Fail'
                          ) : 'N/A'}
                        </td>
                      </tr>
                    );
                  })}
                  
                  {Object.entries(calculationResults).map(([name, value], idx) => {
                    const requirement = method.requirements.find(r => r.parameter === name);
                    const meetsRequirement = requirement 
                      ? computedRequirementResults[requirement.id] 
                      : undefined;
                    const calculation = method.calculations.find(c => c.output.name === name);
                    
                    return (
                      <tr key={`calc-${idx}`}>
                        <td className="border p-2">
                          {name} (Calculated)
                        </td>
                        <td className="border p-2">
                          {value.toFixed(4)}
                          {calculation?.output.unit && (
                            <span className="text-muted-foreground ml-1">
                              {calculation.output.unit}
                            </span>
                          )}
                        </td>
                        <td className="border p-2">{requirement?.criteria || 'No requirement'}</td>
                        <td className="border p-2">
                          {meetsRequirement !== undefined ? (
                            meetsRequirement ? 'Pass' : 'Fail'
                          ) : 'N/A'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">Test Execution Steps</h3>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-muted">
                    <th className="border p-2 text-left">Step</th>
                    <th className="border p-2 text-left">Description</th>
                    <th className="border p-2 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {method.steps.map((step, index) => (
                    <tr key={step.id}>
                      <td className="border p-2">{index + 1}</td>
                      <td className="border p-2">{step.description}</td>
                      <td className="border p-2">{step.completed ? 'Completed' : 'Not completed'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">Notes</h3>
              <p className="border p-3 min-h-[100px]">
                {results.some(r => r.notes) 
                  ? results
                      .filter(r => r.notes)
                      .map(r => `${r.parameter_name}: ${r.notes}`)
                      .join('\n\n')
                  : 'No notes provided'
                }
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-8 mt-12">
              <div className="border-t pt-2">
                <p className="font-medium">Performed by</p>
                <p>{executionStatus.operator_name || '_____________________'}</p>
                <p className="text-sm text-muted-foreground">
                  Date: {executionStatus.start_time 
                    ? new Date(executionStatus.start_time).toLocaleDateString() 
                    : '_____________________'}
                </p>
              </div>
              
              <div className="border-t pt-2">
                <p className="font-medium">Verified by</p>
                <p>{executionStatus.verifier_name || '_____________________'}</p>
                <p className="text-sm text-muted-foreground">
                  Date: {executionStatus.verification_time 
                    ? new Date(executionStatus.verification_time).toLocaleDateString() 
                    : '_____________________'}
                </p>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportDialogOpen(false)}>
              Close
            </Button>
            <Button onClick={generateReport}>
              <Download className="mr-2 h-4 w-4" />
              Export as PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  };
  
  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading test method...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">
            <Eye className="h-4 w-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="execution">
            <Play className="h-4 w-4 mr-2" />
            Execution
          </TabsTrigger>
          <TabsTrigger value="calculations">
            <Calculator className="h-4 w-4 mr-2" />
            Calculations
          </TabsTrigger>
          <TabsTrigger value="verification">
            <Verified className="h-4 w-4 mr-2" />
            Verification
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-4">
          {renderOverviewTab()}
        </TabsContent>
        
        <TabsContent value="execution" className="space-y-4">
          {renderExecutionTab()}
        </TabsContent>
        
        <TabsContent value="calculations" className="space-y-4">
          {renderCalculationsTab()}
        </TabsContent>
        
        <TabsContent value="verification" className="space-y-4">
          {renderVerificationTab()}
        </TabsContent>
      </Tabs>
      
      {/* Report Dialog */}
      {renderReportDialog()}
    </div>
  );
};

// Helper component for displaying execution status badges
const ExecutionStatusBadge = ({ status }: { status: ExecutionStatus['status'] }) => {
  switch (status) {
    case 'not_started':
      return (
        <Badge variant="outline" className="bg-muted text-muted-foreground">
          <Clock className="h-3 w-3 mr-1" />
          Not Started
        </Badge>
      );
    case 'in_progress':
      return (
        <Badge variant="outline" className="bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
          <Play className="h-3 w-3 mr-1" />
          In Progress
        </Badge>
      );
    case 'paused':
      return (
        <Badge variant="outline" className="bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
          <StopCircle className="h-3 w-3 mr-1" />
          Paused
        </Badge>
      );
    case 'completed':
      return (
        <Badge variant="outline" className="bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300">
          <Check className="h-3 w-3 mr-1" />
          Completed
        </Badge>
      );
    case 'verified':
      return (
        <Badge variant="default">
          <Verified className="h-3 w-3 mr-1" />
          Verified
        </Badge>
      );
    case 'rejected':
      return (
        <Badge variant="destructive">
          <X className="h-3 w-3 mr-1" />
          Rejected
        </Badge>
      );
    default:
      return null;
  }
};