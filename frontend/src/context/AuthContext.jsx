import React, { createContext, useContext, useState, useEffect } from 'react';
import { loginUser, registerUser, getCurrentUser, updateUserProfile, logoutUser } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('talenttrail_token') || null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Sync token and load active user profile on mount
  useEffect(() => {
    const initializeAuth = async () => {
      setIsLoading(true);
      try {
        const storedToken = localStorage.getItem('talenttrail_token');
        if (storedToken) {
          setToken(storedToken);
          const userData = await getCurrentUser();
          if (userData && userData.id > 0) {
            setUser(userData);
          } else {
            // Token expired or invalid
            localStorage.removeItem('talenttrail_token');
            setToken(null);
            setUser(null);
          }
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('Failed to load authenticated user profile:', err);
        localStorage.removeItem('talenttrail_token');
        setToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (username, password) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const data = await loginUser({ username, password });
      if (data && data.access_token) {
        localStorage.setItem('talenttrail_token', data.access_token);
        setToken(data.access_token);
        setUser(data.user);
        return { success: true, user: data.user };
      }
      throw new Error('No access token returned');
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Login failed';
      setAuthError(msg);
      return { success: false, error: msg };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const data = await registerUser(userData);
      if (data && data.access_token) {
        localStorage.setItem('talenttrail_token', data.access_token);
        setToken(data.access_token);
        setUser(data.user);
        return { success: true, user: data.user };
      }
      throw new Error('Registration did not return access token');
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Registration failed';
      setAuthError(msg);
      return { success: false, error: msg };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await logoutUser();
    } catch (e) {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('talenttrail_token');
      setToken(null);
      setUser(null);
      setAuthError(null);
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const updated = await updateUserProfile(profileData);
      setUser(updated);
      return { success: true, user: updated };
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Update failed';
      return { success: false, error: msg };
    }
  };

  const loginDemoCandidate = async () => {
    return await login('priya_sharma', 'talenttrail2026');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        authError,
        setAuthError,
        login,
        register,
        logout,
        updateProfile,
        loginDemoCandidate,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
