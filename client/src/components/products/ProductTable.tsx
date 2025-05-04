
import { useState } from 'react';
import { Product } from '@shared/schema';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Download, Upload, Plus, Pencil, Trash, Settings } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../ui/dialog";
import { Checkbox } from "../ui/checkbox";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { format } from 'date-fns';

interface ProductTableProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export function ProductTable({ products, onEdit, onDelete }: ProductTableProps) {
  const [showColumns, setShowColumns] = useState({
    code: true,
    name: true,
    sequence: true,
    dosageForm: true,
    activeIngredients: true,
    responsiblePerson: true,
    createdBy: true,
    createdAt: true,
    status: true
  });
  const [showColumnSettings, setShowColumnSettings] = useState(false);
  const [showAuditDialog, setShowAuditDialog] = useState(false);
  const [auditReason, setAuditReason] = useState('');
  const [selectedAction, setSelectedAction] = useState<{type: 'edit' | 'delete', product: Product} | null>(null);

  const handleAction = (type: 'edit' | 'delete', product: Product) => {
    setSelectedAction({ type, product });
    setShowAuditDialog(true);
  };

  const handleAuditSubmit = () => {
    if (!selectedAction || !auditReason) return;

    if (selectedAction.type === 'edit') {
      onEdit(selectedAction.product);
    } else {
      onDelete(selectedAction.product);
    }

    setShowAuditDialog(false);
    setAuditReason('');
    setSelectedAction(null);
  };

  return (
    <div>
      <div className="flex justify-between mb-4">
        <Button onClick={() => setShowColumnSettings(true)} variant="outline">
          <Settings className="w-4 h-4 mr-2" />
          Column Settings
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            {showColumns.code && <TableHead>Code</TableHead>}
            {showColumns.name && <TableHead>Name</TableHead>}
            {showColumns.sequence && <TableHead>Sequence</TableHead>}
            {showColumns.dosageForm && <TableHead>Dosage Form</TableHead>}
            {showColumns.activeIngredients && <TableHead>Active Ingredients</TableHead>}
            {showColumns.responsiblePerson && <TableHead>Responsible Person</TableHead>}
            {showColumns.createdBy && <TableHead>Created By</TableHead>}
            {showColumns.createdAt && <TableHead>Created At</TableHead>}
            {showColumns.status && <TableHead>Status</TableHead>}
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => (
            <TableRow key={product.id}>
              {showColumns.code && <TableCell>{product.code}</TableCell>}
              {showColumns.name && <TableCell>{product.name}</TableCell>}
              {showColumns.sequence && <TableCell>{product.sequence}</TableCell>}
              {showColumns.dosageForm && <TableCell>{product.dosageForm}</TableCell>}
              {showColumns.activeIngredients && (
                <TableCell>
                  <div className="space-y-1">
                    {product.activeIngredients && product.activeIngredients.length > 0 ? (
                      product.activeIngredients.map((ai, idx) => (
                        <div key={idx} className="text-sm">
                          {/* Hiển thị đầy đủ thông tin hoạt chất: tên + hàm lượng + đơn vị */}
                          {ai.name} {ai.quantity > 0 ? ai.quantity : ''} {ai.unit || ''}
                        </div>
                      ))
                    ) : (
                      <span className="text-muted-foreground italic text-sm">Không có</span>
                    )}
                  </div>
                </TableCell>
              )}
              {showColumns.responsiblePerson && <TableCell>{product.responsiblePersonId}</TableCell>}
              {showColumns.createdBy && <TableCell>{product.createdBy}</TableCell>}
              {showColumns.createdAt && (
                <TableCell>{format(new Date(product.createdAt), 'dd/MM/yyyy HH:mm')}</TableCell>
              )}
              {showColumns.status && <TableCell>{product.status}</TableCell>}
              <TableCell>
                <div className="flex gap-2">
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={() => handleAction('edit', product)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={() => handleAction('delete', product)}
                  >
                    <Trash className="w-4 h-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={showColumnSettings} onOpenChange={setShowColumnSettings}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Column Settings</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            {Object.entries(showColumns).map(([key, value]) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox 
                  id={key}
                  checked={value}
                  onCheckedChange={(checked) => 
                    setShowColumns(prev => ({...prev, [key]: checked}))
                  }
                />
                <Label htmlFor={key}>{key}</Label>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showAuditDialog} onOpenChange={setShowAuditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Audit Trail</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Label htmlFor="reason">Please provide a reason for this action:</Label>
            <Textarea
              id="reason"
              value={auditReason}
              onChange={(e) => setAuditReason(e.target.value)}
              placeholder="Enter reason..."
              required
            />
          </div>
          <DialogFooter>
            <Button onClick={handleAuditSubmit} disabled={!auditReason}>
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
