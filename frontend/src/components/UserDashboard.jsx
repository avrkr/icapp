import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import io from 'socket.io-client';
import './UserDashboard.css';

const UserDashboard = () => {
  const [users, setUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState('All');
  const [socket, setSocket] = useState(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const socketRef = useRef();

  useEffect(() => {
    if (!user) return;

    fetchUsers();
    setupSocket();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user]);

  const setupSocket = () => {
    if (!user) return;

    const newSocket = io(import.meta.env.VITE_SOCKET_URL);
    socketRef.current = newSocket;
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Socket connected (UserDashboard):', newSocket.id);
      const uid = user?.id || user?._id;
      if (uid) {
        newSocket.emit('user-online', uid);
      } else {
        console.warn('No user id available to emit user-online');
      }
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connect_error (UserDashboard):', err);
    });

    newSocket.on('online-users', (onlineUserIds) => {
      console.log('Received online-users (UserDashboard):', onlineUserIds);
      setOnlineUsers(onlineUserIds);
    });

    newSocket.on('attention-requested', (data) => {
      alert(`Attention requested by ${data.fromUser.name} in your chat!`);
    });
  };

  const fetchUsers = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/users/public`);
      setUsers(res.data.filter(u => u._id !== (user?.id || user?._id)));
    } catch (error) {
      console.error('Error fetching users:', error.response || error.message || error);
    }
  };

  const startChat = (otherUser) => {
    navigate(`/chat/${otherUser._id}`);
  };

  const requestAttention = (otherUser) => {
    if (socketRef.current) {
      const room = [user.id, otherUser._id].sort().join('_');
      socketRef.current.emit('request-attention', {
        room,
        receiverId: otherUser._id,
        fromUser: { id: user.id, name: user.name }
      });
      startChat(otherUser);
    }
  };

  const filteredUsers = users.filter(u => 
    selectedTeam === 'All' || u.team === selectedTeam
  );

  const teams = ['All', ...new Set(users.map(u => u.team))];

  const isUserOnline = (userId) => onlineUsers.includes(userId);

  return (
    <div className="user-dashboard">
      <header className="user-header">
        <div className="user-header-content">
          <h1>Welcome, {user?.name}</h1>
          <div className="user-header-info">
            <span className="user-team">Team: {user?.team}</span>
            <button className="user-logout-btn" onClick={logout}>Logout</button>
          </div>
        </div>
      </header>

      <div className="user-content">
        <div className="online-users-section">
          <div className="online-users-header">
            <h3 className="online-users-title">Online Users</h3>
            <span className="online-count">{onlineUsers.length}</span>
          </div>
          <div className="online-users-grid">
            {filteredUsers
              .filter(u => isUserOnline(u._id))
              .map(onlineUser => (
                <div key={onlineUser._id} className="online-user-card">
                  <div className="online-user-status"></div>
                  <div className="online-user-info">
                    <div className="online-user-name">{onlineUser.name}</div>
                    <div className="online-user-team">{onlineUser.team}</div>
                  </div>
                </div>
              ))}

            {filteredUsers.filter(u => isUserOnline(u._id)).length === 0 && (
              <p className="no-online-users">No online users in {selectedTeam} team</p>
            )}
          </div>
        </div>

        <div className="section-header">
          <h2 className="section-title">All Users</h2>
          <div className="team-filter">
            {teams.map(team => (
              <button
                key={team}
                className={`team-filter-btn ${selectedTeam === team ? 'active' : ''}`}
                onClick={() => setSelectedTeam(team)}
              >
                {team}
              </button>
            ))}
          </div>
        </div>

        <div className="users-grid">
          {filteredUsers.map(otherUser => (
            <div key={otherUser._id} className="user-card">
              <div className="user-card-header">
                <div className={`user-status ${isUserOnline(otherUser._id) ? 'online' : 'offline'}`}></div>
                <h3 className="user-name">{otherUser.name}</h3>
              </div>

              <div className="user-details">
                <div className="user-detail"><span className="user-detail-icon">📧</span>{otherUser.email}</div>
                <div className="user-detail"><span className="user-detail-icon">☎️</span>{otherUser.extensions}</div>
                <div className="user-detail"><span className="user-detail-icon">🏢</span><span className={`user-team-badge team-${otherUser.team.toLowerCase()}`}>{otherUser.team}</span></div>
              </div>

              <div className="user-actions">
                <button 
                  className={`user-action-btn chat-btn`} 
                  onClick={() => startChat(otherUser)}
                  disabled={!isUserOnline(otherUser._id)}
                >
                  Chat
                </button>
                <button 
                  className={`user-action-btn attention-btn`}
                  onClick={() => requestAttention(otherUser)}
                  disabled={!isUserOnline(otherUser._id)}
                >
                  Request Attention
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;