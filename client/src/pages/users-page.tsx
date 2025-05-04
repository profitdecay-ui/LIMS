import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Users, 
  Plus, 
  Search,
  UserPlus,
  UserCog,
  User,
  LogIn,
  Shield,
  FileText,
  Lock,
  FileUp,
  FileDown,
  Eye
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertUserSchema } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const formSchema = insertUserSchema.extend({
  passwordConfirm: z.string().min(1, "Please confirm password"),
  role: z.string().optional().default("user"),
  team: z.string().optional(),
  position: z.string().optional(),
  auditReason: z.string().optional(),
}).refine((data) => data.password === data.passwordConfirm, {
  message: "Passwords do not match",
  path: ["passwordConfirm"],
});

type FormValues = z.infer<typeof formSchema>;

export default function UsersPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("all");
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isEditUserOpen, setIsEditUserOpen] = useState(false);
  const [isPermissionsOpen, setIsPermissionsOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [importReason, setImportReason] = useState("");
  const [csvData, setCsvData] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: users = [], isLoading, error } = useQuery<any[]>({
    queryKey: ["/api/users"],
  });

  const importMutation = useMutation({
    mutationFn: (data: { csvData: string, reason: string }) => {
      return apiRequest("/api/users/import", {
        method: "POST",
        data: data
      });
    },
    onSuccess: () => {
      toast({
        title: "Users imported",
        description: "The users have been imported successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setIsImportDialogOpen(false);
      setCsvData("");
      setImportReason("");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to import users",
        variant: "destructive",
      });
    },
  });

  const handleImportUsers = () => {
    if (!importReason || !csvData) return;
    
    importMutation.mutate({
      csvData,
      reason: importReason
    });
  };

  const handleExportUsers = () => {
    // Create export reason modal or prompt
    const reason = prompt("Please enter a reason for exporting users:");
    if (!reason) return;
    
    // Download CSV file
    window.location.href = `/api/users?format=csv&reason=${encodeURIComponent(reason)}`;
  };

  const createUserMutation = useMutation<any, Error, Omit<FormValues, 'passwordConfirm'>>({
    mutationFn: (data) => {
      return apiRequest("/api/users", {
        method: "POST",
        data
      });
    },
    onSuccess: () => {
      toast({
        title: "User created",
        description: "The user has been created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setIsAddUserOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create user",
        variant: "destructive",
      });
    },
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
      passwordConfirm: "",
      email: "",
      fullName: "",
      role: "user",
      team: "research",
      position: "member",
      isActive: true
    },
  });

  // Filter users based on search and team filter
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === "all" || user.team === filter;
    return matchesSearch && matchesFilter;
  });

  const [auditReason, setAuditReason] = useState("");
  const [showAuditDialog, setShowAuditDialog] = useState(false);
  const [pendingUserData, setPendingUserData] = useState<Omit<FormValues, 'passwordConfirm'> | null>(null);

  const onSubmit = (data: FormValues) => {
    // Remove passwordConfirm before sending to the API
    const { passwordConfirm, ...userData } = data;
    console.log("Form data:", userData);
    
    // Store the data and show audit dialog
    setPendingUserData(userData);
    setShowAuditDialog(true);
  };
  
  const handleCreateWithAuditReason = () => {
    if (!pendingUserData || !auditReason) return;
    
    createUserMutation.mutate({
      ...pendingUserData,
      auditReason
    });
    
    // Reset
    setShowAuditDialog(false);
    setAuditReason("");
  };

  const handleCloseDialog = () => {
    setIsAddUserOpen(false);
    form.reset();
  };
  
  // Handle edit user
  const handleEditUser = (userData: any) => {
    setSelectedUser(userData);
    setIsEditUserOpen(true);
    toast({
      title: "Edit User",
      description: "This feature is coming soon!",
    });
  };
  
  // Handle user permissions
  const handleUserPermissions = (userData: any) => {
    setSelectedUser(userData);
    setIsPermissionsOpen(true);
    toast({
      title: "User Permissions",
      description: "This feature is coming soon!",
    });
  };

  // Get user initials for avatar
  const getInitials = (name: string) => {
    if (!name) return "U";
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  // Role badge component
  const AdminBadge = () => {
    return (
      <Badge variant="secondary" className="bg-red-100 text-red-800 hover:bg-red-100">
        <Shield className="h-3 w-3 mr-1" />
        Admin
      </Badge>
    );
  };
  
  const PositionBadge = ({ position }: { position: string }) => {
    switch (position) {
      case "manager":
        return (
          <Badge variant="secondary" className="bg-purple-100 text-purple-800 hover:bg-purple-100">
            <UserCog className="h-3 w-3 mr-1" />
            Manager
          </Badge>
        );
      case "team_leader":
        return (
          <Badge variant="secondary" className="bg-blue-100 text-blue-800 hover:bg-blue-100">
            <FileText className="h-3 w-3 mr-1" />
            Team Leader
          </Badge>
        );
      case "supervisor":
        return (
          <Badge variant="secondary" className="bg-green-100 text-green-800 hover:bg-green-100">
            <Eye className="h-3 w-3 mr-1" />
            Supervisor
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="bg-neutral-100 text-neutral-800 hover:bg-neutral-100">
            <User className="h-3 w-3 mr-1" />
            Member
          </Badge>
        );
    }
  };

  // Audit reason dialog
  return (
    <MainLayout title="Users">
      <Dialog open={showAuditDialog} onOpenChange={setShowAuditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Audit Information</DialogTitle>
            <DialogDescription>
              Please provide a reason for creating this user. This will be recorded in the audit trail.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="auditReason">Reason</Label>
            <Textarea 
              id="auditReason"
              placeholder="e.g., New employee onboarding, Department restructuring"
              value={auditReason}
              onChange={(e) => setAuditReason(e.target.value)}
              className="mt-2"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAuditDialog(false)}>Cancel</Button>
            <Button 
              onClick={handleCreateWithAuditReason}
              disabled={!auditReason}
            >
              Create User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">User Management</h1>
        <div className="flex gap-2">
          <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <FileUp className="mr-2 h-4 w-4" /> Import
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Import Users</DialogTitle>
                <DialogDescription>
                  Upload a CSV file with user data to import multiple users at once.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid w-full items-center gap-1.5">
                  <Label htmlFor="reason">Reason for Import</Label>
                  <Input 
                    id="reason"
                    placeholder="e.g., Initial user setup, Department reorganization"
                    value={importReason}
                    onChange={(e) => setImportReason(e.target.value)}
                  />
                </div>
                <div className="grid w-full items-center gap-1.5">
                  <Label htmlFor="csv">CSV Data</Label>
                  <Textarea 
                    id="csv"
                    placeholder="Paste CSV content here..."
                    className="font-mono text-sm h-40"
                    value={csvData}
                    onChange={(e) => setCsvData(e.target.value)}
                  />
                  <p className="text-sm text-muted-foreground">
                    Format: ID,Username,Email,Full Name,Role,Team,Position,Created At
                    <br />
                    First line should be headers. Include all fields.
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsImportDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  type="button" 
                  onClick={handleImportUsers}
                  disabled={!importReason || !csvData || importMutation.isPending}
                >
                  {importMutation.isPending ? "Importing..." : "Import Users"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          
          <Button variant="outline" onClick={handleExportUsers}>
            <FileDown className="mr-2 h-4 w-4" /> Export
          </Button>
          
          {user?.role === 'admin' && (
            <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
              <DialogTrigger asChild>
                <Button>
                  <UserPlus className="mr-2 h-4 w-4" /> Add User
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Add New User</DialogTitle>
                  <DialogDescription>
                    Create a new user account in the system.
                  </DialogDescription>
                </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="fullName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John Doe" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Username</FormLabel>
                          <FormControl>
                            <Input placeholder="johndoe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="john.doe@example.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="••••••••" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="passwordConfirm"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Confirm Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="••••••••" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="role"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Role</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a role" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="admin">Administrator</SelectItem>
                              <SelectItem value="user">Regular User</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="team"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Team</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a team" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="research">Research Team</SelectItem>
                              <SelectItem value="testing">Testing Team</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="position"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Position</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a position" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="manager">Manager</SelectItem>
                            <SelectItem value="team_leader">Team Leader</SelectItem>
                            <SelectItem value="supervisor">Supervisor</SelectItem>
                            <SelectItem value="researcher">Researcher</SelectItem>
                            <SelectItem value="tester">Tester</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter className="pt-4">
                    <Button type="button" variant="outline" onClick={handleCloseDialog}>Cancel</Button>
                    <Button type="submit">Create User</Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="h-12 w-12 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center mr-4">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">Total Users</p>
                <p className="text-2xl font-semibold">{users.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="h-12 w-12 rounded-lg bg-green-100 text-green-600 flex items-center justify-center mr-4">
                <UserCog className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">Administrators</p>
                <p className="text-2xl font-semibold">{users.filter(u => u.role === 'admin').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="h-12 w-12 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center mr-4">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">Testing Team</p>
                <p className="text-2xl font-semibold">{users.filter(u => u.team === "testing").length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="h-12 w-12 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center mr-4">
                <LogIn className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">Active Today</p>
                <p className="text-2xl font-semibold">{users.filter(u => u.lastLogin && new Date(u.lastLogin).toDateString() === new Date().toDateString()).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
          <CardDescription>
            Manage user accounts and access permissions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-neutral-500" />
              <Input
                placeholder="Search users..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select
              value={filter}
              onValueChange={setFilter}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by team" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Teams</SelectItem>
                <SelectItem value="research">Research Team</SelectItem>
                <SelectItem value="testing">Testing Team</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="text-center py-6">Loading users...</div>
          ) : error ? (
            <div className="text-center text-red-500 py-6">
              Error loading users
            </div>
          ) : (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Team & Position</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Login</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-4">
                        No users found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div className="flex items-center">
                            <Avatar className="h-8 w-8 mr-3">
                              <AvatarImage src={user.avatarUrl} alt={user.fullName} />
                              <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{user.fullName}</p>
                              <p className="text-sm text-neutral-500">@{user.username}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          {user.role === 'admin' ? <AdminBadge /> : null}
                          <PositionBadge position={user.position} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            {user.team && (
                              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                {user.team === "research" ? "Research Team" : "Testing Team"}
                              </Badge>
                            )}
                            {user.position && (
                              <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                                {user.position.charAt(0).toUpperCase() + user.position.slice(1).replace('_', ' ')}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {user.isActive ? (
                            <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-neutral-100 text-neutral-800 border-neutral-200">
                              Inactive
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {user.lastLogin ? new Date(user.lastLogin).toLocaleString() : "Never"}
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button variant="outline" size="sm" onClick={() => handleEditUser(user)}>
                              <User className="h-4 w-4 mr-1" /> Edit
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => handleUserPermissions(user)}>
                              <Lock className="h-4 w-4 mr-1" /> Permissions
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-between">
          <div className="text-sm text-neutral-500">
            Showing {filteredUsers.length} of {users.length} users
          </div>
        </CardFooter>
      </Card>
    </MainLayout>
  );
}
