// backend/server.js
require('dotenv').config(); // Only works locally if .env exists

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();

const PORT = process.env.PORT || 3001;
const MONGO_URI = process.env.MONGO_URI;
//const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173'; // or your frontend domain

//app.use(cors({ origin: CORS_ORIGIN }));
app.use(cors({
  origin: CORS_ORIGIN,
  methods: ['GET', 'POST'],
  credentials: true // only if you're using cookies/sessions
}));
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public', 'dist')));

// Connect to MongoDB
mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  console.log('Connected to MongoDB');
}).catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1);
});

// Define Mongoose schema
const bookingSchema = new mongoose.Schema({
  name: String,
  email: String,
  seats: [String],
  yuvakmandal: String,
  whatsapp: String,
  note: String,
  bookedAt: { type: Date, default: Date.now }
});

const Booking = mongoose.model('Booking', bookingSchema);

app.use((req, res, next) => {
  console.log(`Incoming request from origin: ${req.headers.origin}`);
  next();
});

// GET booked seats
app.get('/api/booked-seats', async (req, res) => {
  try {
    const bookings = await Booking.find({}, 'seats');
    const allSeats = bookings.flatMap(b => b.seats);
    res.json({ booked: allSeats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST to book seats
app.post('/api/book', async (req, res) => {
  const { name, email, seats, yuvakmandal, whatsapp, note } = req.body;

  try {
    const existing = await Booking.find({ seats: { $in: seats } });
    const alreadyBooked = existing.flatMap(b => b.seats);
    const conflict = seats.some(seat => alreadyBooked.includes(seat));

    if (conflict) {
      return res.status(409).json({ error: 'Some seats already booked' });
    }

    const booking = new Booking({
      name, email, seats, yuvakmandal, whatsapp, note
    });

    await booking.save();

    res.json({ success: true, id: booking._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});

//app.get('*', (req, res) => {
//  res.sendFile(path.join(__dirname, 'public', 'dist', 'index.html'));
//});
