import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FaUserFriends, FaUserPlus, FaComments, FaEllipsisV } from 'react-icons/fa';
import './Chat.css';

const Friends = () => {
  const [friends, setFriends] = useState([]);
  const [activeTab, setActiveTab] = useState('online');
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [friendUsername, setFriendUsername] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchFriends();
  }, []);

  const fetchFriends = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/friends');
      setFriends(response.data);
    } catch (error) {
      console.error('Ошибка загрузки друзей:', error);
    }
  };

  const sendFriendRequest = async (e) => {
    e.preventDefault();
    setError('');
    
    try {
      await axios.post('http://localhost:5000/api/friends/request', {
        username: friendUsername
      });
      setFriendUsername('');
      setShowAddFriend(false);
      fetchFriends();
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка отправки запроса');
    }
  };

  const acceptFriend = async (friendId) => {
    try {
      await axios.post(`http://localhost:5000/api/friends/accept/${friendId}`);
      fetchFriends();
    } catch (error) {
      console.error('Ошибка принятия запроса:', error);
    }
  };

  const removeFriend = async (friendId) => {
    try {
      await axios.delete(`http://localhost:5000/api/friends/${friendId}`);
      fetchFriends();
    } catch (error) {
      console.error('Ошибка удаления друга:', error);
    }
  };

  const filteredFriends = friends.filter(friend => {
    if (activeTab === 'online') return friend.status === 'online' && friend.friend_status === 'accepted';
    if (activeTab === 'all') return friend.friend_status === 'accepted';
    if (activeTab === 'pending') return friend.friend_status === 'pending';
    return true;
  });

  return (
    <div className="friends-container">
      <div className="friends-header">
        <FaUserFriends style={{ color: '#80848e', fontSize: '24px' }} />
        <span style={{ color: '#f2f3f5', fontWeight: 600, fontSize: '16px' }}>Друзья</span>
        
        <div className="friends-tabs">
          <button 
            className={`friends-tab ${activeTab === 'online' ? 'active' : ''}`}
            onClick={() => setActiveTab('online')}
          >
            Онлайн
          </button>
          <button 
            className={`friends-tab ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            Все
          </button>
          <button 
            className={`friends-tab ${activeTab === 'pending' ? 'active' : ''}`}
            onClick={() => setActiveTab('pending')}
          >
            Ожидание
          </button>
          <button 
            className="friends-tab add-friend"
            onClick={() => setShowAddFriend(!showAddFriend)}
          >
            Добавить в друзья
          </button>
        </div>
      </div>

      <div className="friends-content">
        {showAddFriend && (
          <div style={{ marginBottom: '20px', background: '#2b2d31', padding: '16px', borderRadius: '8px' }}>
            <h3 style={{ color: '#f2f3f5', marginBottom: '12px', fontSize: '16px', fontWeight: 600 }}>
              Добавить друга
            </h3>
            {error && <div className="error-message" style={{ marginBottom: '12px' }}>{error}</div>}
            <form onSubmit={sendFriendRequest} style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                placeholder="Введите имя пользователя"
                value={friendUsername}
                onChange={(e) => setFriendUsername(e.target.value)}
                style={{
                  flex: 1,
                  background: '#1e1f22',
                  border: '1px solid #1e1f22',
                  borderRadius: '3px',
                  padding: '10px',
                  color: '#dbdee1',
                  fontSize: '16px'
                }}
              />
              <button type="submit" className="auth-button">
                Отправить запрос
              </button>
            </form>
          </div>
        )}

        <h2 style={{ color: '#949ba4', fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.02em' }}>
          {activeTab === 'online' ? `Онлайн — ${filteredFriends.length}` : 
           activeTab === 'pending' ? `Ожидание — ${filteredFriends.length}` :
           `Все друзья — ${filteredFriends.length}`}
        </h2>

        {filteredFriends.map(friend => (
          <div key={friend.id} className="friend-item">
            <div className="friend-avatar">
              <img src={friend.avatar} alt={friend.username} style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
              <div className={`status-indicator status-${friend.status}`}></div>
            </div>
            
            <div className="friend-info">
              <div className="friend-name">{friend.username}</div>
              <div className="friend-status">
                {friend.custom_status || (friend.status === 'online' ? 'В сети' : 'Не в сети')}
              </div>
            </div>

            <div className="friend-actions">
              {friend.friend_status === 'pending' ? (
                <button className="friend-action-btn" onClick={() => acceptFriend(friend.id)} title="Принять">
                  <FaUserPlus />
                </button>
              ) : (
                <button className="friend-action-btn" title="Написать">
                  <FaComments />
                </button>
              )}
              <button className="friend-action-btn" onClick={() => removeFriend(friend.id)} title="Удалить">
                <FaEllipsisV />
              </button>
            </div>
          </div>
        ))}

        {filteredFriends.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px', color: '#949ba4' }}>
            {activeTab === 'pending' ? 'Нет ожидающих запросов' : 'Нет друзей'}
          </div>
        )}
      </div>
    </div>
  );
};

export default Friends;
