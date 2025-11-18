import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import './AdminDashboard.css';
import io from 'socket.io-client';

const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    extensions: '',
    team: 'Sales'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { logout, user: authUser } = useAuth();
  const [onlineUsers, setOnlineUsers] = useState([]);
  const socketRef = useRef();

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (!authUser) return;

    const socket = io(import.meta.env.VITE_SOCKET_URL);
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Socket connected (AdminDashboard):', socket.id);
      const uid = authUser?.id || authUser?._id;
      if (uid) socket.emit('user-online', uid);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connect_error (AdminDashboard):', err);
    });

    socket.on('online-users', (ids) => {
      console.log('Received online-users (AdminDashboard):', ids);
      setOnlineUsers(ids);
    });

    return () => {
      socket.disconnect();
    };
  }, [authUser]);

  useEffect(() => {
    console.log('AdminDashboard mounted, auth user:', authUser);
  }, [authUser]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/users`);
      console.log('fetchUsers response:', res);
      setUsers(res.data);
      setError('');
    } catch (error) {
      const serverMessage = error.response?.data?.message || error.message;
      setError(`Error fetching users: ${serverMessage}`);
      console.error('Error fetching users:', error.response || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await axios.post(`${import.meta.env.VITE_API_URL}/users`, formData);
      setShowForm(false);
      setFormData({ name: '', email: '', extensions: '', team: 'Sales' });
      setSuccess('User created successfully! Login credentials sent via email.');
      fetchUsers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.response?.data?.message || 'Error creating user');
    } finally {
      setLoading(false);
    }
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      extensions: user.extensions,
      team: user.team
    });
    setShowForm(true);
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await axios.put(`${import.meta.env.VITE_API_URL}/users/${editingUser._id}`, formData);
      setShowForm(false);
      setEditingUser(null);
      setFormData({ name: '', email: '', extensions: '', team: 'Sales' });
      setSuccess('User updated successfully!');
      fetchUsers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.response?.data?.message || 'Error updating user');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        setLoading(true);
        await axios.delete(`${import.meta.env.VITE_API_URL}/users/${userId}`);
        setSuccess('User deleted successfully!');
        fetchUsers();
        setTimeout(() => setSuccess(''), 3000);
      } catch (error) {
        setError('Error deleting user');
      } finally {
        setLoading(false);
      }
    }
  };

  const toggleUserStatus = async (user) => {
    try {
      setLoading(true);
      await axios.put(`${import.meta.env.VITE_API_URL}/users/${user._id}`, {
        isActive: !user.isActive
      });
      setSuccess(`User ${!user.isActive ? 'activated' : 'deactivated'} successfully!`);
      fetchUsers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError('Error updating user status');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingUser(null);
    setFormData({ name: '', email: '', extensions: '', team: 'Sales' });
    setError('');
  };

  return (
    <div className="admin-dashboard">
      <header className="admin-header">
        <div className="header-content">
          <h1>Admin Dashboard</h1>
          <div className="header-actions">
            <span className="admin-welcome">Welcome, Admin</span>
            <button className="logout-btn" onClick={logout}>Logout</button>
          </div>
        </div>
      </header>

      <div className="admin-content">
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div className="dashboard-section">
          <div className="section-header">
            <h2>User Management</h2>
            <button 
              className="btn btn-primary"
              onClick={() => setShowForm(true)}
              disabled={loading}
            >
              + Create New User
            </button>
          </div>

          {showForm && (
            <div className="modal-overlay">
              <div className="modal">
                <div className="modal-header">
                  <h3>{editingUser ? 'Edit User' : 'Create New User'}</h3>
                  <button className="close-btn" onClick={resetForm}>×</button>
                </div>
                <form onSubmit={editingUser ? handleUpdateUser : handleCreateUser}>
                  <div className="form-group">
                    <label>Full Name *</label>
                    <input
                      type="text"
                      placeholder="Enter full name"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Email Address *</label>
                    <input
                      type="email"
                      placeholder="Enter email address"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Extensions *</label>
                    <input
                      type="text"
                      placeholder="Enter extensions"
                      value={formData.extensions}
                      onChange={(e) => setFormData({...formData, extensions: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Team *</label>
                    <select
                      value={formData.team}
                      onChange={(e) => setFormData({...formData, team: e.target.value})}
                    >
                      <option value="Sales">Sales</option>
                      <option value="Support">Support</option>
                      <option value="Development">Development</option>
                      <option value="Marketing">Marketing</option>
                      <option value="Administration">Administration</option>
                    </select>
                  </div>

                  <div className="form-actions">
                    <button 
                      type="button" 
                      className="btn btn-secondary"
                      onClick={resetForm}
                      disabled={loading}
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary"
                      disabled={loading}
                    >
                      {loading ? 'Processing...' : (editingUser ? 'Update User' : 'Create User')}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {loading && !showForm ? (
            <div className="loading">Loading users...</div>
          ) : (
            <div className="users-table-container">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Extensions</th>
                    <th>Team</th>
                    <th>Status</th>
                    <th>Role</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user._id} className={!user.isActive ? 'inactive' : ''}>
                      <td className="user-name">
                        <div className="name-avatar">
                          <div className="avatar">
                            {user.name.split(' ').map(n => n[0]).join('')}
                          </div>
                          {user.name}
                        </div>
                      </td>
                      <td className="user-email">{user.email}</td>
                      <td className="user-extensions">{user.extensions}</td>
                      <td className="user-team">
                        <span className={`team-badge team-${user.team.toLowerCase()}`}>
                          {user.team}
                        </span>
                      </td>
                      <td className="user-status">
                        {(() => {
                          const isOnline = onlineUsers.includes(user._id);
                          const cls = isOnline ? 'active' : (user.isActive ? 'active' : 'inactive');
                          const txt = isOnline ? 'Online' : (user.isActive ? 'Active' : 'Inactive');
                          return (
                            <span className={`status-badge ${cls}`}>
                              {txt}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="user-role">
                        <span className={`role-badge ${user.role}`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="user-actions">
                        <button
                          className="btn-action edit"
                          onClick={() => handleEditUser(user)}
                          title="Edit user"
                        >
                          ✏️
                        </button>
                        <button
                          className="btn-action status"
                          onClick={() => toggleUserStatus(user)}
                          title={user.isActive ? 'Deactivate user' : 'Activate user'}
                        >
                          {user.isActive ? '⏸️' : '▶️'}
                        </button>
                        <button
                          className="btn-action delete"
                          onClick={() => handleDeleteUser(user._id)}
                          title="Delete user"
                          disabled={user.role === 'admin'}
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {users.length === 0 && (
                <div className="empty-state">
                  <div className="empty-icon">👥</div>
                  <h3>No Users Found</h3>
                  <p>Create your first user to get started</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="dashboard-stats">
          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-info">
              <h3>{users.length}</h3>
              <p>Total Users</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-info">
              <h3>{users.filter(u => u.isActive).length}</h3>
              <p>Active Users</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">👑</div>
            <div className="stat-info">
              <h3>{users.filter(u => u.role === 'admin').length}</h3>
              <p>Admins</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🏢</div>
            <div className="stat-info">
              <h3>{new Set(users.map(u => u.team)).size}</h3>
              <p>Teams</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;