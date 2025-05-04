import { useState } from "react";
import { Link } from "wouter";
import MainLayout from "@/components/layout/MainLayout";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  UserCog, 
  Building, 
  Award, 
  Clock,
  BarChart,
  Edit,
  Save,
  Undo,
  FileKey
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

const profileFormSchema = z.object({
  fullname: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  username: z.string().min(3, "Username must be at least 3 characters"),
  avatarurl: z.string().optional(),
});

const passwordFormSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Confirm password must be at least 6 characters"),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export default function ProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  // Get user data including activity logs
  const { data: activityLogs } = useQuery({
    queryKey: ["/api/users", user?.id, "activity"],
    queryFn: ({ queryKey }: { queryKey: string[] }) => apiRequest(`/api/users/${user?.id}/activity`),
    enabled: !!user?.id,
    staleTime: 60 * 1000 // 1 minute
  });

  const profileForm = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullname: user?.fullName || "",
      email: user?.email || "",
      username: user?.username || "",
      avatarurl: user?.avatarUrl || "",
    },
  });

  const passwordForm = useForm<z.infer<typeof passwordFormSchema>>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // Profile update mutation
  const updateProfileMutation = useMutation({
    mutationFn: (data: any) => {
      return apiRequest(`/api/users/${user?.id}`, {
        method: "PATCH",
        data: data
      });
    },
    onSuccess: () => {
      toast({
        title: "Profile updated",
        description: "Your profile information has been updated successfully.",
      });
      setIsEditing(false);
      // Invalidate user data in cache
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message || "Could not update profile. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Password change mutation
  const changePasswordMutation = useMutation({
    mutationFn: (data: any) => {
      return apiRequest(`/api/users/${user?.id}/change-password`, {
        method: "POST",
        data: data
      });
    },
    onSuccess: () => {
      toast({
        title: "Password changed",
        description: "Your password has been changed successfully.",
      });
      passwordForm.reset({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Password change failed",
        description: error.message || "Could not change password. Please verify your current password and try again.",
        variant: "destructive"
      });
    }
  });

  const onProfileSubmit = (data: z.infer<typeof profileFormSchema>) => {
    updateProfileMutation.mutate(data);
  };

  const onPasswordSubmit = (data: z.infer<typeof passwordFormSchema>) => {
    changePasswordMutation.mutate({
      currentPassword: data.currentPassword,
      newPassword: data.newPassword
    });
  };

  // Get role badge color based on role
  const getRoleBadgeColor = (role: string) => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return "bg-purple-100 text-purple-800 border-purple-200";
      case 'manager':
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  // Get team badge color based on team
  const getTeamBadgeColor = (team: string) => {
    switch (team?.toLowerCase()) {
      case 'research':
        return "bg-green-100 text-green-800 border-green-200";
      case 'testing':
        return "bg-amber-100 text-amber-800 border-amber-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  // Format date to a more readable format
  const formatDate = (dateString: string | Date | null | undefined) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: 'numeric', 
      month: 'long', 
      day: 'numeric'
    });
  };

  return (
    <MainLayout title="My Profile">
      <div className="space-y-6">
        <Card>
          <CardHeader className="px-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
              <div className="flex items-center space-x-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={user?.avatarUrl || ''} />
                  <AvatarFallback className="text-lg">{user?.fullName?.[0] || user?.username?.[0] || '?'}</AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-2xl">{user?.fullName}</CardTitle>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {user?.role && (
                      <Badge variant="outline" className={getRoleBadgeColor(user.role)}>
                        {user.role}
                      </Badge>
                    )}
                    {user?.team && (
                      <Badge variant="outline" className={getTeamBadgeColor(user.team)}>
                        {user.team} Team
                      </Badge>
                    )}
                    {user?.position && (
                      <Badge variant="outline">
                        {user.position}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-4 md:mt-0 flex gap-2">
                <Button variant="outline" onClick={() => setActiveTab("security")}>
                  <FileKey className="mr-2 h-4 w-4" />
                  Change Password
                </Button>
                <Button onClick={() => setIsEditing(!isEditing)}>
                  <Edit className="mr-2 h-4 w-4" />
                  {isEditing ? "Cancel Edit" : "Edit Profile"}
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Tabs for different sections */}
        <div>
          <Tabs 
            value={activeTab} 
            onValueChange={setActiveTab}
            className="space-y-4"
          >
            <TabsList className="grid w-full md:w-auto md:inline-grid grid-cols-2 md:grid-cols-3">
              <TabsTrigger value="overview">
                <User className="mr-2 h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="activity">
                <BarChart className="mr-2 h-4 w-4" />
                Activity
              </TabsTrigger>
              <TabsTrigger value="security">
                <FileKey className="mr-2 h-4 w-4" />
                Security
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview">
              <Card>
                <CardHeader>
                  <CardTitle>Profile Information</CardTitle>
                  <CardDescription>
                    View and update your personal information
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {isEditing ? (
                    <Form {...profileForm}>
                      <form 
                        onSubmit={profileForm.handleSubmit(onProfileSubmit)} 
                        className="space-y-6"
                      >
                        <div className="space-y-4">
                          <FormField
                            control={profileForm.control}
                            name="fullname"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Full Name</FormLabel>
                                <FormControl>
                                  <Input {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={profileForm.control}
                            name="username"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Username</FormLabel>
                                <FormControl>
                                  <Input {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={profileForm.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email</FormLabel>
                                <FormControl>
                                  <Input {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={profileForm.control}
                            name="avatarurl"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Avatar URL (Optional)</FormLabel>
                                <FormControl>
                                  <Input {...field} value={field.value || ""} />
                                </FormControl>
                                <FormDescription>
                                  Enter a URL for your profile image
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button 
                            type="button" 
                            variant="outline"
                            onClick={() => profileForm.reset()}
                          >
                            <Undo className="mr-2 h-4 w-4" />
                            Reset
                          </Button>
                          <Button 
                            type="submit"
                            disabled={updateProfileMutation.isPending}
                          >
                            <Save className="mr-2 h-4 w-4" />
                            Save Changes
                          </Button>
                        </div>
                      </form>
                    </Form>
                  ) : (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1">
                          <p className="text-sm text-gray-500 flex items-center">
                            <User className="mr-2 h-4 w-4" />
                            Full Name
                          </p>
                          <p className="font-medium">{user?.fullName || "Not specified"}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-gray-500 flex items-center">
                            <UserCog className="mr-2 h-4 w-4" />
                            Username
                          </p>
                          <p className="font-medium">{user?.username || "Not specified"}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-gray-500 flex items-center">
                            <Mail className="mr-2 h-4 w-4" />
                            Email
                          </p>
                          <p className="font-medium">{user?.email || "Not specified"}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-gray-500 flex items-center">
                            <Award className="mr-2 h-4 w-4" />
                            Position
                          </p>
                          <p className="font-medium">{user?.position || "Not specified"}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-gray-500 flex items-center">
                            <Building className="mr-2 h-4 w-4" />
                            Team
                          </p>
                          <p className="font-medium">{user?.team || "Not specified"}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-gray-500 flex items-center">
                            <Calendar className="mr-2 h-4 w-4" />
                            Member Since
                          </p>
                          <p className="font-medium">{formatDate(user?.createdAt)}</p>
                        </div>
                      </div>

                      <div className="pt-4">
                        <p className="text-sm text-gray-500 mb-2">Account Status</p>
                        <div className="flex items-center">
                          {user?.isActive ? (
                            <Badge variant="default" className="bg-green-100 text-green-800 border-green-200">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200">
                              Inactive
                            </Badge>
                          )}
                          <span className="ml-2 text-sm text-gray-500">
                            Last login: {formatDate(user?.lastLogin) || "Never"}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Activity Tab */}
            <TabsContent value="activity">
              <Card>
                <CardHeader>
                  <CardTitle>Activity History</CardTitle>
                  <CardDescription>
                    Your recent activities and actions in the system
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {!activityLogs || activityLogs.length === 0 ? (
                    <div className="text-center py-6">
                      <p className="text-gray-500">No activity logs found</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {activityLogs.map((log: any, index: number) => (
                        <div key={index} className="flex border-b border-gray-100 pb-4 last:border-0">
                          <div className="mr-4 flex-shrink-0">
                            <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                              <Clock className="h-4 w-4 text-blue-600" />
                            </div>
                          </div>
                          <div>
                            <p className="font-medium">{log.action}</p>
                            <p className="text-sm text-gray-500">
                              {typeof log.details === 'object' 
                                ? (log.details?.message || JSON.stringify(log.details))
                                : log.details}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              {new Date(log.createdAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
                <CardFooter className="flex justify-center">
                  <Button variant="outline">Load More</Button>
                </CardFooter>
              </Card>
            </TabsContent>

            {/* Security Tab */}
            <TabsContent value="security">
              <Card>
                <CardHeader>
                  <CardTitle>Security Settings</CardTitle>
                  <CardDescription>
                    Manage your password and security preferences
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...passwordForm}>
                    <form 
                      onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} 
                      className="space-y-6"
                    >
                      <div className="space-y-4">
                        <FormField
                          control={passwordForm.control}
                          name="currentPassword"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Current Password</FormLabel>
                              <FormControl>
                                <Input type="password" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={passwordForm.control}
                          name="newPassword"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>New Password</FormLabel>
                              <FormControl>
                                <Input type="password" {...field} />
                              </FormControl>
                              <FormDescription>
                                Password must be at least 6 characters
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={passwordForm.control}
                          name="confirmPassword"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Confirm New Password</FormLabel>
                              <FormControl>
                                <Input type="password" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="flex justify-end">
                        <Button 
                          type="submit"
                          disabled={changePasswordMutation.isPending}
                        >
                          Update Password
                        </Button>
                      </div>
                    </form>
                  </Form>

                  <Separator className="my-8" />

                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-medium">Account Security</h3>
                      <p className="text-sm text-gray-500 mt-1">
                        Additional security options for your account
                      </p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="border rounded-lg p-4">
                        <h4 className="font-medium">Last Login</h4>
                        <p className="text-sm text-gray-500 mt-1">
                          {formatDate(user?.lastLogin) || "Never logged in"}
                        </p>
                      </div>
                      
                      <div className="border rounded-lg p-4">
                        <h4 className="font-medium">Account Created</h4>
                        <p className="text-sm text-gray-500 mt-1">
                          {formatDate(user?.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </MainLayout>
  );
}