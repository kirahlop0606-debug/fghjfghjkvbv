import React, { useEffect, useRef, useState } from 'react';
import Peer from 'simple-peer';
import { FaMicrophone, FaMicrophoneSlash, FaPhoneSlash, FaVideo, FaVideoSlash, FaDesktop, FaExpand, FaCompress, FaHashtag } from 'react-icons/fa';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import './VoiceChannel.css';

const VoiceChannel = ({ socket, user, channelId, channelName, currentChannel, messages, messageInput, setMessageInput, sendMessage, messagesEndRef, onLeave }) => {
  const [peers, setPeers] = useState([]);
  const [muted, setMuted] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [fullscreenUser, setFullscreenUser] = useState(null);
  const userStream = useRef();
  const screenStream = useRef();
  const peersRef = useRef([]);
  const userVideoRef = useRef();

  useEffect(() => {
    startStream();

    socket.on('voice:users', users => {
      const peers = [];
      users.forEach(u => {
        if (u.userId !== user.id) {
          const peer = createPeer(u.socketId, socket.id, userStream.current);
          peersRef.current.push({
            peerID: u.socketId,
            peer,
            username: u.username,
            avatar: u.avatar,
            userId: u.userId
          });
          peers.push({
            peerID: u.socketId,
            peer,
            username: u.username,
            avatar: u.avatar,
            userId: u.userId
          });
        }
      });
      setPeers(peers);
    });

    socket.on('voice:user-joined', payload => {
      const peer = addPeer(payload.signal, payload.callerID, userStream.current);
      peersRef.current.push({
        peerID: payload.callerID,
        peer,
        username: payload.username,
        avatar: payload.avatar,
        userId: payload.userId
      });


      setPeers(users => [...users, {
        peerID: payload.callerID,
        peer,
        username: payload.username,
        avatar: payload.avatar,
        userId: payload.userId
      }]);
    });

    socket.on('voice:signal', payload => {
      const item = peersRef.current.find(p => p.peerID === payload.id);
      if (item) {
        item.peer.signal(payload.signal);
      }
    });

    socket.on('voice:user-left', userId => {
      const peerObj = peersRef.current.find(p => p.peerID === userId);
      if (peerObj) {
        peerObj.peer.destroy();
      }
      const peers = peersRef.current.filter(p => p.peerID !== userId);
      peersRef.current = peers;
      setPeers(peers);
    });

    return () => {
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId]);

  const startStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: false 
      });
      userStream.current = stream;
      if (userVideoRef.current) {
        userVideoRef.current.srcObject = stream;
      }
      
      socket.emit('voice:join', { 
        channelId, 
        userId: user.id, 
        username: user.username, 
        avatar: user.avatar 
      });
    } catch (err) {
      console.error('Ошибка доступа к микрофону:', err);
    }
  };

  const cleanup = () => {
    if (userStream.current) {
      userStream.current.getTracks().forEach(track => track.stop());
    }
    if (screenStream.current) {
      screenStream.current.getTracks().forEach(track => track.stop());
    }
    peersRef.current.forEach(({ peer }) => {
      peer.destroy();
    });
    socket.emit('voice:leave', channelId);
  };

  function createPeer(userToSignal, callerID, stream) {
    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream,
      config: {
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      }
    });

    peer.on('signal', signal => {
      socket.emit('voice:signal', { userToSignal, callerID, signal });
    });

    return peer;
  }

  function addPeer(incomingSignal, callerID, stream) {
    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream,
      config: {
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      }
    });

    peer.on('signal', signal => {
      socket.emit('voice:return-signal', { signal, callerID });
    });

    peer.signal(incomingSignal);
    return peer;
  }

  const toggleMute = () => {
    if (userStream.current) {
      const audioTrack = userStream.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = muted;
        setMuted(!muted);
      }
    }
  };

  const toggleVideo = async () => {
    if (!videoEnabled) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 1280, height: 720 }, 
          audio: true 
        });
        
        const videoTrack = stream.getVideoTracks()[0];
        userStream.current.addTrack(videoTrack);
        
        if (userVideoRef.current) {
          userVideoRef.current.srcObject = userStream.current;
        }
        
        peersRef.current.forEach(({ peer }) => {
          peer.addTrack(videoTrack, userStream.current);
        });
        
        setVideoEnabled(true);
      } catch (err) {
        console.error('Ошибка включения камеры:', err);
      }
    } else {
      const videoTrack = userStream.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.stop();
        userStream.current.removeTrack(videoTrack);
      }
      setVideoEnabled(false);
    }
  };

  const toggleScreenShare = async () => {
    if (!screenSharing) {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ 
          video: { cursor: 'always' }, 
          audio: false 
        });
        
        screenStream.current = stream;
        const screenTrack = stream.getVideoTracks()[0];
        
        screenTrack.onended = () => {
          setScreenSharing(false);
        };
        
        if (userStream.current.getVideoTracks()[0]) {
          userStream.current.removeTrack(userStream.current.getVideoTracks()[0]);
        }
        userStream.current.addTrack(screenTrack);
        
        if (userVideoRef.current) {
          userVideoRef.current.srcObject = userStream.current;
        }
        
        setScreenSharing(true);
        setVideoEnabled(true);
      } catch (err) {
        console.error('Ошибка демонстрации экрана:', err);
      }
    } else {
      if (screenStream.current) {
        screenStream.current.getTracks().forEach(track => track.stop());
      }
      
      const videoTrack = userStream.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.stop();
        userStream.current.removeTrack(videoTrack);
      }
      
      setScreenSharing(false);
      setVideoEnabled(false);
    }
  };

  const leaveChannel = () => {
    cleanup();
    onLeave();
  };

  return (
    <div className="voice-channel-container">
      <div className="voice-header-bar">
        <div className="voice-channel-info">
          <FaVideo style={{ color: '#23a55a' }} />
          <span className="voice-channel-name">{channelName}</span>
          <span className="voice-user-count">{peers.length + 1} участников</span>
        </div>
        <button className="voice-leave-btn" onClick={leaveChannel}>
          <FaPhoneSlash /> Отключиться
        </button>
      </div>

      <div className="voice-content-wrapper">
        <div className={`voice-grid ${fullscreenUser ? 'fullscreen-mode' : ''}`}>
          {fullscreenUser ? (
            <div className="fullscreen-video">
              {fullscreenUser === 'self' ? (
                <div className="video-container fullscreen">
                  <video ref={userVideoRef} autoPlay muted playsInline className="user-video" />
                  <div className="video-overlay">
                    <span className="video-username">{user.username} (Вы)</span>
                    <button className="fullscreen-toggle" onClick={() => setFullscreenUser(null)}>
                      <FaCompress />
                    </button>
                  </div>
                </div>
              ) : (
                peers.filter(p => p.peerID === fullscreenUser).map(peer => (
                  <VideoPlayer 
                    key={peer.peerID}
                    peer={peer.peer} 
                    username={peer.username} 
                    avatar={peer.avatar}
                    isFullscreen={true}
                    onToggleFullscreen={() => setFullscreenUser(null)}
                  />
                ))
              )}
            </div>
          ) : (
            <>
              <div className="video-container">
                <video ref={userVideoRef} autoPlay muted playsInline className="user-video" />
                {!videoEnabled && !screenSharing && (
                  <div className="video-placeholder">
                    <img src={user.avatar} alt={user.username} className="placeholder-avatar" />
                  </div>
                )}
                <div className="video-overlay">
                  <span className="video-username">{user.username} (Вы)</span>
                  {(videoEnabled || screenSharing) && (
                    <button className="fullscreen-toggle" onClick={() => setFullscreenUser('self')}>
                      <FaExpand />
                    </button>
                  )}
                </div>
                {muted && (
                  <div className="muted-indicator">
                    <FaMicrophoneSlash />
                  </div>
                )}
              </div>

              {peers.map(peer => (
                <VideoPlayer 
                  key={peer.peerID}
                  peer={peer.peer} 
                  username={peer.username} 
                  avatar={peer.avatar}
                  peerID={peer.peerID}
                  onToggleFullscreen={() => setFullscreenUser(peer.peerID)}
                />
              ))}
            </>
          )}
        </div>

        {currentChannel && (
          <div className="voice-chat-panel">
            <div className="voice-chat-header">
              <FaHashtag />
              <span>{currentChannel.name}</span>
            </div>
            
            <div className="voice-chat-messages">
              {messages.map((message, index) => (
                <div key={message._id || index} className="voice-message">
                  <img src={message.author.avatar} alt={message.author.username} className="voice-message-avatar" />
                  <div className="voice-message-content">
                    <div className="voice-message-header">
                      <span className="voice-message-author">{message.author.username}</span>
                      <span className="voice-message-time">
                        {format(new Date(message.createdAt), 'HH:mm', { locale: ru })}
                      </span>
                    </div>
                    <div className="voice-message-text">{message.content}</div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <div className="voice-chat-input">
              <form onSubmit={sendMessage} style={{ width: '100%' }}>
                <input
                  type="text"
                  placeholder={`Написать в #${currentChannel.name}`}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                />
              </form>
            </div>
          </div>
        )}
      </div>

      <div className="voice-controls-bar">
        <div className="voice-controls">
          <button 
            className={`voice-control-btn ${muted ? 'active' : ''}`}
            onClick={toggleMute}
            title={muted ? 'Включить микрофон' : 'Выключить микрофон'}
          >
            {muted ? <FaMicrophoneSlash /> : <FaMicrophone />}
          </button>
          
          <button 
            className={`voice-control-btn`}
            onClick={toggleVideo}
            title={videoEnabled ? 'Выключить камеру' : 'Включить камеру'}
          >
            {videoEnabled && !screenSharing ? <FaVideo /> : <FaVideoSlash />}
          </button>
          
          <button 
            className={`voice-control-btn ${screenSharing ? 'active' : ''}`}
            onClick={toggleScreenShare}
            title={screenSharing ? 'Остановить демонстрацию' : 'Демонстрация экрана'}
          >
            <FaDesktop />
          </button>
        </div>
      </div>
    </div>
  );
};

const VideoPlayer = ({ peer, username, avatar, isFullscreen, onToggleFullscreen }) => {
  const ref = useRef();
  const [speaking, setSpeaking] = useState(false);
  const [hasVideo, setHasVideo] = useState(false);

  useEffect(() => {
    peer.on('stream', stream => {
      ref.current.srcObject = stream;
      
      const videoTrack = stream.getVideoTracks()[0];
      setHasVideo(!!videoTrack);
      
      try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const analyser = audioContext.createAnalyser();
        const microphone = audioContext.createMediaStreamSource(stream);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        analyser.smoothingTimeConstant = 0.8;
        analyser.fftSize = 1024;

        microphone.connect(analyser);

        const detectSound = () => {
          analyser.getByteFrequencyData(dataArray);
          const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
          setSpeaking(average > 15);
          requestAnimationFrame(detectSound);
        };

        detectSound();
      } catch (err) {
        console.error('Ошибка анализа аудио:', err);
      }
    });
  }, [peer]);

  return (
    <div className={`video-container ${speaking ? 'speaking' : ''} ${isFullscreen ? 'fullscreen' : ''}`}>
      <video ref={ref} autoPlay playsInline className="user-video" />
      {!hasVideo && (
        <div className="video-placeholder">
          <img src={avatar} alt={username} className="placeholder-avatar" />
        </div>
      )}
      <div className="video-overlay">
        <span className="video-username">{username}</span>
        {hasVideo && (
          <button className="fullscreen-toggle" onClick={onToggleFullscreen}>
            {isFullscreen ? <FaCompress /> : <FaExpand />}
          </button>
        )}
      </div>
      {speaking && (
        <div className="speaking-indicator"></div>
      )}
    </div>
  );
};

export default VoiceChannel;
