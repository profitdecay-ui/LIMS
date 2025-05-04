import React from 'react';
import { useQuery } from '@tanstack/react-query';

interface User {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: string;
  team: string;
  position: string;
  isActive: boolean;
}

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: Error | null;
}

const AuthContext = React.createContext<AuthContextType>({
  user: null,
  isAdmin: false,
  isAuthenticated: false,
  isLoading: true,
  error: null
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading, error } = useQuery({
    queryKey: ['/api/auth/me'],
    retry: false,
    refetchOnWindowFocus: false,
  });

  const isAuthenticated = !!user;
  const isAdmin = isAuthenticated && 
    (user && (user.role === 'admin' || (user as any)?.isadmin === true));

  const contextValue = {
    user: (user as User) || null,
    isAdmin,
    isAuthenticated,
    isLoading,
    error: error as Error | null
  };

  return React.createElement(
    AuthContext.Provider,
    { value: contextValue },
    children
  );
}

export function useAuth() {
  return React.useContext(AuthContext);
}
