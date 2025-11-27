import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

// Load environment variables
dotenv.config();

const app = express();
const server = createServer(app);

// CORS for production - allow both local and deployed URLs
const allowedOrigins = [
  "http://localhost:3000",
  "https://your-chat-app-frontend.vercel.app", // You'll update this later
  "https://your-chat-app.vercel.app" // Common frontend URL
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true
}));

app.use(express.json());

// Socket.IO for production
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Connect to MongoDB
console.log('🔗 Connecting to MongoDB...');
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

// Import models
let User, Message;
try {
  User = (await import('./models/user.js')).default;
  Message = (await import('./models/message.js')).default;
  console.log('✅ Models loaded successfully');
} catch (error) {
  console.error('❌ Error loading models:', error);
  process.exit(1);
}

// WORKING LOGIN ENDPOINT
app.post('/api/auth/login', async (req, res) => {
  console.log('🔐 Login attempt:', req.body.emailOrUsername);
  
  try {
    const { emailOrUsername, password } = req.body;
    
    if (!emailOrUsername || !password) {
      return res.status(400).json({ 
        success: false,
        message: 'Email/username and password are required' 
      });
    }

    // Find user
    const user = await User.findOne({
      $or: [
        { email: emailOrUsername },
        { username: emailOrUsername }
      ]
    });

    if (!user) {
      console.log('❌ User not found:', emailOrUsername);
      return res.status(400).json({ 
        success: false,
        message: 'User not found' 
      });
    }

    console.log('✅ User found:', user.username);

    // Password check
    const isPasswordValid = await user.comparePassword(password);
    
    if (!isPasswordValid) {
      console.log('❌ Invalid password for user:', user.username);
      return res.status(400).json({ 
        success: false,
        message: 'Invalid password' 
      });
    }

    console.log('✅ Password valid for user:', user.username);

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id,
        username: user.username 
      }, 
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );

    console.log('✅ Login successful for:', user.username);

    res.json({
      success: true,
      token,
      userId: user._id.toString(),
      username: user.username,
      message: 'Login successful'
    });

  } catch (error) {
    console.error('❌ Login error:', error.message);
    res.status(500).json({ 
      success: false,
      message: 'Server error during login' 
    });
  }
});

// REGISTER ENDPOINT
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    console.log('📝 Register attempt:', username);
    
    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      return res.status(400).json({ 
        success: false,
        message: 'User already exists with this email or username' 
      });
    }

    // Create user
    const user = new User({ 
      username, 
      email, 
      password
    });

    await user.save();
    
    console.log('✅ User registered:', username);
    
    res.json({ 
      success: true,
      message: 'User registered successfully' 
    });
    
  } catch (error) {
    console.error('❌ Registration error:', error.message);
    res.status(500).json({ 
      success: false,
      message: 'Registration failed: ' + error.message 
    });
  }
});

// MESSAGES ENDPOINTS
app.get('/api/messages', async (req, res) => {
  try {
    const messages = await Message.find()
      .populate('sender', 'username')
      .sort({ createdAt: 1 });
    
    res.json(messages);
  } catch (error) {
    console.error('❌ Error fetching messages:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error fetching messages' 
    });
  }
});

app.post('/api/messages', async (req, res) => {
  try {
    const { senderId, text } = req.body;

    if (!senderId || !text) {
      return res.status(400).json({ 
        success: false,
        message: 'Sender ID and text are required' 
      });
    }

    const message = new Message({
      sender: senderId,
      text: text.trim()
    });

    const savedMessage = await message.save();
    await savedMessage.populate('sender', 'username');

    res.json(savedMessage);

  } catch (error) {
    console.error('❌ Error creating message:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error sending message' 
    });
  }
});

// SOCKET.IO (Real-time features)
const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log('✅ User connected via Socket.IO:', socket.id);

  socket.on('authenticate', async (userData) => {
    try {
      console.log('🔑 User authentication attempt:', userData.username);
      
      // Verify the token
      const decoded = jwt.verify(userData.token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId);
      
      if (!user) {
        console.log('❌ User not found during socket authentication');
        return;
      }

      onlineUsers.set(socket.id, {
        userId: user._id.toString(),
        username: user.username,
        socketId: socket.id,
        connectedAt: new Date()
      });

      console.log('✅ User authenticated via socket:', user.username);
      io.emit('onlineUsers', Array.from(onlineUsers.values()));
    } catch (error) {
      console.error('❌ Socket authentication error:', error.message);
    }
  });

  socket.on('sendMessage', async (messageData) => {
    try {
      const user = onlineUsers.get(socket.id);
      if (!user) return;

      console.log('📨 New message from:', user.username);
      
      const message = new Message({
        sender: user.userId,
        text: messageData.text
      });

      const savedMessage = await message.save();
      await savedMessage.populate('sender', 'username');

      console.log('💾 Message saved to database');

      // Broadcast to all clients
      io.emit('newMessage', savedMessage);
      
    } catch (error) {
      console.error('❌ Error sending message:', error);
      socket.emit('messageError', { error: 'Failed to send message' });
    }
  });

  socket.on('typing', (data) => {
    const user = onlineUsers.get(socket.id);
    if (user) {
      socket.broadcast.emit('userTyping', {
        userId: user.userId,
        username: user.username,
        isTyping: data.isTyping
      });
    }
  });

  socket.on('disconnect', () => {
    const user = onlineUsers.get(socket.id);
    if (user) {
      console.log('❌ User disconnected:', user.username, socket.id);
      onlineUsers.delete(socket.id);
      io.emit('onlineUsers', Array.from(onlineUsers.values()));
    }
  });
});

// HEALTH CHECK
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true,
    message: 'Server is running with real-time chat!',
    onlineUsers: onlineUsers.size,
    timestamp: new Date().toISOString()
  });
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`🚀 REAL-TIME CHAT SERVER running on port ${PORT}`);
  console.log(`📡 Socket.IO ready for real-time messaging`);
  console.log(`🌐 Server ready for production deployment!`);
});