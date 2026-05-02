import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { FaArrowLeft, FaDesktop, FaMobile, FaCheckCircle, FaTimesCircle } from 'react-icons/fa';
import './LoginLogs.css';

const LoginLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/logs/my-logins');
      setLogs(response.data);
    } catch (error) {
      console.error('Ошибка загрузки логов:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="logs-container">
      <div className="logs-header">
        <button className="back-button" onClick={() => navigate('/chat')}>
          <FaArrowLeft /> Назад
        </button>
        <h1>История входов в аккаунт</h1>
      </div>

      <div className="logs-content">
        {loading ? (
          <div className="loading">Загрузка...</div>
        ) : logs.length === 0 ? (
          <div className="empty-state">История входов пуста</div>
        ) : (
          <div className="logs-list">
            {logs.map((log) => (
              <div key={log._id} className="log-item">
                <div className="log-icon">
                  {log.device === 'Mobile' ? <FaMobile /> : <FaDesktop />}
                </div>
                <div className="log-details">
                  <div className="log-main">
                    <span className="log-device">
                      {log.browser} на {log.os}
                    </span>
                    <span className={`log-status ${log.success ? 'success' : 'failed'}`}>
                      {log.success ? <FaCheckCircle /> : <FaTimesCircle />}
                      {log.success ? 'Успешно' : 'Неудачно'}
                    </span>
                  </div>
                  <div className="log-meta">
                    <span className="log-ip">IP: {log.ipAddress}</span>
                    <span className="log-time">
                      {format(new Date(log.timestamp), 'dd MMMM yyyy, HH:mm', { locale: ru })}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginLogs;
