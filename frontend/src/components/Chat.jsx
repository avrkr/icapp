import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import io from 'socket.io-client';
import './Chat.css';

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState(null);
  const [typing, setTyping] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [socket, setSocket] = useState(null);
  const { user } = useAuth();
  const { userId } = useParams();
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const socketRef = useRef();

  useEffect(() => {
    if (!user) return;

    fetchOtherUser();
    fetchMessages();
    setupSocket();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [userId, user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const setupSocket = () => {
    if (!user) return;

    const newSocket = io(import.meta.env.VITE_SOCKET_URL);
    socketRef.current = newSocket;
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Socket connected (Chat):', newSocket.id);
      try {
        const uid = user?.id || user?._id;
        if (uid) {
          newSocket.emit('user-online', uid);
        }
        const room = [uid, userId].sort().join('_');
        newSocket.emit('join-room', room);
      } catch (err) {
        console.error('Socket join-room failed:', err);
      }
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connect_error (Chat):', err);
    });

    newSocket.on('receive-message', (message) => {
      setMessages(prev => [...prev, message]);
    });

    newSocket.on('user-typing', (data) => {
      if (data.userId !== user.id) {
        setIsTyping(true);
      }
    });

    newSocket.on('user-stop-typing', (data) => {
      if (data.userId !== user.id) {
        setIsTyping(false);
      }
    });

    newSocket.on('attention-requested', (data) => {
      alert(`${data.fromUser.name} is requesting your attention!`);
    });
  };

  const fetchOtherUser = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/users/public`);
      const userData = res.data.find(u => u._id === userId);
      setOtherUser(userData);
    } catch (error) {
      console.error('Error fetching user:', error.response || error.message || error);
    }
  };

  const fetchMessages = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/chat/messages/${user.id}/${userId}`
      );
      setMessages(res.data);
    } catch (error) {
      console.error('Error fetching messages:', error.response || error.message || error);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      const messageData = {
        receiverId: userId,
        content: newMessage,
        messageType: 'text'
      };

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/chat/messages`,
        messageData
      );

      const room = [user.id || user._id, userId].sort().join('_');
      socketRef.current.emit('send-message', {
        ...res.data,
        room,
        receiverId: userId
      });

      setNewMessage('');
      stopTyping();
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleTyping = () => {
    if (!typing) {
      setTyping(true);
      const room = [user.id, userId].sort().join('_');
      socketRef.current.emit('typing-start', { room, userId: user.id });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, 1000);
  };

  const stopTyping = () => {
    setTyping(false);
    const room = [user.id, userId].sort().join('_');
    socketRef.current.emit('typing-stop', { room, userId: user.id });
  };

  const uploadFile = async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const uploadRes = await axios.post(
        `${import.meta.env.VITE_API_URL}/chat/upload`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      const messageData = {
        receiverId: userId,
        content: `File: ${file.name}`,
        messageType: 'file',
        fileUrl: uploadRes.data.url,
        fileName: file.name
      };

      const messageRes = await axios.post(
        `${import.meta.env.VITE_API_URL}/chat/messages`,
        messageData
      );

      const room = [user.id || user._id, userId].sort().join('_');
      socketRef.current.emit('send-message', {
        ...messageRes.data,
        room,
        receiverId: userId
      });
    } catch (error) {
      console.error('Error uploading file:', error);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      uploadFile(file);
    }
  };

  const requestAttention = () => {
    const room = [user.id, userId].sort().join('_');
    socketRef.current.emit('request-attention', {
      room,
      fromUser: { id: user.id, name: user.name }
    });
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  if (!otherUser) {
    return <div>Loading...</div>;
  }

  return (
    <div className="chat-container">
      <div className="chat-sidebar">
        <div className="chat-sidebar-header">
          <h2>Chat App</h2>
        </div>
        <button 
          onClick={() => navigate('/dashboard')}
          style={{ 
            margin: '1rem', 
            background: 'transparent', 
            border: '1px solid white' 
          }}
        >
          Back to Dashboard
        </button>
      </div>

      <div className="chat-main">
        <div className="chat-header">
          <div>
            <h3>{otherUser.name}</h3>
            <p style={{ color: '#666', fontSize: '0.9rem' }}>
              {otherUser.team} • {otherUser.email}
            </p>
          </div>
          <button 
            onClick={requestAttention}
            className="attention-button"
          >
            Request Attention
          </button>
        </div>

        <div className="chat-messages">
          {messages.map((message) => (
            <div
              key={message._id}
              className={`message ${message.sender._id === user.id ? 'own' : ''}`}
            >
              {message.sender._id !== user.id && (
                <div className="message-sender">{message.sender.name}</div>
              )}
              <div className="message-bubble">
                {message.content}
                {message.messageType === 'file' && message.fileUrl && (
                  <div className="file-message">
                    <span>📎</span>
                    <a 
                      href={`${import.meta.env.VITE_API_URL}${message.fileUrl}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                    >
                      {message.fileName || 'Download file'}
                    </a>
                  </div>
                )}
                <div className="message-time">
                  {formatTime(message.createdAt)}
                </div>
              </div>
            </div>
          ))}
          
          {isTyping && (
            <div className="typing-indicator">
              {otherUser.name} is typing...
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-container">
          <form onSubmit={sendMessage} className="chat-input-form">
            <input
              type="text"
              className="chat-input"
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                handleTyping();
              }}
              placeholder="Type a message..."
            />
            <button
              type="button"
              className="file-button"
              onClick={() => fileInputRef.current?.click()}
              title="Send file"
            >
              📎
            </button>
            <button
              type="button"
              className="emoji-button"
              title="Send emoji"
              onClick={() => setNewMessage(prev => prev + '😊')}
            >
              😊
            </button>
            <button type="submit">Send</button>
          </form>
          
          <input
            type="file"
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleFileSelect}
          />
        </div>
      </div>
    </div>
  );
};

export default Chat;