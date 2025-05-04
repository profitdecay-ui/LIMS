import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'wouter';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/lib/auth';
import { MainLayout } from '@/components/layout/MainLayout';

// UI Components
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { SkeletonDemo } from '@/components/ui/skeleton-demo';
import { ArrowLeft, Save, UserPlus, Trash2 } from 'lucide-react';

// Types
interface User {
  id: number;
  username: string;
  fullName: string;
  role: string;
  team: string;
  email: string;
  position: string;
}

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

// Define section types
const SECTION_TYPES = [
  { value: 'chemical', label: 'Hóa chất' },
  { value: 'equipment', label: 'Thiết bị' },
  { value: 'reference', label: 'Chất chuẩn' },
  { value: 'solution', label: 'Dung dịch chuẩn' },
  { value: 'reagent', label: 'Thuốc thử pha sẵn' }
];

// Form schema
const assignmentSchema = z.object({
  userId: z.number(),
  sections: z.array(z.string())
});

export default function ManageInventoryUsers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Fetch all lab users
  const { data: users, isLoading: loadingUsers, error: usersError } = useQuery({
    queryKey: ['/api/users'],
    select: (data: any) => data.filter((user: User) => 
      user.role === 'lab_technician' || user.role === 'lab_manager' || user.role === 'admin'
    ),
  });

  // Fetch all inventory assignments
  const { data: assignments, isLoading: loadingAssignments } = useQuery({
    queryKey: ['/api/inventory/assignments/all'],
  });
  
  // Update assignment map when assignments data changes
  React.useEffect(() => {
    if (assignments && Array.isArray(assignments)) {
      const newMap = new Map();
      assignments.forEach((assignment: Assignment) => {
        newMap.set(assignment.userId, assignment.sections);
      });
      setAssignmentMap(newMap);
    }
  }, [assignments]);

  // Form logic
  const [assignmentMap, setAssignmentMap] = useState<Map<number, string[]>>(new Map());
  
  const form = useForm({
    resolver: zodResolver(assignmentSchema),
    defaultValues: {
      userId: 0,
      sections: [] as string[]
    }
  });

  // Update form when user is selected
  React.useEffect(() => {
    if (selectedUser) {
      form.setValue('userId', selectedUser.id);
      form.setValue('sections', assignmentMap.get(selectedUser.id) || []);
    }
  }, [selectedUser, assignmentMap, form]);

  // Mutations for adding and removing assignments
  const updateAssignment = useMutation({
    mutationFn: (data: { userId: number, sections: string[] }) => 
      apiRequest('/api/inventory/assignments', { method: 'POST', data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/inventory/assignments/all'] });
      toast({
        title: 'Thành công',
        description: 'Đã cập nhật phân công người phụ trách kho',
      });
    },
    onError: (error) => {
      toast({
        title: 'Lỗi',
        description: 'Không thể cập nhật phân công người phụ trách kho',
        variant: 'destructive',
      });
      console.error('Assignment update error:', error);
    }
  });

  const deleteAssignment = useMutation({
    mutationFn: (userId: number) => 
      apiRequest(`/api/inventory/assignments/${userId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/inventory/assignments/all'] });
      setSelectedUser(null);
      form.reset();
      toast({
        title: 'Thành công',
        description: 'Đã xóa phân công người phụ trách kho',
      });
    },
    onError: (error) => {
      toast({
        title: 'Lỗi',
        description: 'Không thể xóa phân công người phụ trách kho',
        variant: 'destructive',
      });
      console.error('Assignment delete error:', error);
    }
  });

  const onSubmit = (data: z.infer<typeof assignmentSchema>) => {
    updateAssignment.mutate(data);
  };

  const handleDelete = () => {
    if (selectedUser && confirm('Bạn có chắc chắn muốn xóa phân công này không?')) {
      deleteAssignment.mutate(selectedUser.id);
    }
  };

  // If not admin, show access denied
  if (!isAdmin) {
    return (
      <MainLayout>
        <div className="container mx-auto py-10">
          <Card>
            <CardHeader>
              <CardTitle>Quản lý phân công kho</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Bạn không có quyền truy cập chức năng này.</p>
            </CardContent>
            <CardFooter>
              <Link href="/inventory">
                <Button variant="outline">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Quay lại kho
                </Button>
              </Link>
            </CardFooter>
          </Card>
        </div>
      </MainLayout>
    );
  }

  if (loadingUsers || loadingAssignments) {
    return (
      <MainLayout>
        <div className="container mx-auto py-10">
          <Card>
            <CardHeader>
              <CardTitle>Quản lý phân công kho</CardTitle>
            </CardHeader>
            <CardContent>
              <SkeletonDemo />
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    );
  }

  if (usersError) {
    return (
      <MainLayout>
        <div className="container mx-auto py-10">
          <Card>
            <CardHeader>
              <CardTitle>Quản lý phân công kho</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-red-500">Lỗi: Không thể tải danh sách người dùng</p>
            </CardContent>
            <CardFooter>
              <Link href="/inventory">
                <Button variant="outline">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Quay lại kho
                </Button>
              </Link>
            </CardFooter>
          </Card>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout title="Quản lý phân công kho">
      <div className="container mx-auto py-10">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Quản lý phân công kho</h1>
            <p className="text-muted-foreground">Phân công người phụ trách cho từng kho</p>
          </div>
          <Link href="/inventory">
            <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Quay lại kho
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Users list */}
          <Card className="md:col-span-1">
            <CardHeader>
              <CardTitle>Danh sách nhân viên</CardTitle>
              <CardDescription>Chọn nhân viên để phân công</CardDescription>
            </CardHeader>
            <CardContent className="max-h-[500px] overflow-y-auto">
              <div className="space-y-2">
                {users && users.map((user: User) => (
                  <div 
                    key={user.id} 
                    className={`p-3 rounded cursor-pointer border ${selectedUser?.id === user.id ? 'bg-primary/10 border-primary' : 'hover:bg-secondary/50'}`}
                    onClick={() => setSelectedUser(user)}
                  >
                    <div className="font-medium">{user.fullName}</div>
                    <div className="text-sm text-muted-foreground">{user.username} ({user.role})</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {assignmentMap.has(user.id) ? 
                        `Đã phân công ${assignmentMap.get(user.id)?.length || 0} kho` : 
                        'Chưa được phân công'
                      }
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Assignment form */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>
                {selectedUser ? `Phân công cho ${selectedUser.fullName}` : 'Phân công kho'}
              </CardTitle>
              <CardDescription>
                {selectedUser ? 
                  `Chọn các kho mà ${selectedUser.fullName} sẽ được phân công phụ trách` : 
                  'Chọn một nhân viên từ danh sách bên trái'
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!selectedUser ? (
                <div className="flex items-center justify-center h-[300px] border rounded-md border-dashed">
                  <div className="text-center">
                    <UserPlus className="mx-auto h-10 w-10 text-muted-foreground" />
                    <p className="mt-2 text-sm text-muted-foreground">
                      Chọn một nhân viên từ danh sách bên trái để phân công
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={form.handleSubmit(onSubmit)}>
                  <input type="hidden" {...form.register('userId', { valueAsNumber: true })} />
                  
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium mb-3">Phân công kho</h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {SECTION_TYPES.map((section) => (
                          <div key={section.value} className="flex items-center space-x-2">
                            <Controller
                              control={form.control}
                              name="sections"
                              render={({ field }) => (
                                <Checkbox
                                  id={`section-${section.value}`}
                                  checked={field.value?.includes(section.value)}
                                  onCheckedChange={(checked) => {
                                    const current = field.value || [];
                                    if (checked) {
                                      field.onChange([...current, section.value]);
                                    } else {
                                      field.onChange(current.filter(val => val !== section.value));
                                    }
                                  }}
                                />
                              )}
                            />
                            <label
                              htmlFor={`section-${section.value}`}
                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                              {section.label}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between mt-6">
                    <Button 
                      type="button" 
                      variant="destructive" 
                      onClick={handleDelete}
                      disabled={!assignmentMap.has(selectedUser.id) || deleteAssignment.isPending}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Xóa phân công
                    </Button>
                    
                    <Button 
                      type="submit" 
                      disabled={updateAssignment.isPending}
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Lưu phân công
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Current assignments */}
          <Card className="md:col-span-3">
            <CardHeader>
              <CardTitle>Phân công hiện tại</CardTitle>
              <CardDescription>
                Danh sách phân công người phụ trách kho hiện tại
              </CardDescription>
            </CardHeader>
            <CardContent>
              {assignments && Array.isArray(assignments) && assignments.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {assignments.map((assignment: Assignment) => (
                    <div key={assignment.userId} className="border rounded-md p-4">
                      <div className="font-medium">{assignment.fullName}</div>
                      <div className="text-sm text-muted-foreground mb-2">
                        {assignment.username} ({assignment.role})
                      </div>
                      <Separator className="my-2" />
                      <div className="text-sm font-medium mt-2">Kho phụ trách:</div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {assignment.sections.map(section => {
                          const sectionInfo = SECTION_TYPES.find(s => s.value === section);
                          return (
                            <div key={section} className="text-xs bg-secondary px-2 py-1 rounded">
                              {sectionInfo?.label || section}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-muted-foreground">
                  Chưa có phân công nào. Hãy phân công người phụ trách kho.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}