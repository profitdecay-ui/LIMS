import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { MainLayout } from '@/components/layout';
import ProductStandardsComparison from '@/components/standards/ProductStandardsComparison';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, ArrowLeft } from 'lucide-react';
import { useLocation } from 'wouter';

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

export default function ProductStandardsComparisonPage() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Fetch products
  const { data: products = [], isLoading: productsLoading, error: productsError } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await fetch('/api/products');
      if (!response.ok) throw new Error('Failed to fetch products');
      return response.json();
    },
  });
  
  // Fetch standards
  const { data: standards = [], isLoading: standardsLoading, error: standardsError } = useQuery<Standard[]>({
    queryKey: ['standards-comparison'],
    queryFn: async () => {
      const response = await fetch('/api/standards/comparison');
      if (!response.ok) throw new Error('Failed to fetch standards');
      return response.json();
    },
  });
  
  // Fetch users
  const { data: users = [], isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await fetch('/api/users');
      if (!response.ok) return []; // Don't throw error, just use empty array
      return response.json();
    },
  });
  
  const isLoading = productsLoading || standardsLoading || usersLoading;
  const error = productsError || standardsError;
  
  return (
    <MainLayout>
      <Helmet>
        <title>Product Standards Comparison</title>
      </Helmet>
      
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <Button 
              variant="ghost" 
              onClick={() => setLocation('/temp-standards')}
              className="mr-2"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <h1 className="text-2xl font-bold">Product Standards Comparison</h1>
          </div>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Compare Standard Versions</CardTitle>
            <CardDescription>
              Select a product to compare different versions of its standards
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center items-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2">Loading data...</span>
              </div>
            ) : error ? (
              <Alert variant="destructive">
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>
                  Failed to load data. Please try again later.
                </AlertDescription>
              </Alert>
            ) : (
              <ProductStandardsComparison 
                products={products} 
                standards={standards} 
                users={users}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}