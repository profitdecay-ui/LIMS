import React from 'react';
import { Helmet } from 'react-helmet';
import { useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, CalendarClock, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'wouter';

interface Timepoint {
  id: number;
  studyId: number;
  month: number;
  dueDate: string;
  status: string;
  isPulled: boolean | null;
  pulledDate: string | null;
  pulledBy: number | null;
  notes: string | null;
}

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

const StabilityTimepointsPage: React.FC = () => {
  // Extract study ID from URL
  const [, params] = useRoute('/stability/studies/:id');
  const studyId = params?.id ? parseInt(params.id) : null;

  // Fetch stability study details
  const { 
    data: study, 
    isLoading: isStudyLoading, 
    error: studyError 
  } = useQuery<StabilityStudy>({
    queryKey: [`/api/stability/studies/${studyId}`],
    enabled: !!studyId,
    staleTime: 60000,
  });

  // Fetch timepoints for the study
  const { 
    data: timepoints, 
    isLoading: isTimepointsLoading, 
    error: timepointsError 
  } = useQuery<Timepoint[]>({
    queryKey: [`/api/stability/studies/${studyId}/timepoints`],
    enabled: !!studyId,
    staleTime: 60000,
  });

  if (isStudyLoading || isTimepointsLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (studyError || !study) {
    return (
      <div className="p-4 text-red-500">
        Error loading stability study. Please try again.
      </div>
    );
  }

  if (timepointsError) {
    return (
      <div className="p-4 text-red-500">
        Error loading timepoints. Please try again.
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Stability Timepoints | {study.studyCode} | Pharma LIMS</title>
      </Helmet>
      <div className="container py-6">
        <div className="mb-6">
          <Link to="/stability/studies">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Studies
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-semibold">Study Code</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{study.studyCode}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-semibold">Storage Conditions</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{study.storageConditions}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-semibold">Study Type</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center">
                <Badge 
                  className={`text-lg ${
                    study.studyType === 'accelerated' ? 'bg-amber-100 text-amber-800' : 
                    study.studyType === 'intermediate' ? 'bg-blue-100 text-blue-800' : 
                    'bg-green-100 text-green-800'
                  }`}
                >
                  {study.studyType.replace('_', ' ')}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Study Information</CardTitle>
              <CardDescription>Details about the stability study</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Start Date</p>
                  <p>{format(new Date(study.startDate), 'dd/MM/yyyy')}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">End Date</p>
                  <p>{study.endDate ? format(new Date(study.endDate), 'dd/MM/yyyy') : 'Not set'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Status</p>
                  <Badge className={`
                    ${study.status === 'active' ? 'bg-green-100 text-green-800' : 
                      study.status === 'completed' ? 'bg-blue-100 text-blue-800' : 
                      'bg-red-100 text-red-800'
                    }
                  `}>
                    {study.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Notes</p>
                  <p>{study.notes || 'No notes'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">Timepoints</h2>
          
          {timepoints && timepoints.length > 0 ? (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Month</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Pulled</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {timepoints.map((timepoint) => (
                      <TableRow key={timepoint.id}>
                        <TableCell>
                          <span className="font-medium">{timepoint.month}</span>
                        </TableCell>
                        <TableCell>
                          {format(new Date(timepoint.dueDate), 'dd/MM/yyyy')}
                        </TableCell>
                        <TableCell>
                          <Badge className={`
                            ${timepoint.status === 'scheduled' ? 'bg-blue-100 text-blue-800' : 
                              timepoint.status === 'in_progress' ? 'bg-amber-100 text-amber-800' : 
                              timepoint.status === 'completed' ? 'bg-green-100 text-green-800' : 
                              'bg-red-100 text-red-800'
                            }
                          `}>
                            {timepoint.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {timepoint.isPulled ? 
                            <span className="text-green-600 font-medium">Yes</span> : 
                            <span className="text-slate-500">No</span>
                          }
                        </TableCell>
                        <TableCell>
                          <span className="truncate max-w-[200px] inline-block">
                            {timepoint.notes || '-'}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed">
              <CardHeader>
                <CardTitle>No timepoints found</CardTitle>
                <CardDescription>No timepoints have been set up for this study</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center py-6">
                <CalendarClock className="h-16 w-16 text-muted-foreground opacity-50" />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
};

export default StabilityTimepointsPage;