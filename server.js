// Imports
require('dotenv').config();
require('dns').setDefaultResultOrder('ipv4first');
const http = require('http');
const express = require('express');
const cors = require('cors');
const connectDB = require('./db');
const verifyToken = require('./middleware/verifyToken');
const { initSocket } = require('./socket');
const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB()
  .then(conn => console.log(`MongoDB connected: ${conn.host}/${conn.name}`))
  .catch(err => console.error('MongoDB connection failed:', err.message));

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Routes go here. Each member adds their own app.use('/api/...') line.
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
// Protected routes: mount with verifyToken (Member 1's middleware).
// Uncomment once the route file exists.
app.use('/api/contacts', verifyToken, require('./routes/contactRoutes'));
// app.use('/api/favors', verifyToken, require('./routes/favorRoutes'));
app.use('/api/holidays', verifyToken, require('./routes/holidayRoutes'));
app.use('/api/events', verifyToken, require('./routes/eventRoutes'));
app.use('/api/weather', verifyToken, require('./routes/weatherRoutes'));
// Start server
// Wrap Express in an HTTP server so Socket.IO can share the port
const server = http.createServer(app);
initSocket(server);
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
