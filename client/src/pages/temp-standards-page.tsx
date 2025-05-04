import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Plus, Filter, FileText, RefreshCcw, GitCompare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';
import NewStandardForm from '../components/standards/NewStandardForm';
import StandardDetailDialog from '../components/standards/StandardDetailDialog';
import { MainLayout } from '@/components/layout';

export default function StandardsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedStandardId, setSelectedStandardId] = useState<number | undefined>(undefined);
  const { toast } = useToast();
  const [location, setLocation] = useLocation();

  // Define Standard type
  interface Standard {
    id: number;
    code: string;
    name: string;
    version: string;
    status: string;
    createdAt: string;
    details?: string;
    requirements?: string;
    productId?: number;
    formulationId?: number;
  }

  // Fetch standards data
  const { data: standards = [], isLoading, error, refetch } = useQuery<Standard[]>({
    queryKey: ['/api/standards'],
    queryFn: async () => {
      const response = await fetch('/api/standards');
      return response.json();
    },
    retry: 1,
  });

  if (error) {
    console.error('Error fetching standards:', error);
  }

  // Filter standards based on search term and status
  const filteredStandards = standards.filter((standard: Standard) => {
    const matchesSearch = 
      searchTerm === '' || 
      standard.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      standard.name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = 
      statusFilter === 'all' || 
      standard.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const handleCreateNew = () => {
    setSelectedStandardId(undefined);
    setEditModalOpen(true);
  };

  const handleEdit = (standardId: number) => {
    setSelectedStandardId(standardId);
    setEditModalOpen(true);
  };

  const handleView = (standardId: number) => {
    setSelectedStandardId(standardId);
    setDetailDialogOpen(true);
  };

  const handleStatusChange = (status: string) => {
    setStatusFilter(status);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <Badge className="bg-green-500">
            Active
          </Badge>
        );
      case 'draft':
        return (
          <Badge variant="outline" className="border-yellow-500 text-yellow-500">
            Draft
          </Badge>
        );
      case 'review':
        return (
          <Badge className="bg-blue-500">
            Under Review
          </Badge>
        );
      case 'archived':
        return (
          <Badge variant="outline" className="border-gray-500 text-gray-500">
            Archived
          </Badge>
        );
      case 'expired':
        return (
          <Badge className="bg-red-500">
            Expired
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            {status}
          </Badge>
        );
    }
  };

  return (
    <MainLayout>
      <div className="container mx-auto py-6">
        <Helmet>
          <title>Standards Management | Pharma LIMS</title>
        </Helmet>
        
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Standards Management</h1>
            <p className="text-muted-foreground">
              Manage product specifications, testing methods, and quality standards
            </p>
          </div>
          <div className="flex space-x-3">
            <Button 
              variant="outline" 
              onClick={() => setLocation('/standards/product-comparison')}
            >
              <GitCompare className="mr-2 h-4 w-4" />
              Compare Product Standards
            </Button>
            <Button onClick={handleCreateNew}>
              <Plus className="mr-2 h-4 w-4" />
              New Standard
            </Button>
          </div>
        </div>

        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle>Standard Documentation</CardTitle>
            <CardDescription>
              Search, filter and manage standard operating procedures and test methods
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search standards..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="w-full sm:w-48">
                <Select
                  value={statusFilter}
                  onValueChange={handleStatusChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="review">Under Review</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                    <SelectItem value="expired">Expired</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button variant="outline" onClick={() => refetch()}>
                <RefreshCcw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
            </div>

            {isLoading ? (
              <div className="flex justify-center items-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
              </div>
            ) : filteredStandards.length === 0 ? (
              <div className="text-center p-8 border rounded-lg">
                <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">No standards found</h3>
                <p className="text-muted-foreground">
                  {searchTerm || statusFilter !== 'all' 
                    ? "Try adjusting your search or filter settings"
                    : "Create your first standard to get started"}
                </p>
                {searchTerm || statusFilter !== 'all' ? (
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={() => {
                      setSearchTerm('');
                      setStatusFilter('all');
                    }}
                  >
                    Clear filters
                  </Button>
                ) : (
                  <Button 
                    className="mt-4"
                    onClick={handleCreateNew}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Create Standard
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="py-3 px-4 text-left">Code</th>
                      <th className="py-3 px-4 text-left">Name</th>
                      <th className="py-3 px-4 text-left">Version</th>
                      <th className="py-3 px-4 text-left">Status</th>
                      <th className="py-3 px-4 text-left">Created</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStandards.map((standard: Standard) => (
                      <tr 
                        key={standard.id} 
                        className="border-b hover:bg-muted/50 cursor-pointer"
                        onClick={() => handleView(standard.id)}
                      >
                        <td className="py-3 px-4 font-medium">{standard.code}</td>
                        <td className="py-3 px-4">{standard.name}</td>
                        <td className="py-3 px-4">{standard.version}</td>
                        <td className="py-3 px-4">
                          {getStatusBadge(standard.status)}
                        </td>
                        <td className="py-3 px-4">
                          {new Date(standard.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex justify-end space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleView(standard.id);
                              }}
                            >
                              View
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEdit(standard.id);
                              }}
                            >
                              Edit
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit Modal */}
        <NewStandardForm
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          standardId={selectedStandardId}
          onSuccess={() => {
            refetch();
            toast({
              title: selectedStandardId ? "Standard updated" : "Standard created",
              description: selectedStandardId 
                ? "The standard has been updated successfully" 
                : "A new standard has been created successfully",
            });
          }}
        />

        {/* Detail Dialog */}
        <StandardDetailDialog
          open={detailDialogOpen}
          onOpenChange={setDetailDialogOpen}
          standardId={selectedStandardId}
          onEdit={() => {
            setDetailDialogOpen(false);
            setEditModalOpen(true);
          }}
        />
      </div>
    </MainLayout>
  );
}