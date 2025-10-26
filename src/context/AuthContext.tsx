import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import authService from '../services/authService';
import type { Entrenador, LoginRequest } from '../types';

interface AuthContextType {
  entrenador: Entrenador | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
  refreshEntrenador: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [entrenador, setEntrenador] = useState<Entrenador | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      if (authService.isAuthenticated()) {
        try {
          const { entrenador: userData } = await authService.getMe();
          setEntrenador(userData);
        } catch (error) {
          console.error('Error al verificar autenticación:', error);
          authService.logout();
        }
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (credentials: LoginRequest) => {
    const response = await authService.login(credentials);
    setEntrenador(response.entrenador);
  };

  const logout = () => {
    authService.logout();
    setEntrenador(null);
  };

  const refreshEntrenador = async () => {
    if (authService.isAuthenticated()) {
      const { entrenador: userData } = await authService.getMe();
      setEntrenador(userData);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        entrenador,
        isAuthenticated: !!entrenador,
        isLoading,
        login,
        logout,
        refreshEntrenador,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
}
