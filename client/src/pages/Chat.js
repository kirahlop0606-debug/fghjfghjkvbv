import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import io from 'socket.io-client';
import axios from 'axios';
import { FaHashtag, FaSignOutAlt, FaHistory, FaVolumeUp, FaChevronDown, FaPlus } from 'react-icons/fa';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import Friends from './Friends';
import VoiceChannel from '../components/VoiceChannel';
import './Chat.css';

const Chat = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [socket, setSocket] = useState(null);
  const [servers, setServers] = useState([]);
  const [currentServer, setCurrentServer] = useState(null);
  const [currentChannel, setCurrentChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [showCreateServer, setShowCreateServer] = useState(false);
  const [newServerName, setNewServerName] = useState('');
  const [showFriends, setShowFriends] = useState(false);
  const [voiceChannel, setVoiceChannel] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    console.log('🔄 Создаем socket соединение...');
    const newSocket = io('http://localhost:5000', {
      auth: { token },
      transports: ['websocket'],
      reconnection: true
    });

    newSocket.on('connect', () => {
      console.log('✅ Socket подключен! ID:', newSocket.id);
      setSocket(newSocket);
    });

    newSocket.on('disconnect', () => {
      console.log('❌ Socket отключен');
    });

    newSocket.on('connect_error', (error) => {
      console.error('❌ Ошибка подключения:', error);
    });

    newSocket.on('message:new', (message) => {
      console.log('📨 ПОЛУЧЕНО СООБЩЕНИЕ:', message);
      if (message && message.author) {
        setMessages(prev => [...prev, message]);
      }
    });

    newSocket.on('users:online', (users) => {
      console.log('👥 Онлайн:', users.length);
      setOnlineUsers(users);
    });

    return () => {
      console.log('🔌 Закрываем соединение');
      newSocket.close();
    };
  }, [token]);

  useEffect(() => {
    fetchServers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (currentChannel && socket && socket.connected) {
      console.log('🔌 Присоединяемся к каналу:', currentChannel.name, 'ID:', currentChannel._id);
      fetchMessages();
      socket.emit('join:channel', currentChannel._id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentChannel, socket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchServers = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/servers');
      setServers(response.data);
      if (response.data.length > 0 && !currentServer) {
        selectServer(response.data[0]);
      }
    } catch (error) {
      console.error('Ошибка загрузки серверов:', error);
    }
  };

  const selectServer = (server) => {
    setCurrentServer(server);
    setShowFriends(false);
    if (server.channels.length > 0) {
      setCurrentChannel(server.channels[0]);
    }
    if (socket) {
      socket.emit('join:server', server._id);
    }
  };

  const fetchMessages = async () => {
    try {
      const response = await axios.get(
        `http://localhost:5000/api/messages/channel/${currentChannel._id}`
      );
      setMessages(response.data);
    } catch (error) {
      console.error('Ошибка загрузки сообщений:', error);
    }
  };

  const sendMessage = (e) => {
    e.preventDefault();
    
    if (!messageInput.trim()) {
      console.log('❌ Пустое сообщение');
      return;
    }
    
    if (!currentChannel) {
      console.log('❌ Нет текущего канала');
      return;
    }
    
    if (!socket || !socket.connected) {
      console.log('❌ Socket не подключен');
      alert('Нет соединения с сервером. Перезагрузите страницу.');
      return;
    }

    const messageData = {
      content: messageInput,
      channelId: currentChannel._id,
      serverId: currentServer._id
    };

    console.log('📤 ОТПРАВЛЯЕМ:', messageData);
    socket.emit('message:send', messageData);
    setMessageInput('');
  };

  const createServer = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/servers', {
        name: newServerName
      });
      setNewServerName('');
      setShowCreateServer(false);
      fetchServers();
    } catch (error) {
      console.error('Ошибка создания сервера:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const openFriends = () => {
    setShowFriends(true);
    setCurrentServer(null);
    setCurrentChannel(null);
    setVoiceChannel(null);
  };

  const joinVoiceChannel = (channel) => {
    // Находим текстовый канал с таким же именем или первый текстовый
    const textChannel = currentServer.channels.find(ch => 
      ch.type === 'text' && ch.name === channel.name
    ) || currentServer.channels.find(ch => ch.type === 'text');
    
    setVoiceChannel(channel);
    setCurrentChannel(textChannel);
  };

  const leaveVoiceChannel = () => {
    setVoiceChannel(null);
  };

  return (
    <div className="chat-container">
      <div className="servers-sidebar">
        <div 
          className={`server-icon home-icon ${showFriends ? 'active' : ''}`}
          onClick={openFriends}
        >
          D
        </div>
        
        <div className="server-separator"></div>

        {servers.map(server => (
          <div
            key={server._id}
            className={`server-icon ${currentServer?._id === server._id ? 'active' : ''}`}
            onClick={() => selectServer(server)}
          >
            <img src={server.icon} alt={server.name} />
          </div>
        ))}
        <div className="server-icon add-server" onClick={() => setShowCreateServer(true)}>
          +
        </div>
      </div>

      {showFriends ? (
        <>
          <div className="channels-sidebar">
            <div className="server-header">
              <span>Личные сообщения</span>
            </div>

            <div className="channels-list">
              <div 
                className="channel-item active"
                style={{ color: '#fff' }}
              >
                <FaHashtag />
                <span>Друзья</span>
              </div>
            </div>

            <div className="user-panel">
              <div className="user-avatar">
                <img src={user.avatar} alt={user.username} />
                <div className="status-badge"></div>
              </div>
              <div className="user-info">
                <div className="user-name">{user.username}</div>
                <div className="user-status">онлайн</div>
              </div>
              <div className="user-actions">
                <button className="icon-button" onClick={() => navigate('/logs')} title="История входов">
                  <FaHistory />
                </button>
                <button className="icon-button" onClick={handleLogout} title="Выйти">
                  <FaSignOutAlt />
                </button>
              </div>
            </div>
          </div>

          <div className="chat-main">
            <Friends />
          </div>
        </>
      ) : currentServer && (
        <>
          <div className="channels-sidebar">
            <div className="server-header">
              <span>{currentServer.name}</span>
              <FaChevronDown style={{ fontSize: '18px' }} />
            </div>

            <div className="channels-list">
              <div className="channel-category">
                <span>Текстовые каналы</span>
                <FaPlus style={{ fontSize: '14px', cursor: 'pointer' }} />
              </div>
              {currentServer.channels
                .filter(ch => ch.type === 'text')
                .map(channel => (
                  <div
                    key={channel._id}
                    className={`channel-item ${currentChannel?._id === channel._id ? 'active' : ''}`}
                    onClick={() => setCurrentChannel(channel)}
                  >
                    <FaHashtag />
                    <span>{channel.name}</span>
                  </div>
                ))}

              <div className="channel-category">
                <span>Голосовые каналы</span>
                <FaPlus style={{ fontSize: '14px', cursor: 'pointer' }} />
              </div>
              {currentServer.channels
                .filter(ch => ch.type === 'voice')
                .map(channel => (
                  <div
                    key={channel._id}
                    className={`channel-item voice-channel ${voiceChannel?._id === channel._id ? 'active' : ''}`}
                    onClick={() => joinVoiceChannel(channel)}
                    style={{ cursor: 'pointer' }}
                  >
                    <FaVolumeUp />
                    <span>{channel.name}</span>
                  </div>
                ))}
            </div>

            <div className="user-panel">
              <div className="user-avatar">
                <img src={user.avatar} alt={user.username} />
                <div className="status-badge"></div>
              </div>
              <div className="user-info">
                <div className="user-name">{user.username}</div>
                <div className="user-status">онлайн</div>
              </div>
              <div className="user-actions">
                <button className="icon-button" onClick={() => navigate('/logs')} title="История входов">
                  <FaHistory />
                </button>
                <button className="icon-button" onClick={handleLogout} title="Выйти">
                  <FaSignOutAlt />
                </button>
              </div>
            </div>
          </div>

          <div className="chat-main">
            {currentChannel && !voiceChannel && (
              <>
                <div className="chat-header">
                  <FaHashtag />
                  <h2>{currentChannel.name}</h2>
                </div>

                <div className="messages-container">
                  {messages.map((message, index) => (
                    <div key={message._id || index} className="message">
                      <img
                        src={message.author.avatar}
                        alt={message.author.username}
                        className="message-avatar"
                      />
                      <div className="message-content">
                        <div className="message-header">
                          <span className="message-author">{message.author.username}</span>
                          <span className="message-time">
                            {format(new Date(message.createdAt), 'dd.MM.yyyy HH:mm', { locale: ru })}
                          </span>
                        </div>
                        <div className="message-text">{message.content}</div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                <div className="message-input-container">
                  <form onSubmit={sendMessage}>
                    <div className="message-input-wrapper">
                      <input
                        type="text"
                        className="message-input"
                        placeholder={`Написать в #${currentChannel.name}`}
                        value={messageInput}
                        onChange={(e) => setMessageInput(e.target.value)}
                      />
                      <button type="submit" className="send-button">
                        Отправить
                      </button>
                    </div>
                  </form>
                </div>
              </>
            )}
            
            {voiceChannel && (
              <VoiceChannel 
                socket={socket}
                user={user}
                channelId={voiceChannel._id}
                channelName={voiceChannel.name}
                currentChannel={currentChannel}
                messages={messages}
                messageInput={messageInput}
                setMessageInput={setMessageInput}
                sendMessage={sendMessage}
                messagesEndRef={messagesEndRef}
                onLeave={leaveVoiceChannel}
              />
            )}
          </div>

          <div className="members-sidebar">
            <div className="members-section">
              <div className="members-title">Онлайн — {onlineUsers.length}</div>
              {onlineUsers.map((u, i) => (
                <div key={i} className="member-item">
                  <div className="member-avatar">
                    <img src={u.avatar} alt={u.username} />
                    <div className="status-indicator status-online"></div>
                  </div>
                  <span className="member-name">{u.username}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {showCreateServer && (
        <div className="modal-overlay" onClick={() => setShowCreateServer(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Создайте свой сервер</h2>
              <p className="modal-subtitle">
                Ваш сервер — это место, где вы можете общаться с друзьями. Создайте свой и начните общение.
              </p>
            </div>
            <form onSubmit={createServer} className="modal-form">
              <div className="form-group">
                <label>Название сервера</label>
                <input
                  type="text"
                  value={newServerName}
                  onChange={(e) => setNewServerName(e.target.value)}
                  placeholder="Мой классный сервер"
                  required
                  autoFocus
                />
              </div>
            </form>
            <div className="modal-actions">
              <button type="button" className="button-secondary" onClick={() => setShowCreateServer(false)}>
                Назад
              </button>
              <button onClick={createServer} className="auth-button">
                Создать
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chat;
