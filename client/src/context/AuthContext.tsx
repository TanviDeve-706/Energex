import * as React from 'react';

const { createContext, useContext, useState, useEffect } = React;
type ReactNode = React.ReactNode;
import { useToast } from '@/hooks/use-toast';

interface User {
  id: string;
  username: string;
  userType: 'prosumer' | 'consumer';
  walletAddress: string | null;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, userType: 'prosumer' | 'consumer') => Promise<void>;
  logout: () => void;
  updateUserType: (userType: 'prosumer' | 'consumer') => void;
  connectMetaMaskWallet: (walletAddress: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const isAuthenticated = !!user;

  useEffect(() => {
    const storedUser = localStorage.getItem('energy-trading-user');
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        if (parsedUser.id && parsedUser.id.includes('-') && parsedUser.id.length > 20) {
          localStorage.removeItem('energy-trading-user');
          localStorage.removeItem('energy-trading-users');
          localStorage.removeItem('energy-trading-current-user');
          setUser(null);
        } else {
          setUser(parsedUser);
        }
      } catch {
        localStorage.removeItem('energy-trading-user');
        setUser(null);
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Login failed');
      }

      const data = await response.json();
      const userData = data.user;
      
      setUser(userData);
      localStorage.setItem('energy-trading-user', JSON.stringify(userData));
      
      toast({
        title: "Login Successful",
        description: `Welcome back, ${userData.username}!`,
      });
    } catch (error: any) {
      toast({
        title: "Login Failed",
        description: error.message || "Invalid credentials",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (username: string, password: string, userType: 'prosumer' | 'consumer') => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, userType }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Registration failed');
      }

      const data = await response.json();
      const userData = data.user;
      
      setUser(userData);
      localStorage.setItem('energy-trading-user', JSON.stringify(userData));
      
      toast({
        title: "Registration Successful",
        description: `Welcome to EnergyTrade, ${userData.username}!`,
      });
    } catch (error: any) {
      toast({
        title: "Registration Failed",
        description: error.message || "Failed to create account",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const connectMetaMaskWallet = async (walletAddress: string) => {
    if (!user) {
      throw new Error('No user logged in');
    }

    try {
      const response = await fetch('/api/wallet/connect', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'user-id': user.id 
        },
        body: JSON.stringify({ walletAddress }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to connect wallet');
      }

      const data = await response.json();
      const userData = data.user;
      
      setUser(userData);
      localStorage.setItem('energy-trading-user', JSON.stringify(userData));
      
      toast({
        title: "MetaMask Connected",
        description: "Your MetaMask wallet has been linked to your account.",
      });
    } catch (error: any) {
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to connect MetaMask wallet",
        variant: "destructive",
      });
      throw error;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('energy-trading-user');
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    });
  };

  const updateUserType = async (userType: 'prosumer' | 'consumer') => {
    if (!user) return;
    
    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userType }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update user type');
      }

      const data = await response.json();
      const userData = data.user;
      
      setUser(userData);
      localStorage.setItem('energy-trading-user', JSON.stringify(userData));
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update user type",
        variant: "destructive",
      });
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        login,
        register,
        logout,
        updateUserType,
        connectMetaMaskWallet,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
