
import React, { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import './ChatBox.css';

// Helper to get token from localStorage
function getAuthToken() {
  return localStorage.getItem('user_token');
}

const SOCKET_URL = 'http://localhost:4000';

const ChatBox = ({ currentUserId, targetUserId, targetUserName }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const socketRef = useRef();
  const messagesEndRef = useRef();
  const roomId = [currentUserId, targetUserId].sort().join('-');

  useEffect(() => {
    // Fetch chat history with token
    const token = getAuthToken();
    axios.get(`/api/messages/${targetUserId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then(res => setMessages(res.data))
      .catch(() => setMessages([]));
  }, [targetUserId]);

  useEffect(() => {
    socketRef.current = io(SOCKET_URL, { transports: ['websocket'] });
    socketRef.current.emit('joinRoom', { roomId });
    socketRef.current.on('receiveMessage', (msg) => {
      if (msg.roomId === roomId) setMessages(prev => [...prev, msg]);
    });
    return () => {
      socketRef.current.disconnect();
    };
  }, [roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const msg = {
      roomId,
      message: input,
      senderId: currentUserId,
      receiverId: targetUserId,
      timestamp: new Date().toISOString(),
    };
    socketRef.current.emit('sendMessage', msg);
    setMessages(prev => [...prev, { ...msg, content: input }]);
    setInput('');
    // Save to DB with token
    const token = getAuthToken();
    await axios.post('/api/messages', { receiver: targetUserId, content: input }, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
  };

  return (
    <div className="chatbox-container">
      <div className="chatbox-header">Chat with {targetUserName}</div>
      <div className="chatbox-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`chatbox-message ${msg.senderId === currentUserId || msg.sender === currentUserId ? 'me' : 'them'}`}>{msg.content || msg.message}</div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <form className="chatbox-input-row" onSubmit={sendMessage}>
        <input value={input} onChange={e => setInput(e.target.value)} placeholder="Type a message..." />
        <button type="submit">Send</button>
      </form>
    </div>
  );
};

export default ChatBox;
