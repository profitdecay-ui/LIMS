import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { toast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';
import QuillEditor from '../QuillEditor';
import axios from 'axios';

interface TestMethodStandardFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  standardId?: number;
  onSuccess?: () => void;
}

interface Formulation {
  id: number | string;
  code: string;
  description: string;
  status: string;
}

const TestMethodStandardForm: React.FC<TestMethodStandardFormProps> = ({
  open,
  onOpenChange,
  standardId,
  onSuccess
}) => {
  const [loading, setLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(!standardId);
  const [, navigate] = useLocation();

  // Form state
  const [productName, setProductName] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [testMethodName, setTestMethodName] = useState('');
  const [version, setVersion] = useState('1.0');
  const [effectiveDate, setEffectiveDate] = useState('');
  const [status, setStatus] = useState('active');
  
  // Formulations
  const [formulations, setFormulations] = useState<Formulation[]>([]);
  
  // Rich text editors content
  const [requirementsContent, setRequirementsContent] = useState('');
  const [specificationsContent, setSpecificationsContent] = useState('');
  
  // People
  const [preparedBy, setPreparedBy] = useState('');
  const [reviewedBy, setReviewedBy] = useState('');
  const [approvedBy, setApprovedBy] = useState('');

  useEffect(() => {
    if (standardId && open) {
      fetchStandardData();
    } else {
      resetForm();
    }
    
    setIsCreating(!standardId);
  }, [standardId, open]);

  const fetchStandardData = async () => {
    setLoading(true);
    try {
      // Use the standard API endpoint for existing standards
      const response = await axios.get(`/api/standards/${standardId}`);
      if (response.status === 200) {
        const data = response.data;
        // Populate form with data
        setProductName(data.productName || '');
        setDocumentNumber(data.code || '');
        setTestMethodName(data.name || '');
        setVersion(data.version || '1.0');
        setEffectiveDate(data.effectiveDate?.split('T')[0] || '');
        setStatus(data.status || 'active');
        setRequirementsContent(data.requirements || '');
        setSpecificationsContent(data.details || '');
        setPreparedBy(data.preparedBy || '');
        setReviewedBy(data.reviewedBy || '');
        setApprovedBy(data.approvedBy || '');
        
        // Load formulations if available
        if (data.formulations) {
          setFormulations(data.formulations);
        }
      } else {
        toast({
          title: 'Error',
          description: 'Failed to load standard data',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error loading standard:', error);
      toast({
        title: 'Error',
        description: 'An error occurred while loading data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setProductName('');
    setDocumentNumber('');
    setTestMethodName('');
    setVersion('1.0');
    setEffectiveDate('');
    setStatus('active');
    setRequirementsContent('');
    setSpecificationsContent('');
    setPreparedBy('');
    setReviewedBy('');
    setApprovedBy('');
    setFormulations([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const today = new Date().toISOString().split('T')[0];
    
    const standardData = {
      productName,
      code: documentNumber,
      name: testMethodName,
      version,
      effectiveDate: effectiveDate || today,
      status,
      requirements: requirementsContent,
      details: specificationsContent,
      preparedBy,
      reviewedBy,
      approvedBy,
      formulations: formulations.map(f => f.id)
    };

    try {
      let response;
      const apiEndpoint = isCreating 
        ? '/api/test-method-standards' 
        : `/api/test-method-standards/${standardId}`;
      
      const method = isCreating ? 'POST' : 'PUT';
      
      response = await axios({
        method,
        url: apiEndpoint,
        data: standardData,
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.status === 200 || response.status === 201) {
        const result = response.data;
        toast({
          title: isCreating ? 'Standard Created' : 'Standard Updated',
          description: isCreating ? 'New test method standard has been created successfully' : 'Test method standard has been updated successfully',
        });
        
        if (onSuccess) {
          onSuccess();
        }
        
        onOpenChange(false);
        
        if (isCreating && result.id) {
          navigate(`/standards/${result.id}`);
        }
      } else {
        toast({
          title: 'Error',
          description: response.data?.message || 'Failed to save test method standard',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error saving test method standard:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddFormulation = () => {
    // This would typically open a dialog to select formulations
    // For now, we'll just add a dummy formulation
    setFormulations([
      ...formulations,
      {
        id: Math.random().toString(),
        code: `F-${Math.floor(Math.random() * 1000)}`,
        description: 'New formulation',
        status: 'active'
      }
    ]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isCreating ? 'Create New Test Method Standard' : 'Edit Test Method Standard'}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Test Method Standard Initialization</h2>
              {/* Logo would go here */}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label htmlFor="productName" className="block font-semibold mb-1">Product Name:</label>
                <Input 
                  id="productName" 
                  value={productName} 
                  onChange={(e) => setProductName(e.target.value)} 
                  className="w-full"
                  required
                />
              </div>
              <div>
                <label htmlFor="documentNumber" className="block font-semibold mb-1">Document Number:</label>
                <Input 
                  id="documentNumber" 
                  value={documentNumber} 
                  onChange={(e) => setDocumentNumber(e.target.value)} 
                  className="w-full"
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label htmlFor="testMethodName" className="block font-semibold mb-1">Test Method Name:</label>
                <Input 
                  id="testMethodName" 
                  value={testMethodName} 
                  onChange={(e) => setTestMethodName(e.target.value)} 
                  className="w-full"
                  required
                />
              </div>
              <div>
                <label htmlFor="version" className="block font-semibold mb-1">Version:</label>
                <Input 
                  id="version" 
                  value={version} 
                  onChange={(e) => setVersion(e.target.value)} 
                  className="w-full"
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label htmlFor="effectiveDate" className="block font-semibold mb-1">Effective Date:</label>
                <Input 
                  id="effectiveDate" 
                  type="date" 
                  value={effectiveDate} 
                  onChange={(e) => setEffectiveDate(e.target.value)} 
                  className="w-full"
                  required
                />
              </div>
              <div>
                <label htmlFor="status" className="block font-semibold mb-1">Status:</label>
                <select 
                  id="status" 
                  value={status} 
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md"
                  required
                >
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="review">Under Review</option>
                  <option value="obsolete">Obsolete</option>
                </select>
              </div>
            </div>
            
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-2">Applicable Formulations</h3>
              <table className="w-full border-collapse mb-4">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border p-2 text-left">Formulation Code</th>
                    <th className="border p-2 text-left">Description</th>
                    <th className="border p-2 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {formulations.length > 0 ? (
                    formulations.map((formulation) => (
                      <tr key={formulation.id}>
                        <td className="border p-2">{formulation.code}</td>
                        <td className="border p-2">{formulation.description}</td>
                        <td className="border p-2">
                          <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs">
                            {formulation.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="border p-2 text-center text-gray-500">
                        No formulations added
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              <Button type="button" variant="outline" onClick={handleAddFormulation}>
                Add Formulation
              </Button>
            </div>
            
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-2">Test Method Standard Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="requirements" className="block font-semibold mb-1">
                    Dissolution Requirements:
                  </label>
                  <div className="border rounded-md overflow-hidden">
                    <QuillEditor
                      value={requirementsContent}
                      onChange={(content) => {
                        setRequirementsContent(content);
                      }}
                      height={300}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="specifications" className="block font-semibold mb-1">
                    Detailed Specifications:
                  </label>
                  <div className="border rounded-md overflow-hidden">
                    <QuillEditor
                      value={specificationsContent}
                      onChange={(content) => {
                        setSpecificationsContent(content);
                      }}
                      height={300}
                    />
                  </div>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div>
                <label htmlFor="preparedBy" className="block font-semibold mb-1">Prepared By:</label>
                <Input 
                  id="preparedBy" 
                  value={preparedBy} 
                  onChange={(e) => setPreparedBy(e.target.value)} 
                  className="w-full"
                />
              </div>
              <div>
                <label htmlFor="reviewedBy" className="block font-semibold mb-1">Reviewed By:</label>
                <Input 
                  id="reviewedBy" 
                  value={reviewedBy} 
                  onChange={(e) => setReviewedBy(e.target.value)} 
                  className="w-full"
                />
              </div>
              <div>
                <label htmlFor="approvedBy" className="block font-semibold mb-1">Approved By:</label>
                <Input 
                  id="approvedBy" 
                  value={approvedBy} 
                  onChange={(e) => setApprovedBy(e.target.value)} 
                  className="w-full"
                />
              </div>
            </div>
          </div>
          
          <div className="flex justify-end space-x-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : (isCreating ? 'Create Standard' : 'Update Standard')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TestMethodStandardForm;