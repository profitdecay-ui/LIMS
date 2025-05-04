import { useState, useEffect, useRef } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { ProductTable } from '../components/products/ProductTable';
import { Button } from '@/components/ui/button';
import { Plus, Upload, Download, FileText } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Product } from '@shared/schema';

interface ActiveIngredient {
  id: number;
  name: string;
}

interface ProductFormData {
  code: string;
  name: string;
  sequence: number;
  registrationNumber: string;
  dosageForm: string;
  categoryId: number;
  description: string;
  attributes: {};
  status: string;
  responsiblePersonId?: number;
  adminId?: number;
  activeIngredients: { activeIngredientId: number; name: string; quantity: number; unit: string }[];
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [csvData, setCsvData] = useState('');
  const [importResults, setImportResults] = useState<{total: number, imported: number, errors: any[]} | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [formData, setFormData] = useState<ProductFormData>({
    code: '',
    name: '',
    sequence: 0,
    registrationNumber: '',
    dosageForm: '',
    categoryId: 1,
    description: '',
    attributes: {},
    status: 'draft',
    responsiblePersonId: undefined,
    adminId: undefined,
    activeIngredients: [],
  });
  const [availableIngredients, setAvailableIngredients] = useState<ActiveIngredient[]>([]);
  const [selectedIngredient, setSelectedIngredient] = useState<number>(0);
  const [quantity, setQuantity] = useState<string>("");
  const [unit, setUnit] = useState<string>("");
  const [newIngredientDialogOpen, setNewIngredientDialogOpen] = useState(false);
  const [newIngredientName, setNewIngredientName] = useState("");
  const [newIngredientCode, setNewIngredientCode] = useState("");
  const [newIngredientCAS, setNewIngredientCAS] = useState("");
  const [newIngredientDesc, setNewIngredientDesc] = useState("");
  const [auditReason, setAuditReason] = useState("");
  const [ingredientAuditReason, setIngredientAuditReason] = useState("");
  const [showAuditReason, setShowAuditReason] = useState(false);
  
  // Moving handleExport function inside the component
  const handleExport = async () => {
    try {
      const response = await fetch('/api/products?format=csv&reason=Manual+export+by+user');
      if (!response.ok) {
        throw new Error('Failed to export data');
      }
      
      // Get filename from content-disposition header if available
      const contentDisposition = response.headers.get('content-disposition');
      let filename = 'products.csv';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1];
        }
      }
      
      // Create a download link
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      
      // Clean up
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: 'Export Successful',
        description: 'Products data has been exported to CSV',
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: 'Export Failed',
        description: 'There was an error exporting the data',
        variant: 'destructive',
      });
    }
  };

  const handleCreateIngredient = async () => {
    try {
      // Validate required fields
      if (!newIngredientName || !newIngredientCode) {
        toast({
          title: "Missing Information",
          description: "Name and Code are required fields",
          variant: "destructive"
        });
        return;
      }

      // Check if audit reason is provided
      if (!ingredientAuditReason) {
        toast({
          title: "Missing Information",
          description: "Please provide a reason for this change (required for audit)",
          variant: "destructive"
        });
        return;
      }
      
      const response = await fetch("/api/active-ingredients", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: newIngredientName,
          code: newIngredientCode,
          casNumber: newIngredientCAS,
          description: newIngredientDesc,
          reason: ingredientAuditReason
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || "Failed to create ingredient");
      }

      const newIngredient = await response.json();
      setAvailableIngredients([...availableIngredients, newIngredient]);
      setSelectedIngredient(newIngredient.id);
      setNewIngredientDialogOpen(false);
      setNewIngredientName("");
      setNewIngredientCode("");
      setNewIngredientCAS("");
      setNewIngredientDesc("");
      setIngredientAuditReason("");

      toast({
        title: "Success",
        description: "Active ingredient created successfully"
      });
    } catch (error) {
      console.error("Error creating active ingredient:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create active ingredient", 
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    const fetchIngredients = async () => {
      try {
        const response = await fetch("/api/active-ingredients");
        if (response.ok) {
          const data = await response.json();
          setAvailableIngredients(data);
        }
      } catch (error) {
        console.error("Failed to fetch active ingredients:", error);
      }
    };
    fetchIngredients();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      // 1. Tải danh sách sản phẩm
      const response = await fetch('/api/products');
      if (response.ok) {
        const productsData = await response.json();
        
        // 2. Tải thông tin hoạt chất cho từng sản phẩm
        const productsWithIngredients = await Promise.all(
          productsData.map(async (product) => {
            try {
              const ingredientsResponse = await fetch(`/api/products/${product.id}/active-ingredients`);
              if (ingredientsResponse.ok) {
                const ingredientsData = await ingredientsResponse.json();
                
                // Tạo mảng activeIngredients với đầy đủ thông tin
                const activeIngredients = ingredientsData.map(ingredient => ({
                  activeIngredientId: ingredient.activeIngredientId,
                  name: ingredient.activeIngredient ? ingredient.activeIngredient.name : 'Unknown',
                  quantity: ingredient.quantity,
                  unit: ingredient.unit || ''
                }));
                
                // Thêm thông tin hoạt chất vào sản phẩm
                return {
                  ...product,
                  activeIngredients
                };
              }
              return product;
            } catch (err) {
              console.error(`Failed to fetch ingredients for product ${product.id}:`, err);
              return product;
            }
          })
        );
        
        setProducts(productsWithIngredients);
      }
    } catch (error) {
      console.error('Failed to fetch products:', error);
    }
  };

  const [isAuditDialogOpen, setIsAuditDialogOpen] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<any>(null);
  // These state variables are already declared above - removing duplicates
  const [auditReasonCallback, setAuditReasonCallback] = useState<((reason: string) => void) | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.code || !formData.name) {
      toast({
        title: "Missing Information",
        description: "Product code and name are required",
        variant: "destructive"
      });
      return;
    }

    // Open the audit reason dialog
    setPendingFormData({...formData});
    setIsAuditDialogOpen(true);
  };

  const handleSaveWithAuditReason = async () => {
    // Check if audit reason is provided
    if (!auditReason) {
      toast({
        title: "Missing Information",
        description: "Please provide a reason for this change (required for audit)",
        variant: "destructive"
      });
      return;
    }
    
    try {
      const url = editingProduct ? `/api/products/${editingProduct.id}` : '/api/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...pendingFormData,
          reason: auditReason
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to save product");
      }

      toast({
        title: "Success",
        description: editingProduct ? "Product updated successfully" : "Product created successfully"
      });
      
      setIsAuditDialogOpen(false);
      setIsDialogOpen(false);
      fetchProducts();
      resetForm();
      setAuditReason("");
      setPendingFormData(null);
    } catch (error) {
      console.error('Failed to save product:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save product",
        variant: "destructive"
      });
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      code: product.code,
      name: product.name,
      sequence: product.sequence || 0,
      registrationNumber: product.registrationNumber || '',
      dosageForm: product.dosageForm || '',
      categoryId: product.categoryId || 1,
      description: product.description || '',
      attributes: product.attributes || {},
      status: product.status,
      responsiblePersonId: product.responsiblePersonId || undefined,
      adminId: product.adminId || undefined,
      activeIngredients: product.activeIngredients.map(ing => ({activeIngredientId: ing.activeIngredientId, name: ing.name, quantity: ing.quantity, unit: ing.unit}))
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (product: Product) => {
    // Mở dialog yêu cầu lý do (audit reason)
    setEditingProduct(product);
    setShowAuditReason(true);
    
    // Lưu trữ callback sẽ được gọi sau khi có audit reason
    setAuditReasonCallback(async (reason) => {
      try {
        const response = await fetch(`/api/products/${product.id}?reason=${encodeURIComponent(reason)}`, {
          method: 'DELETE',
        });
        
        if (response.ok) {
          toast({
            title: "Thành công",
            description: "Sản phẩm đã được xóa",
          });
          fetchProducts();
        } else {
          const errorData = await response.json();
          throw new Error(errorData.message || "Lỗi khi xóa sản phẩm");
        }
      } catch (error) {
        console.error('Failed to delete product:', error);
        toast({
          title: "Lỗi",
          description: error instanceof Error ? error.message : "Lỗi khi xóa sản phẩm",
          variant: "destructive"
        });
      } finally {
        setShowAuditReason(false);
        setAuditReasonCallback(null);
      }
    });
  };

  const resetForm = () => {
    setFormData({
      code: '',
      name: '',
      sequence: 0,
      registrationNumber: '',
      dosageForm: '',
      categoryId: 1,
      description: '',
      attributes: {},
      status: 'draft',
      responsiblePersonId: undefined,
      adminId: undefined,
      activeIngredients: [],
    });
    setEditingProduct(null);
  };


  const handleDeleteIngredient = (index: number) => {
    const newIngredients = [...formData.activeIngredients];
    newIngredients.splice(index, 1);
    setFormData({...formData, activeIngredients: newIngredients});
  };

  return (
    <MainLayout title="Product Management">
      <div className="container mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Product Catalog</h1>
            <p className="text-muted-foreground">Manage all products and their active ingredients</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setIsImportDialogOpen(true)}>
              <Upload className="h-4 w-4 mr-2" />
              Import
            </Button>
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button onClick={() => {
              setIsDialogOpen(true);
              setShowAuditReason(false);
            }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </div>
        </div>

        <ProductTable
          products={products}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />

        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="code">Code</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="border-t pt-4">
                  <Label>Active Ingredients</Label>
                  {formData.activeIngredients.map((ingredient, index) => (
                    <div key={index} className="flex gap-4 items-center">
                      <div className="flex-1">{ingredient.name}</div>
                      <div className="w-24">{ingredient.quantity}</div>
                      <div className="w-24">{ingredient.unit}</div>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={() => handleDeleteIngredient(index)}
                      >
                        Delete
                      </Button>
                    </div>
                  ))}
                  <div className="flex gap-4">
                    <div className="flex gap-2">
                      <Select 
                        value={selectedIngredient.toString()} 
                        onValueChange={(value) => setSelectedIngredient(Number(value))}
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Select ingredient" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableIngredients.map((ing) => (
                            <SelectItem key={ing.id} value={ing.id.toString()}>
                              {ing.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline"
                        onClick={() => setNewIngredientDialogOpen(true)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>

                    <Dialog open={newIngredientDialogOpen} onOpenChange={setNewIngredientDialogOpen}>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add New Active Ingredient</DialogTitle>
                          <DialogDescription>
                            Create a new active ingredient to use in products
                          </DialogDescription>
                        </DialogHeader>

                        <div className="grid gap-4 py-4">
                          <div>
                            <Label>Name</Label>
                            <Input
                              value={newIngredientName}
                              onChange={(e) => setNewIngredientName(e.target.value)}
                              required
                            />
                          </div>
                          <div>
                            <Label>Code</Label>
                            <Input
                              value={newIngredientCode}
                              onChange={(e) => setNewIngredientCode(e.target.value)}
                              required
                            />
                          </div>
                          <div>
                            <Label>CAS Number</Label>
                            <Input
                              value={newIngredientCAS}
                              onChange={(e) => setNewIngredientCAS(e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Description</Label>
                            <Textarea
                              value={newIngredientDesc}
                              onChange={(e) => setNewIngredientDesc(e.target.value)}
                            />
                          </div>
                          <div className="border-t pt-4">
                            <Label htmlFor="ingredientAuditReason">Audit Reason (Required)</Label>
                            <Textarea
                              id="ingredientAuditReason"
                              value={ingredientAuditReason}
                              onChange={(e) => setIngredientAuditReason(e.target.value)}
                              placeholder="Nhập lý do thay đổi (bắt buộc cho kiểm toán)"
                              required
                            />
                          </div>
                        </div>

                        <div className="flex justify-end gap-2">
                          <Button variant="outline" onClick={() => setNewIngredientDialogOpen(false)}>
                            Cancel
                          </Button>
                          <Button onClick={handleCreateIngredient}>
                            Create
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                    <Input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="Quantity"
                    />
                    <Input
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      placeholder="Unit"
                    />
                    <Button 
                      onClick={() => {
                        if (selectedIngredient && quantity && unit) {
                          const ingredient = availableIngredients.find(i => i.id === selectedIngredient);
                          if (ingredient) {
                            setFormData({
                              ...formData,
                              activeIngredients: [
                                ...formData.activeIngredients,
                                {
                                  activeIngredientId: ingredient.id,
                                  name: ingredient.name,
                                  quantity: Number(quantity),
                                  unit
                                }
                              ]
                            });
                            setSelectedIngredient(0);
                            setQuantity("");
                            setUnit("");
                          }
                        }
                      }} 
                      type="button"
                    >
                      Add Ingredient
                    </Button>
                  </div>
                </div>
                <div>
                  <Label htmlFor="registrationNumber">Registration Number</Label>
                  <Input
                    id="registrationNumber"
                    value={formData.registrationNumber}
                    onChange={(e) => setFormData(prev => ({ ...prev, registrationNumber: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="dosageForm">Dosage Form</Label>
                  <Input
                    id="dosageForm"
                    value={formData.dosageForm}
                    onChange={(e) => setFormData(prev => ({ ...prev, dosageForm: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
                    defaultValue={formData.status}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="development">Development</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="discontinued">Discontinued</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {/* Đã loại bỏ trường audit reason ở đây */}
              <div className="flex justify-end gap-2 mt-4">
                <Button type="submit">Save Product</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Audit Reason Dialog cho thêm/sửa */}
        <Dialog open={isAuditDialogOpen} onOpenChange={(open) => {
          if (!open) {
            setIsAuditDialogOpen(false);
          }
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nhập lý do thay đổi</DialogTitle>
              <DialogDescription>
                Vui lòng cung cấp lý do cho thay đổi này (yêu cầu cho kiểm toán)
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Label htmlFor="auditReason">Lý do thay đổi</Label>
              <Textarea
                id="auditReason"
                value={auditReason}
                onChange={(e) => setAuditReason(e.target.value)}
                placeholder="Nhập lý do thay đổi (bắt buộc)"
                className="h-32"
                required
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAuditDialogOpen(false)}>
                Hủy
              </Button>
              <Button onClick={handleSaveWithAuditReason}>
                Lưu sản phẩm
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        {/* Audit Reason Dialog cho xóa */}
        <Dialog open={showAuditReason} onOpenChange={(open) => {
          if (!open) {
            setShowAuditReason(false);
            setAuditReasonCallback(null);
          }
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Xác nhận xóa sản phẩm</DialogTitle>
              <DialogDescription>
                Bạn sắp xóa sản phẩm: {editingProduct?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Label htmlFor="deleteAuditReason">Lý do xóa (bắt buộc cho kiểm toán)</Label>
              <Textarea
                id="deleteAuditReason"
                value={auditReason}
                onChange={(e) => setAuditReason(e.target.value)}
                placeholder="Nhập lý do xóa sản phẩm (bắt buộc)"
                className="h-32"
                required
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAuditReason(false)}>
                Hủy
              </Button>
              <Button 
                variant="destructive" 
                onClick={() => {
                  if (auditReason && auditReasonCallback) {
                    auditReasonCallback(auditReason);
                    setAuditReason('');
                  } else {
                    toast({
                      title: "Thiếu thông tin",
                      description: "Vui lòng nhập lý do xóa",
                      variant: "destructive"
                    });
                  }
                }}
              >
                Xóa sản phẩm
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Import Dialog */}
        <Dialog open={isImportDialogOpen} onOpenChange={(open) => {
          setIsImportDialogOpen(open);
          if (!open) {
            setCsvData('');
            setImportResults(null);
          }
        }}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Import Products from CSV</DialogTitle>
              <DialogDescription>
                Upload a CSV file with product data or paste CSV content directly.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="flex items-center gap-4">
                <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                  <FileText className="h-4 w-4 mr-2" />
                  Select CSV File
                </Button>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <p className="text-sm text-muted-foreground">
                  {csvData ? 'CSV data loaded' : 'No file selected'}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="csvContent">Or paste CSV content</Label>
                <Textarea
                  id="csvContent"
                  placeholder="ID,Code,Name,Status,Registration Number,..."
                  value={csvData}
                  onChange={(e) => setCsvData(e.target.value)}
                  className="h-40 font-mono text-xs"
                />
              </div>

              {importResults && (
                <Alert>
                  <AlertDescription>
                    Imported {importResults.imported} of {importResults.total} products.
                    {importResults.errors.length > 0 && (
                      <div className="mt-2">
                        <p className="font-semibold">Errors:</p>
                        <ul className="list-disc pl-5 text-sm">
                          {importResults.errors.slice(0, 5).map((error, i) => (
                            <li key={i}>Line {error.line}: {error.error}</li>
                          ))}
                          {importResults.errors.length > 5 && (
                            <li>And {importResults.errors.length - 5} more errors...</li>
                          )}
                        </ul>
                      </div>
                    )}
                  </AlertDescription>
                </Alert>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button 
                variant="default" 
                onClick={handleImport} 
                disabled={!csvData || isImporting}
              >
                {isImporting ? 'Importing...' : 'Import Products'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}

const handleExport = async () => {
    try {
      const response = await fetch('/api/products-export');
      if (response.ok) {
        const csvData = await response.text();

        // Create download
        const blob = new Blob([csvData], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.setAttribute('hidden', '');
        a.setAttribute('href', url);
        a.setAttribute('download', 'products.csv');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        toast({
          title: "Export Successful",
          description: "Products have been exported to CSV",
        });
      } else {
        toast({
          title: "Export Failed",
          description: "Could not export products",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error exporting products:', error);
      toast({
        title: "Export Failed",
        description: "An error occurred during export",
        variant: "destructive",
      });
    }
  };

  // Handle file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const csvContent = event.target?.result as string;
      setCsvData(csvContent);
    };
    reader.readAsText(file);
  };

  // Import CSV data
  const handleImport = async () => {
    if (!csvData) {
      toast({
        title: "No Data",
        description: "Please upload a CSV file first",
        variant: "destructive",
      });
      return;
    }

    setIsImporting(true);
    setImportResults(null);

    try {
      const response = await fetch('/api/products-import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ csvData }),
      });

      if (response.ok) {
        const results = await response.json();
        setImportResults(results);
        fetchProducts();
        toast({
          title: "Import Complete",
          description: `Imported ${results.imported} of ${results.total} products`,
        });
      } else {
        toast({
          title: "Import Failed",
          description: "Server could not process the import",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Failed to import products:', error);
      toast({
        title: "Import Failed",
        description: "An error occurred during import",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
    }
  };