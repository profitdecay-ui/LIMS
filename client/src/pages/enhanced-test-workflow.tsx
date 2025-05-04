import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MainLayout } from '@/components/layout';
import { TestMethodExecutionView } from '@/components/testing/TestMethodExecutionView';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { AlertTriangle, CheckCircle, FileText, Beaker, ListChecks } from 'lucide-react';

// Sample test method data for demonstration
const sampleTestMethod = {
  id: 1,
  code: 'TM-HPLC-001',
  name: 'HPLC Analysis of Active Pharmaceutical Ingredients',
  description: 'Standard test method for quantitative determination of active pharmaceutical ingredients using High-Performance Liquid Chromatography (HPLC).',
  status: 'active',
  steps: [
    {
      id: 1,
      order: 1,
      description: 'Prepare mobile phase by mixing 70% acetonitrile and 30% water, then filter through a 0.45 μm membrane filter.',
      estimated_time: 15,
      precautions: 'Handle acetonitrile with care. Use appropriate PPE including gloves and eye protection.',
      completed: false
    },
    {
      id: 2,
      order: 2,
      description: 'Prepare standard solutions by dissolving reference standard in diluent to achieve concentrations of 0.01, 0.05, 0.1, 0.5, and 1.0 mg/mL.',
      estimated_time: 20,
      completed: false
    },
    {
      id: 3,
      order: 3,
      description: 'Prepare sample solution by accurately weighing about 50 mg of sample and transferring to a 50 mL volumetric flask. Dilute to volume with diluent.',
      estimated_time: 15,
      completed: false
    },
    {
      id: 4,
      order: 4,
      description: 'Set up HPLC system with C18 column (150 mm x 4.6 mm, 5 μm). Set flow rate to 1.0 mL/min, column temperature at 30°C, and detector wavelength at 254 nm.',
      estimated_time: 10,
      completed: false
    },
    {
      id: 5,
      order: 5,
      description: 'Inject 20 μL of each standard solution and record the chromatograms. Validate system suitability.',
      estimated_time: 40,
      completed: false
    },
    {
      id: 6,
      order: 6,
      description: 'Inject 20 μL of sample solution and record the chromatogram.',
      estimated_time: 10,
      completed: false
    }
  ],
  parameters: [
    {
      id: 1,
      name: 'Retention Time',
      type: 'numeric',
      unit: 'min',
      min_value: 2.0,
      max_value: 4.0,
      required: true,
      description: 'Time taken for the analyte to pass through the column'
    },
    {
      id: 2,
      name: 'Peak Area',
      type: 'numeric',
      unit: 'mAU·s',
      required: true,
      description: 'Area under the chromatographic peak'
    },
    {
      id: 3,
      name: 'Standard Concentration',
      type: 'numeric',
      unit: 'mg/mL',
      default_value: 0.1,
      required: true,
      description: 'Concentration of the reference standard solution'
    },
    {
      id: 4,
      name: 'Sample Weight',
      type: 'numeric',
      unit: 'mg',
      required: true,
      description: 'Weight of the sample used for analysis'
    },
    {
      id: 5,
      name: 'Final Volume',
      type: 'numeric',
      unit: 'mL',
      default_value: 50.0,
      required: true,
      description: 'Final volume of the sample solution'
    }
  ],
  equipment: [
    {
      id: 1,
      name: 'HPLC System',
      code: 'EQ-HPLC-001',
      category: 'Analytical',
      calibration_required: true,
      calibration_expiry: '2025-09-30'
    },
    {
      id: 2,
      name: 'Analytical Balance',
      code: 'EQ-BAL-003',
      category: 'Weighing',
      calibration_required: true,
      calibration_expiry: '2025-06-15'
    },
    {
      id: 3,
      name: 'Ultrasonic Bath',
      code: 'EQ-SON-002',
      category: 'Sample Preparation',
      calibration_required: false
    }
  ],
  requirements: [
    {
      id: 1,
      parameter: 'System Suitability',
      criteria: 'RSD of five replicate injections must be < 2.0%',
      importance: 'critical'
    },
    {
      id: 2,
      parameter: 'API Content',
      criteria: 'between 95.0% and 105.0% of the labeled amount',
      importance: 'critical'
    },
    {
      id: 3,
      parameter: 'Retention Time',
      criteria: 'between 2.5 and 3.5 minutes',
      importance: 'major'
    }
  ],
  calculations: [
    {
      id: 1,
      name: 'API Content Calculation',
      formula: '(Peak Area / Standard Peak Area) * (Standard Concentration / Sample Concentration) * 100',
      description: 'Calculate the percentage of active pharmaceutical ingredient in the sample',
      inputs: ['Peak Area', 'Standard Peak Area', 'Standard Concentration', 'Sample Concentration'],
      output: {
        name: 'API Content',
        unit: '%'
      }
    },
    {
      id: 2,
      name: 'Sample Concentration',
      formula: 'Sample Weight / Final Volume',
      description: 'Calculate the concentration of the sample solution',
      inputs: ['Sample Weight', 'Final Volume'],
      output: {
        name: 'Sample Concentration',
        unit: 'mg/mL'
      }
    }
  ]
};

const EnhancedTestWorkflowPage: React.FC = () => {
  const { toast } = useToast();
  const [selectedMethod, setSelectedMethod] = useState<any>(null);
  
  // In a real application, this would be a query to fetch available test methods
  const { data: availableMethods, isLoading, error } = useQuery({
    queryKey: ['/api/test-methods'],
    queryFn: async () => {
      // Simulate API call with sample data
      await new Promise(resolve => setTimeout(resolve, 1000));
      return [
        {
          id: 1,
          code: 'TM-HPLC-001',
          name: 'HPLC Analysis of Active Pharmaceutical Ingredients',
          category: 'Analytical',
          status: 'active'
        },
        {
          id: 2,
          code: 'TM-DISS-002',
          name: 'Dissolution Testing for Tablets',
          category: 'Physical',
          status: 'active'
        },
        {
          id: 3,
          code: 'TM-FTIR-003',
          name: 'FTIR Identification of Raw Materials',
          category: 'Spectroscopic',
          status: 'draft'
        }
      ];
    }
  });
  
  const handleSelectMethod = (methodId: string) => {
    const id = parseInt(methodId, 10);
    
    // In a real application, we would fetch the detailed method data
    // For demo, we'll use the sample data
    setSelectedMethod(sampleTestMethod);
    
    toast({
      title: 'Test Method Selected',
      description: `Test method ${id} has been loaded successfully.`,
    });
  };
  
  const handleSaveResults = (results: any[]) => {
    console.log('Results saved:', results);
    
    // In a real application, we would save these to the server
    toast({
      title: 'Results Saved',
      description: 'Test results have been saved successfully.',
    });
  };
  
  const handleUpdateStatus = (status: any) => {
    console.log('Status updated:', status);
    
    // In a real application, we would update the status on the server
    toast({
      title: 'Status Updated',
      description: `Test status has been updated to ${status.status.replace('_', ' ')}.`,
    });
  };
  
  return (
    <MainLayout>
      <div className="container px-4 py-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Enhanced Test Workflow</h1>
            <p className="text-muted-foreground">
              Execute and track laboratory test methods with advanced features
            </p>
          </div>
          
          {selectedMethod && (
            <div className="flex space-x-2 mt-4 md:mt-0">
              <Button variant="outline">
                <FileText className="mr-2 h-4 w-4" />
                View History
              </Button>
              <Button variant="default">
                <CheckCircle className="mr-2 h-4 w-4" />
                New Test
              </Button>
            </div>
          )}
        </div>
        
        {!selectedMethod ? (
          <Card>
            <CardHeader>
              <CardTitle>Select Test Method</CardTitle>
              <CardDescription>
                Choose a test method to execute from the available methods
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : error ? (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>
                    Failed to load test methods. Please try again later.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-4">
                  <Select onValueChange={handleSelectMethod}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a test method" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableMethods && availableMethods.map((method: any) => (
                        <SelectItem key={method.id} value={method.id.toString()}>
                          {method.code} - {method.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                    {availableMethods && availableMethods.map((method: any) => (
                      <Card 
                        key={method.id}
                        className="cursor-pointer hover:bg-muted/20 transition-colors"
                        onClick={() => handleSelectMethod(method.id.toString())}
                      >
                        <CardHeader className="p-4">
                          <div className="flex items-start justify-between">
                            <div>
                              <CardTitle className="text-md">{method.name}</CardTitle>
                              <CardDescription>{method.code}</CardDescription>
                            </div>
                            <div>
                              <Beaker className="h-6 w-6 text-muted-foreground" />
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">{method.category}</span>
                            <div className={`px-2 py-1 rounded-full text-xs ${
                              method.status === 'active' 
                                ? 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300' 
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            }`}>
                              {method.status}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <TestMethodExecutionView 
            testMethod={selectedMethod}
            onSaveResults={handleSaveResults}
            onUpdateStatus={handleUpdateStatus}
          />
        )}
      </div>
    </MainLayout>
  );
};

export default EnhancedTestWorkflowPage;