import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import io from "socket.io-client";
import { API_BASE_URL } from '../config';

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [token, setToken] = useState(null);
  const [userId, setUserId] = useState(null);
  const [username, setUsername] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState("");
  const [socketConnected, setSocketConnected] = useState(false);
  
  // Music states
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [currentSong, setCurrentSong] = useState(null);
  const [volume, setVolume] = useState(0.5);
  
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const audioRef = useRef(null);
  const navigate = useNavigate();

  // Sample songs - you can add more or replace these
  const songs = [
    {
      id: 1,
      title: "tchalmi9 Vibes",
      url: "/songs/tchalmi9.mp3", // Replace with your actual song path
      artist: "Background Music"
    }
  ];

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initialize socket connection and authentication
  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const storedUserId = localStorage.getItem("userId");
    const storedUsername = localStorage.getItem("username");
    
    if (!storedToken || !storedUserId) {
      navigate("/login");
      return;
    }
    
    setToken(storedToken);
    setUserId(storedUserId);
    setUsername(storedUsername);

    console.log("🔌 Connecting to server...");
    
    // Initialize Socket.IO connection - FIXED VERSION
    socketRef.current = io(API_BASE_URL, {
      transports: ['websocket', 'polling'],
      auth: {
        token: storedToken
      }
    });

    // Socket event listeners
    socketRef.current.on("connect", () => {
      console.log("✅ Connected to server with ID:", socketRef.current.id);
      setSocketConnected(true);
      
      // Authenticate with server using the new event
      socketRef.current.emit("authenticate", {
        userId: storedUserId,
        username: storedUsername,
        token: storedToken
      });
    });

    socketRef.current.on("connect_error", (error) => {
      console.error("❌ Connection failed:", error.message);
      setSocketConnected(false);
    });

    socketRef.current.on("newMessage", (message) => {
      console.log("📨 Received new message:", message);
      setMessages(prev => [...prev, message]);
    });

    socketRef.current.on("onlineUsers", (users) => {
      console.log("👥 Online users updated:", users);
      setOnlineUsers(users);
    });

    socketRef.current.on("userTyping", (data) => {
      if (data.username !== username) {
        setTypingUser(data.username);
        setIsTyping(data.isTyping);
        
        // Clear typing indicator after 3 seconds
        if (data.isTyping) {
          clearTimeout(typingTimeoutRef.current);
          typingTimeoutRef.current = setTimeout(() => {
            setIsTyping(false);
          }, 3000);
        }
      }
    });

    socketRef.current.on("messageError", (error) => {
      console.error("❌ Message error:", error);
      alert("Failed to send message: " + error.error);
    });

    // Cleanup on component unmount
    return () => {
      if (socketRef.current) {
        console.log("🔌 Disconnecting socket...");
        socketRef.current.disconnect();
      }
      clearTimeout(typingTimeoutRef.current);
    };
  }, [navigate, userId, username]);

  // Load existing messages
  useEffect(() => {
    if (!token) return;

    const fetchMessages = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/messages`);
        setMessages(res.data);
      } catch (err) {
        console.error("❌ Failed to fetch messages:", err);
      }
    };
    
    fetchMessages();
  }, [token]);

  // Music controls
  const toggleMusic = () => {
    if (isMusicPlaying) {
      audioRef.current.pause();
      setIsMusicPlaying(false);
    } else {
      // If no song is selected, select the first one
      if (!currentSong) {
        setCurrentSong(songs[0]);
        audioRef.current.src = songs[0].url;
      }
      audioRef.current.volume = volume;
      audioRef.current.play().catch(error => {
        console.error("Error playing audio:", error);
        setIsMusicPlaying(false);
      });
      setIsMusicPlaying(true);
    }
  };

  const selectSong = (song) => {
    const wasPlaying = isMusicPlaying;
    
    if (wasPlaying) {
      audioRef.current.pause();
    }
    
    setCurrentSong(song);
    audioRef.current.src = song.url;
    audioRef.current.volume = volume;
    
    if (wasPlaying) {
      audioRef.current.play().catch(error => {
        console.error("Error playing audio:", error);
        setIsMusicPlaying(false);
      });
    }
  };

  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
  };

  // Send message handler
  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) {
      console.log("❌ Cannot send: empty message");
      return;
    }

    // If socket is connected, use real-time messaging
    if (socketRef.current && socketConnected) {
      setIsLoading(true);
      try {
        console.log("📤 Sending message via Socket.IO:", text);
        socketRef.current.emit("sendMessage", {
          text: text.trim()
        });
        setText("");
        
        // Stop typing indicator
        socketRef.current.emit("typing", { isTyping: false });
      } catch (err) {
        console.error("❌ Failed to send message via socket:", err);
        // Fallback to regular API call
        sendMessageViaAPI();
      } finally {
        setIsLoading(false);
      }
    } else {
      // Fallback to regular API call if socket is not connected
      sendMessageViaAPI();
    }
  };

  // Fallback method to send message via regular API
  const sendMessageViaAPI = async () => {
    setIsLoading(true);
    try {
      console.log("📤 Sending message via API:", text);
      const res = await axios.post(`${API_BASE_URL}/api/messages`, {
        senderId: userId,
        text: text.trim(),
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setMessages(prev => [...prev, res.data]);
      setText("");
    } catch (err) {
      console.error("❌ Failed to send message via API:", err);
      alert("Failed to send message");
    } finally {
      setIsLoading(false);
    }
  };

  // Typing indicator handler
  const handleTyping = () => {
    if (socketRef.current && socketConnected && text.trim()) {
      socketRef.current.emit("typing", { isTyping: true });
    }
  };

  // Stop typing when input is blurred
  const handleBlur = () => {
    if (socketRef.current && socketConnected) {
      socketRef.current.emit("typing", { isTyping: false });
    }
  };

  // Logout handler
  const handleLogout = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("username");
    navigate("/login");
  };

  if (!token) {
    return (
      <div style={styles.loadingContainer}>
        <div className="glass" style={styles.loading}>
          <div style={styles.spinner}></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in" style={styles.container}>
      {/* Hidden audio element */}
      <audio 
        ref={audioRef} 
        loop
        onEnded={() => setIsMusicPlaying(false)}
        onError={() => {
          console.error("Error playing audio");
          setIsMusicPlaying(false);
        }}
      />
      
      {/* Header */}
      <header className="glass" style={styles.header}>
        <div style={styles.headerContent}>
          <div style={styles.headerLeft}>
            <div style={styles.logo}>💬</div>
            <h1 style={styles.title}>Global Chat</h1>
            <div style={styles.onlineIndicator}>
              <div style={{
                ...styles.onlineDot,
                background: socketConnected ? 'var(--success)' : 'var(--error)'
              }}></div>
              <span>{onlineUsers.length} online • {socketConnected ? 'Connected' : 'Disconnected'}</span>
            </div>
          </div>
          <div style={styles.headerRight}>
            {/* Music Controls */}
            <div style={styles.musicControls}>
              <button 
                onClick={toggleMusic}
                className="btn btn-secondary"
                style={styles.musicButton}
                title={isMusicPlaying ? "Pause Music" : "Play Music"}
              >
                {isMusicPlaying ? "🔊" : "🔈"}
              </button>
              
              {isMusicPlaying && currentSong && (
                <div style={styles.musicInfo}>
                  <span style={styles.nowPlaying}>
                    Now Playing: {currentSong.title}
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={volume}
                    onChange={handleVolumeChange}
                    style={styles.volumeSlider}
                    title="Volume"
                  />
                </div>
              )}
            </div>
            
            <span style={styles.welcome}>Welcome, {username}</span>
            <button 
              onClick={handleLogout}
              className="btn btn-secondary"
              style={styles.logoutBtn}
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div style={styles.mainContent}>
        {/* Online Users Sidebar */}
        <aside className="glass" style={styles.sidebar}>
          <h3 style={styles.sidebarTitle}>Online Users ({onlineUsers.length})</h3>
          <div style={styles.usersList}>
            {onlineUsers.map(user => (
              <div key={user.userId} style={styles.userItem}>
                <div style={styles.userInfo}>
                  <div style={styles.statusIndicator}></div>
                  <span style={styles.username}>
                    {user.userId === userId ? `${user.username} (You)` : user.username}
                  </span>
                </div>
              </div>
            ))}
            {onlineUsers.length === 0 && (
              <p style={styles.noUsers}>No users online</p>
            )}
          </div>

          {/* Music Playlist */}
          <div style={styles.playlistSection}>
            <h4 style={styles.playlistTitle}>Background Music</h4>
            <div style={styles.playlist}>
              {songs.map(song => (
                <div
                  key={song.id}
                  style={{
                    ...styles.songItem,
                    ...(currentSong?.id === song.id ? styles.activeSong : {})
                  }}
                  onClick={() => selectSong(song)}
                >
                  <div style={styles.songInfo}>
                    <span style={styles.songTitle}>{song.title}</span>
                    <span style={styles.songArtist}>{song.artist}</span>
                  </div>
                  {currentSong?.id === song.id && isMusicPlaying && (
                    <div style={styles.playingIndicator}>▶️</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Messages Container */}
        <main style={styles.messagesContainer}>
          <div className="glass" style={styles.messages}>
            {messages.length === 0 ? (
              <div style={styles.emptyState}>
                <div style={styles.emptyIcon}>👋</div>
                <h3>No messages yet</h3>
                <p>Start the conversation by sending the first message!</p>
                {!socketConnected && (
                  <p style={styles.warning}>⚠️ Real-time chat is disconnected. Messages may be delayed.</p>
                )}
              </div>
            ) : (
              messages.map((msg) => (
                <div 
                  key={msg._id} 
                  style={{
                    ...styles.message,
                    ...(msg.sender?._id === userId ? styles.ownMessage : styles.otherMessage)
                  }}
                >
                  <div style={{
                    ...styles.messageContent,
                    ...(msg.sender?._id === userId ? styles.ownMessageContent : {})
                  }}>
                    <div style={styles.messageHeader}>
                      <span style={styles.sender}>
                        {msg.sender?._id === userId ? "You" : msg.sender?.username}
                        {onlineUsers.find(u => u.userId === msg.sender?._id) && " 🟢"}
                      </span>
                      <span style={styles.time}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                    </div>
                    <p style={styles.messageText}>{msg.text}</p>
                  </div>
                </div>
              ))
            )}
            {isTyping && (
              <div style={styles.typingIndicator}>
                <div style={styles.typingDots}>
                  <span style={styles.typingDotsSpan}></span>
                  <span style={styles.typingDotsSpan}></span>
                  <span style={styles.typingDotsSpan}></span>
                </div>
                <span style={styles.typingText}>{typingUser} is typing...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input */}
          <footer style={styles.footer}>
            <form onSubmit={handleSend} style={styles.inputForm}>
              <div style={styles.inputContainer}>
                <input
                  type="text"
                  placeholder="Type your message..."
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    handleTyping();
                  }}
                  onBlur={handleBlur}
                  className="input-field"
                  style={styles.messageInput}
                  disabled={isLoading}
                />
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={isLoading || !text.trim()}
                  style={styles.sendButton}
                >
                  {isLoading ? "⏳" : socketConnected ? "🚀" : "📨"}
                </button>
              </div>
              {!socketConnected && (
                <p style={styles.warningText}>
                  ⚠️ Using fallback mode. Messages will save but real-time features are disabled.
                </p>
              )}
            </form>
          </footer>
        </main>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    position: "relative",
    overflow: "hidden",
  },
  header: {
    padding: "16px 20px",
    borderBottom: "1px solid var(--border)",
  },
  headerContent: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    maxWidth: "1200px",
    margin: "0 auto",
  },
  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
  },
  onlineIndicator: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    color: "var(--text-secondary)",
    fontSize: "14px",
  },
  onlineDot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    animation: "pulse 2s infinite",
  },
  logo: {
    fontSize: "24px",
  },
  title: {
    fontSize: "20px",
    fontWeight: "700",
    background: "linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    backgroundClip: "text",
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
  },
  musicControls: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  musicButton: {
    padding: "8px 12px",
    fontSize: "14px",
    minWidth: "auto",
  },
  musicInfo: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  nowPlaying: {
    fontSize: "12px",
    color: "var(--text-secondary)",
  },
  volumeSlider: {
    width: "80px",
    height: "4px",
    background: "var(--border)",
    borderRadius: "2px",
    outline: "none",
  },
  welcome: {
    color: "var(--text-secondary)",
    fontSize: "14px",
  },
  logoutBtn: {
    padding: "8px 16px",
    fontSize: "12px",
  },
  mainContent: {
    flex: 1,
    display: "flex",
    maxWidth: "1200px",
    margin: "0 auto",
    width: "100%",
    padding: "20px",
    gap: "20px",
  },
  sidebar: {
    width: "250px",
    padding: "20px",
    height: "fit-content",
  },
  sidebarTitle: {
    fontSize: "16px",
    fontWeight: "600",
    marginBottom: "16px",
    color: "var(--text-primary)",
  },
  usersList: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    marginBottom: "20px",
  },
  userItem: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  userInfo: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  statusIndicator: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    background: "var(--success)",
  },
  username: {
    fontSize: "14px",
    color: "var(--text-primary)",
  },
  noUsers: {
    color: "var(--text-secondary)",
    fontSize: "14px",
    textAlign: "center",
  },
  playlistSection: {
    borderTop: "1px solid var(--border)",
    paddingTop: "20px",
  },
  playlistTitle: {
    fontSize: "14px",
    fontWeight: "600",
    marginBottom: "12px",
    color: "var(--text-primary)",
  },
  playlist: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  songItem: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "8px 12px",
    borderRadius: "8px",
    background: "var(--bg-tertiary)",
    cursor: "pointer",
    transition: "all 0.2s ease",
  },
  activeSong: {
    background: "linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))",
  },
  songInfo: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  songTitle: {
    fontSize: "12px",
    fontWeight: "500",
    color: "var(--text-primary)",
  },
  songArtist: {
    fontSize: "10px",
    color: "var(--text-secondary)",
  },
  playingIndicator: {
    fontSize: "10px",
  },
  messagesContainer: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
  messages: {
    flex: 1,
    padding: "20px",
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    marginBottom: "20px",
    maxHeight: "60vh",
  },
  emptyState: {
    textAlign: "center",
    padding: "40px 20px",
    color: "var(--text-secondary)",
  },
  emptyIcon: {
    fontSize: "48px",
    marginBottom: "16px",
  },
  warning: {
    color: "var(--error)",
    fontSize: "12px",
    marginTop: "10px",
  },
  message: {
    display: "flex",
    maxWidth: "70%",
    animation: "fadeIn 0.3s ease-in-out",
  },
  ownMessage: {
    alignSelf: "flex-end",
  },
  otherMessage: {
    alignSelf: "flex-start",
  },
  messageContent: {
    padding: "12px 16px",
    borderRadius: "16px",
    background: "var(--bg-tertiary)",
  },
  ownMessageContent: {
    background: "linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))",
  },
  messageHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "4px",
    gap: "12px",
  },
  sender: {
    fontWeight: "600",
    fontSize: "12px",
    color: "var(--accent-secondary)",
  },
  time: {
    fontSize: "11px",
    color: "var(--text-muted)",
  },
  messageText: {
    margin: 0,
    fontSize: "14px",
    lineHeight: "1.4",
  },
  typingIndicator: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "8px 16px",
    background: "var(--bg-tertiary)",
    borderRadius: "16px",
    alignSelf: "flex-start",
  },
  typingDots: {
    display: "flex",
    gap: "4px",
  },
  typingDotsSpan: {
    width: "6px",
    height: "6px",
    borderRadius: "50%",
    background: "var(--text-secondary)",
    animation: "typing 1.4s infinite ease-in-out",
  },
  typingText: {
    fontSize: "12px",
    color: "var(--text-secondary)",
  },
  footer: {
    padding: "0",
  },
  inputForm: {
    width: "100%",
  },
  inputContainer: {
    display: "flex",
    gap: "12px",
    alignItems: "center",
  },
  messageInput: {
    flex: 1,
  },
  sendButton: {
    padding: "14px 20px",
    minWidth: "60px",
  },
  warningText: {
    color: "var(--error)",
    fontSize: "12px",
    marginTop: "8px",
    textAlign: "center",
  },
  loadingContainer: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  loading: {
    padding: "40px",
    textAlign: "center",
  },
  spinner: {
    width: "40px",
    height: "40px",
    border: "3px solid var(--border)",
    borderTop: "3px solid var(--accent-primary)",
    borderRadius: "50%",
    animation: "spin 1s linear infinite",
    margin: "0 auto 16px",
  },
};

// Add animations to CSS
const styleSheet = document.createElement('style');
styleSheet.innerText = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  
  @keyframes pulse {
    0% { opacity: 1; }
    50% { opacity: 0.5; }
    100% { opacity: 1; }
  }
  
  @keyframes typing {
    0%, 60%, 100% { transform: translateY(0); }
    30% { transform: translateY(-10px); }
  }
  
  .typing-dots span:nth-child(1) { animation-delay: -0.32s; }
  .typing-dots span:nth-child(2) { animation-delay: -0.16s; }
`;
document.head.appendChild(styleSheet);