import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SkeletonDemo } from '@/components/ui/skeleton-demo';
import { useAuth } from '@/lib/auth';

// Define section names for display
const SECTION_LABELS: Record<string, string> = {
  'chemical': 'Hóa chất',
  'equipment': 'Thiết bị',
  'reference': 'Chất chuẩn',
  'solution': 'Dung dịch chuẩn',
  'reagent': 'Thuốc thử pha sẵn'
};

interface Assignment {
  id: number;
  userId: number;
  username: string;
  fullName: string;
  role: string;
  sections: string[];
  assignedBy: number;
  createdAt: string;
}

interface InventoryManagerAssignmentProps {
  sectionType?: string; // Optional - if provided, only show managers for this section
}

export function InventoryManagerAssignment({ sectionType }: InventoryManagerAssignmentProps) {
  const { isAdmin } = useAuth();

  // Fetch all assignments
  const { data: assignments, isLoading, error } = useQuery({
    queryKey: ['/api/inventory/assignments/all'],
    select: (data: any) => {
      if (sectionType) {
        // Filter for managers of this specific section
        return data.filter((assignment: Assignment) => 
          assignment.sections.includes(sectionType)
        );
      }
      return data;
    }
  });

  // Loading state
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Người phụ trách kho</CardTitle>
        </CardHeader>
        <CardContent>
          <SkeletonDemo />
        </CardContent>
      </Card>
    );
  }

  // Error state
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Người phụ trách kho</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-500">Không thể tải thông tin người phụ trách</p>
        </CardContent>
      </Card>
    );
  }

  // No assigned managers for this section
  if (!assignments || !Array.isArray(assignments) || assignments.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Người phụ trách kho</CardTitle>
          {sectionType && (
            <CardDescription>
              {SECTION_LABELS[sectionType] || sectionType}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {sectionType 
              ? `Chưa có người được phân công phụ trách kho ${SECTION_LABELS[sectionType] || sectionType}`
              : 'Chưa có người được phân công phụ trách kho'
            }
          </p>
        </CardContent>
        {isAdmin && (
          <CardFooter>
            <Link href="/manage-inventory-users">
              <Button variant="outline" size="sm">Phân công người phụ trách</Button>
            </Link>
          </CardFooter>
        )}
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Người phụ trách kho</CardTitle>
        {sectionType && (
          <CardDescription>
            {SECTION_LABELS[sectionType] || sectionType}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {assignments.map((assignment: Assignment) => (
            <div key={assignment.userId} className="flex flex-col space-y-1 pb-2 border-b last:border-0">
              <div className="font-medium">{assignment.fullName}</div>
              <div className="text-sm text-muted-foreground">{assignment.username} ({assignment.role})</div>
              {!sectionType && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {assignment.sections.map(section => (
                    <Badge key={section} variant="outline" className="text-xs">
                      {SECTION_LABELS[section] || section}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
      {isAdmin && (
        <CardFooter>
          <Link href="/manage-inventory-users">
            <Button variant="outline" size="sm">Quản lý phân công</Button>
          </Link>
        </CardFooter>
      )}
    </Card>
  );
}