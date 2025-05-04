import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { insertUserSchema } from "@shared/schema";
import { Beaker, LockKeyhole, Moon, Sun } from "lucide-react";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const registerSchema = insertUserSchema
  .extend({
    passwordConfirm: z.string().min(6, "Password must be at least 6 characters"),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: "Passwords do not match",
    path: ["passwordConfirm"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState<string>("login");
  const [location, setLocation] = useLocation();
  const { user, loginMutation, registerMutation } = useAuth();
  const { theme, setTheme } = useTheme();

  // Login form
  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  // Register form
  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      passwordConfirm: "",
      fullName: "",
      role: "user",
      isActive: true,
    },
  });

  // Redirect if user is already logged in
  useEffect(() => {
    if (user && location !== "/") {
      setLocation("/");
    }
  }, [user, location, setLocation]);

  // If user is logged in, don't show the auth page
  if (user) {
    return null;
  }

  const onLoginSubmit = (data: LoginFormValues) => {
    loginMutation.mutate(data);
  };

  const onRegisterSubmit = (data: RegisterFormValues) => {
    registerMutation.mutate(data);
  };

  // Theme toggle function
  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      {/* Theme toggle in fixed position */}
      <div className="absolute top-4 right-4 z-10">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? (
            <Sun className="h-[1.2rem] w-[1.2rem]" />
          ) : (
            <Moon className="h-[1.2rem] w-[1.2rem]" />
          )}
        </Button>
      </div>
      
      {/* Auth Form Side */}
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1 text-center">
            <div className="flex justify-center mb-2">
              <div className="h-12 w-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground">
                <Beaker className="h-6 w-6" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold">Laboratory Standards Management</CardTitle>
            <CardDescription>Enter your credentials to access the system</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <Form {...loginForm}>
                <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                  <FormField
                    control={loginForm.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter your username" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={loginForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="Enter your password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button 
                    type="submit" 
                    className="w-full mb-2" 
                    disabled={loginMutation.isPending}
                  >
                    {loginMutation.isPending ? "Logging in..." : "Login"}
                  </Button>
                  
                  {/* Quick login for testing */}
                  <Button 
                    type="button"
                    variant="outline"
                    className="w-full" 
                    onClick={() => {
                      loginForm.setValue('username', 'admin');
                      loginForm.setValue('password', 'password123');
                      loginForm.handleSubmit(onLoginSubmit)();
                    }}
                  >
                    Quick Login (for testing)
                  </Button>
                </form>
              </Form>
              {/* Login instructions removed */}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Hero Side */}
      <div className="hidden lg:flex lg:flex-1 bg-primary text-primary-foreground p-12 items-center justify-center flex-col">
        <div className="max-w-md space-y-6">
          <div className="flex items-center justify-center p-4 bg-primary/80 rounded-full mb-6 w-20 h-20 mx-auto">
            <Beaker className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-bold text-center">Laboratory Standards and Testing Management System</h1>
          <p className="text-primary-foreground/80 text-center">
            A comprehensive solution for managing laboratory standards, test methods, inventory, and test requests. Streamline your lab operations and ensure compliance with quality standards.
          </p>
          <div className="grid grid-cols-2 gap-4 mt-8">
            <div className="bg-primary/80 p-4 rounded-lg">
              <div className="flex mb-2 items-center">
                <LockKeyhole className="h-5 w-5 mr-2" />
                <h3 className="font-semibold">Secure Management</h3>
              </div>
              <p className="text-primary-foreground/80 text-sm">
                Role-based access control for all laboratory data and operations
              </p>
            </div>
            <div className="bg-primary/80 p-4 rounded-lg">
              <div className="flex mb-2 items-center">
                <Beaker className="h-5 w-5 mr-2" />
                <h3 className="font-semibold">Testing Workflow</h3>
              </div>
              <p className="text-primary-foreground/80 text-sm">
                Streamlined test request handling from submission to results approval
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
