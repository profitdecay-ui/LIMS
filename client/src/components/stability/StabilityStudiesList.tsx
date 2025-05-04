import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { apiRequest } from '@/lib/queryClient';
import { Badge } from '@/components/ui/badge';
import { Loader2, ChevronRight, CalendarIcon, ClipboardList } from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { DataTable } from '../shared/DataTable';
import { createColumnHelper } from '@tanstack/react-table';
import { Link } from "wouter";

// Define the schema for creating a stability study
const stabilityStudySchema = z.object({
  batchId: z.number({
    required_error: "Batch ID is required"
  }),
  studyCode: z.string().min(3, "Study code must be at least 3 characters"),
  studyType: z.string({
    required_error: "Study type is required"
  }),
  startDate: z.string({
    required_error: "Start date is required"
  }),
  endDate: z.string().optional(),
  storageConditions: z.string({
    required_error: "Storage conditions are required"
  }),
  notes: z.string().optional(),
  createdBy: z.number()
});

type StabilityStudyFormValues = z.infer<typeof stabilityStudySchema>;

interface StabilityStudy {
  id: number;
  batchId: number;
  studyCode: string;
  studyType: string;
  startDate: string;
  endDate: string | null;
  storageConditions: string;
  status: string;
  notes: string | null;
  createdBy: number;
  createdAt: string;
}

interface ProductionBatch {
  id: number;
  batchNumber: string;
  formulationId: number;
  productName?: string;
  formulationName?: string;
}

const StabilityStudiesList: React.FC = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<ProductionBatch | null>(null);

  // Fetch stability studies
  const { data: studies, isLoading, error } = useQuery<StabilityStudy[]>({
    queryKey: ['/api/stability/studies'],
    staleTime: 60000,
  });

  // Fetch batches for dropdown
  const { data: batches } = useQuery<ProductionBatch[]>({
    queryKey: ['/api/batches'],
    staleTime: 60000,
  });

  // Create stability study mutation
  const createStudyMutation = useMutation({
    mutationFn: (values: StabilityStudyFormValues) => 
      apiRequest('/api/stability/studies', {
        method: 'POST',
        data: values
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/stability/studies'] });
      toast({ title: "Success", description: "Stability study created successfully" });
      setOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.response?.data?.message || "Failed to create stability study",
        variant: "destructive"
      });
    }
  });

  // Setup form
  const form = useForm<StabilityStudyFormValues>({
    resolver: zodResolver(stabilityStudySchema),
    defaultValues: {
      studyType: 'long_term',
      storageConditions: '25C/60%RH',
      notes: ''
    }
  });

  // Handle form submission
  const onSubmit = (values: StabilityStudyFormValues) => {
    // Add the current user's ID
    const userId = 1; // This would normally come from authentication context
    const data = {
      ...values,
      createdBy: userId
    };
    createStudyMutation.mutate(data);
  };

  // Define column helper
  const columnHelper = createColumnHelper<StabilityStudy>();

  // Define columns for the data table
  const columns = [
    columnHelper.accessor('studyCode', {
      header: 'Study Code',
      cell: info => <span className="font-medium">{info.getValue()}</span>
    }),
    columnHelper.accessor('studyType', {
      header: 'Type',
      cell: info => {
        const value = info.getValue();
        let color = 'bg-slate-100';
        if (value === 'accelerated') color = 'bg-amber-100 text-amber-800';
        if (value === 'intermediate') color = 'bg-blue-100 text-blue-800';
        if (value === 'long_term') color = 'bg-green-100 text-green-800';
        
        return <Badge variant="outline" className={`${color} capitalize`}>{value.replace('_', ' ')}</Badge>;
      }
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: info => format(new Date(info.getValue()), 'dd/MM/yyyy')
    }),
    columnHelper.accessor('storageConditions', {
      header: 'Storage Conditions',
      cell: info => info.getValue()
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => {
        const value = info.getValue();
        let color = 'bg-slate-100';
        if (value === 'active') color = 'bg-green-100 text-green-800';
        if (value === 'completed') color = 'bg-blue-100 text-blue-800';
        if (value === 'cancelled') color = 'bg-red-100 text-red-800';
        
        return <Badge className={`${color} capitalize`}>{value}</Badge>;
      }
    }),
    columnHelper.accessor('id', {
      header: '',
      cell: info => (
        <div className="flex justify-end">
          <Link to={`/stability/studies/${info.getValue()}`}>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      )
    })
  ];

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-red-500">
        Error loading stability studies. Please try again.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Stability Studies</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>Create New Study</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader>
              <DialogTitle>Create Stability Study</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="batchId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Production Batch</FormLabel>
                      <Select 
                        onValueChange={(value) => {
                          const batchId = parseInt(value);
                          field.onChange(batchId);
                          const batch = batches?.find(b => b.id === batchId) || null;
                          setSelectedBatch(batch);
                        }}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a batch" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {batches?.map(batch => (
                            <SelectItem key={batch.id} value={batch.id.toString()}>
                              {batch.batchNumber} {batch.productName && `- ${batch.productName}`}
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
                  name="studyCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Study Code</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="STB-001" 
                          {...field} 
                          value={field.value || ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="studyType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Study Type</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select study type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="accelerated">Accelerated</SelectItem>
                          <SelectItem value="intermediate">Intermediate</SelectItem>
                          <SelectItem value="long_term">Long Term</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Start Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value ? (
                                  format(new Date(field.value), "PP")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value ? new Date(field.value) : undefined}
                              onSelect={(date) => 
                                field.onChange(date ? format(date, 'yyyy-MM-dd') : '')
                              }
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="storageConditions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Storage Conditions</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select conditions" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="25C/60%RH">25°C/60% RH</SelectItem>
                            <SelectItem value="30C/65%RH">30°C/65% RH</SelectItem>
                            <SelectItem value="40C/75%RH">40°C/75% RH</SelectItem>
                            <SelectItem value="5C">5°C (Refrigerated)</SelectItem>
                            <SelectItem value="-20C">-20°C (Frozen)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Additional notes about this study" 
                          {...field} 
                          value={field.value || ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    type="submit"
                    disabled={createStudyMutation.isPending}
                  >
                    {createStudyMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Create Study
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {studies && studies.length > 0 ? (
        <DataTable 
          columns={columns} 
          data={studies}
          filterPlaceholder="Filter studies..."
        />
      ) : (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle>No stability studies found</CardTitle>
            <CardDescription>Get started by creating your first stability study</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center py-6">
            <ClipboardList className="h-16 w-16 text-muted-foreground opacity-50" />
          </CardContent>
          <CardFooter className="justify-center">
            <Button onClick={() => setOpen(true)}>
              Create New Study
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
};

export default StabilityStudiesList;