import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      console.log('AuthContext: token from storage', token);
      console.log('AuthContext: axios default Authorization', axios.defaults.headers.common['Authorization']);
      // Verify token and get user data
      verifyToken();
    } else {
      setLoading(false);
    }
  }, [token]);

  const verifyToken = async () => {
    try {
      // You might want to create a verify token endpoint
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/auth/verify`);
      setUser(res.data.user);
    } catch (error) {
      console.error('verifyToken error:', error.response || error.message || error);
      // If server returned JSON body with message, log it
      if (error.response?.data) console.error('verifyToken response data:', error.response.data);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const res = await axios.post(`${import.meta.env.VITE_API_URL}/auth/login`, {
      email,
      password
    });

    if (res.data.success) {
      const { token, user, requiresPasswordChange } = res.data;
      localStorage.setItem('token', token);
      setToken(token);
      setUser(user);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      if (requiresPasswordChange) {
        return { requiresPasswordChange: true };
      }
    }

    // Return the user object for callers (e.g., Login.jsx) to make navigation decisions
    return { success: true, user: res.data.user };
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  };

  const value = {
    user,
    login,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};