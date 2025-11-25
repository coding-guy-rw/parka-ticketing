const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const session = require('express-session');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static('public'));
app.use('/css', express.static(path.join(__dirname, 'public/css')));
app.use('/js', express.static(path.join(__dirname, 'public/js')));
app.use('/html', express.static(path.join(__dirname, 'public/html')));

// Session middleware
app.use(session({
  secret: process.env.SESSION_SECRET || 'parka-ticketing-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/parka-ticketing';

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('✅ Connected to MongoDB Atlas successfully');
})
.catch((error) => {
  console.error('❌ MongoDB connection error:', error);
  process.exit(1);
});

const db = mongoose.connection;
db.on('error', (error) => {
  console.error('❌ MongoDB connection error:', error);
});
db.once('open', () => {
  console.log('✅ MongoDB connection established');
});

// Import routes
const authRoutes = require('./routes/auth');
const organizationRoutes = require('./routes/organizations');
const agentRoutes = require('./routes/agents');
const tariffRoutes = require('./routes/tariff');
const agentAuthRoutes = require('./routes/agent-auth');

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/tariff', tariffRoutes);
app.use('/api/agent-auth', agentAuthRoutes);

// Route handlers for HTML pages
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/html/index.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/html/register.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/html/login.html'));
});

app.get('/plan-selection', (req, res) => {
  // Check if user has started registration
  if (!req.session.organizationId) {
    return res.redirect('/register');
  }
  res.sendFile(path.join(__dirname, 'public/html/plan-selection.html'));
});

app.get('/payment', (req, res) => {
  // Check if user has selected lifetime plan
  if (!req.session.organizationId) {
    return res.redirect('/register');
  }
  res.sendFile(path.join(__dirname, 'public/html/payment.html'));
});

app.get('/dashboard', (req, res) => {
  // Check if user is logged in and completed registration
  if (!req.session.organizationId) {
    return res.redirect('/login');
  }
  res.sendFile(path.join(__dirname, 'public/html/dashboard.html'));
});

// API health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Parka Ticketing API is running',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

// 404 handler for HTML routes (keep this last)
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public/html/404.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Parka Ticketing running on http://localhost:${PORT}`);
  console.log(`📊 API Health check: http://localhost:${PORT}/api/health`);
});