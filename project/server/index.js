const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const fetch = require('node-fetch');
const nodemailer = require('nodemailer');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const connectDB = require('./db');
const Land = require('./models/Land');
const Worker = require('./models/Worker');
const Job = require('./models/Job');
const User = require('./models/User');
const UserProfile = require('./models/UserProfile');
const Order = require('./models/Order');
const AgroShop = require('./models/AgroShop');
const Notification = require('./models/Notification'); // Added Notification model

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || 'agri-smart-secret-key-change-this';

// Enable CORS for frontend requests
app.use(cors());
app.use(express.json());

// Root and health check endpoints
app.get('/', (req, res) => {
  res.json({ ok: true, service: 'AgriSmart Backend API', health: '/api/health' });
});

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    port: process.env.PORT || 3000,
  });
});

// Connect to MongoDB and seed initial demo data if empty
connectDB().then(() => {
  seedData();
});

const API_KEY = process.env.GOOGLE_API_KEY;
const MODEL = process.env.GOOGLE_MODEL_ID || 'gemini-pro';
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL_ID || 'openai/gpt-oss-120b';

if (!GROQ_API_KEY && !API_KEY) {
  console.warn('No GROQ_API_KEY or GOOGLE_API_KEY configured; /api/ai will use local knowledge base.');
}

// Configure nodemailer
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// ----------------------------------------------------------------------
// AUTHENTICATION ROUTES (Seperate Login & Info)
// ----------------------------------------------------------------------

// Register - Creates Auth + Profile separately
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, role, fullName, phone, address } = req.body;

    // 1. Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ error: 'User already exists' });

    // 2. Hash Password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create Auth User (Credentials only)
    const newUser = new User({
      email,
      password: hashedPassword,
      role
    });
    const savedUser = await newUser.save();

    // 4. Create User Profile (Personal Info only)
    const newProfile = new UserProfile({
      userId: savedUser._id,
      fullName: fullName || 'New User',
      phone,
      address
    });
    const savedProfile = await newProfile.save();

    // 5. Link Profile to User
    savedUser.profileId = savedProfile._id;
    await savedUser.save();

    res.status(201).json({
      success: true,
      userId: savedUser._id,
      message: 'User registered successfully with separate profile.'
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login - Verifies Auth, Returns Token
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Find User by Email
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    // 2. Verify Password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });

    // 3. Generate Token
    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '1d' });

    // 4. Fetch Profile (to return basic info)
    const profile = await UserProfile.findOne({ userId: user._id });

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        profileId: user.profileId
      },
      profile: profile // Sending profile separately as requested
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get User Profile (Separate Endpoint)
app.get('/api/user/profile/:userId', async (req, res) => {
  try {
    const profile = await UserProfile.findOne({ userId: req.params.userId });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update User Profile
app.patch('/api/user/profile/:userId', async (req, res) => {
  try {
    const profile = await UserProfile.findOneAndUpdate(
      { userId: req.params.userId },
      req.body,
      { new: true }
    );
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Get All Users
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find().populate('profileId');
    // Flatten structure for frontend convenience if needed, or send as is
    const formattedUsers = users.map(user => {
      const profile = user.profileId || {};
      return {
        id: user._id,
        email: user.email,
        role: user.role,
        name: profile.fullName || 'Unknown',
        phone: profile.phone || '',
        location: profile.address || '',
        joinedDate: user.createdAt,
        status: 'online', // Mock status for now, or implement socket.io later
        lastActive: 'Just now' // Mock
      };
    });
    res.json(formattedUsers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------------------------
// DATA SEEDING (Optional - populates DB if empty)
// ----------------------------------------------------------------------
const seedData = async () => {
  try {
    const workerCount = await Worker.countDocuments();
    if (workerCount === 0) {
      console.log('Seeding initial Workers...');
      const workers = [
        {
          name: 'Ravi Kumar', phone: '+91 98765 43210', gender: 'Male', skills: ['Harvesting', 'Irrigation', 'Tractor Operation'],
          location: 'Sector 7, Village Road', distance: '2.5 km', rating: 4.8, available: true,
          experience: 8, completedJobs: 156, languages: ['Hindi', 'English', 'Punjabi'], hourlyRate: 80, verified: true
        },
        {
          name: 'Priya Devi', phone: '+91 98765 43211', gender: 'Female', skills: ['Sowing', 'Pest Control', 'Organic Farming'],
          location: 'North Fields, Plot 12', distance: '3.2 km', rating: 4.9, available: true,
          experience: 6, completedJobs: 98, languages: ['Hindi', 'English'], hourlyRate: 75, verified: true
        },
        {
          name: 'Mukesh Singh', phone: '+91 98765 43212', gender: 'Male', skills: ['Fertilizer Application', 'Crop Monitoring', 'Equipment Maintenance'],
          location: 'East Wing, Field C', distance: '4.1 km', rating: 4.7, available: false,
          experience: 12, completedJobs: 234, languages: ['Hindi', 'Haryanvi'], hourlyRate: 90, verified: true
        },
        {
          name: 'Anita Sharma', phone: '+91 98765 43213', gender: 'Female', skills: ['Harvesting', 'Quality Control', 'Post Harvest'],
          location: 'South Block, Field A', distance: '1.8 km', rating: 4.9, available: true,
          experience: 5, completedJobs: 87, languages: ['Hindi', 'English'], hourlyRate: 70, verified: true
        },
        {
          name: 'Suresh Patel', phone: '+91 98765 43214', gender: 'Male', skills: ['Equipment Operation', 'Land Preparation', 'Irrigation Systems'],
          location: 'West Valley, Plot 8', distance: '3.8 km', rating: 4.6, available: true,
          experience: 15, completedJobs: 312, languages: ['Hindi', 'Gujarati'], hourlyRate: 95, verified: true
        },
        {
          name: 'Meera Singh', phone: '+91 98765 43215', gender: 'Female', skills: ['Organic Farming', 'Seed Treatment', 'Composting'],
          location: 'Green Valley, Sector 3', distance: '2.1 km', rating: 4.8, available: true,
          experience: 7, completedJobs: 143, languages: ['Hindi', 'English'], hourlyRate: 85, verified: true
        },
        {
          name: 'Rajesh Yadav', phone: '+91 98765 43216', gender: 'Male', skills: ['Cotton Harvesting', 'Weed Control', 'Spraying'],
          location: 'Cotton Fields, Zone B', distance: '5.2 km', rating: 4.5, available: true,
          experience: 10, completedJobs: 178, languages: ['Hindi', 'Bhojpuri'], hourlyRate: 75, verified: true
        },
        {
          name: 'Lakshmi Naidu', phone: '+91 98765 43217', gender: 'Female', skills: ['Rice Cultivation', 'Transplanting', 'Manual Harvesting'],
          location: 'Paddy Fields, East', distance: '2.9 km', rating: 4.7, available: true,
          experience: 9, completedJobs: 201, languages: ['Hindi', 'Telugu', 'English'], hourlyRate: 80, verified: true
        },
        {
          name: 'Deepak Thakur', phone: '+91 98765 43218', gender: 'Male', skills: ['Tractor Operation', 'Land Leveling', 'Heavy Equipment'],
          location: 'Farm Equipment Zone', distance: '3.5 km', rating: 4.9, available: false,
          experience: 14, completedJobs: 289, languages: ['Hindi', 'Punjabi'], hourlyRate: 100, verified: true
        },
        {
          name: 'Sunita Kumari', phone: '+91 98765 43219', gender: 'Female', skills: ['Vegetable Farming', 'Greenhouse', 'Drip Irrigation'],
          location: 'Greenhouse Complex, Zone A', distance: '1.5 km', rating: 4.8, available: true,
          experience: 6, completedJobs: 112, languages: ['Hindi', 'English'], hourlyRate: 85, verified: true
        },
        {
          name: 'Manoj Kumar', phone: '+91 98765 43220', gender: 'Male', skills: ['Pest Control', 'Spraying', 'Disease Management'],
          location: 'Agricultural Hub, Sector 9', distance: '4.5 km', rating: 4.6, available: true,
          experience: 11, completedJobs: 167, languages: ['Hindi', 'Marathi'], hourlyRate: 90, verified: true
        },
        {
          name: 'Kamala Devi', phone: '+91 98765 43221', gender: 'Female', skills: ['Seed Sorting', 'Quality Control', 'Grain Storage'],
          location: 'Storage Facility, Main Road', distance: '2.3 km', rating: 4.7, available: true,
          experience: 8, completedJobs: 134, languages: ['Hindi', 'Rajasthani'], hourlyRate: 70, verified: true
        },
        {
          name: 'Vishnu Prasad', phone: '+91 98765 43222', gender: 'Male', skills: ['Irrigation Management', 'Pump Operation', 'Water Harvesting'],
          location: 'Water Management Zone', distance: '3.0 km', rating: 4.8, available: false,
          experience: 13, completedJobs: 245, languages: ['Hindi', 'Kannada', 'English'], hourlyRate: 95, verified: true
        },
        {
          name: 'Geeta Rawat', phone: '+91 98765 43223', gender: 'Female', skills: ['Organic Composting', 'Vermicomposting', 'Bio-Fertilizers'],
          location: 'Organic Farm, Green Zone', distance: '1.9 km', rating: 4.9, available: true,
          experience: 5, completedJobs: 78, languages: ['Hindi', 'Garhwali'], hourlyRate: 75, verified: true
        },
        {
          name: 'Brijesh Tiwari', phone: '+91 98765 43224', gender: 'Male', skills: ['Sugarcane Farming', 'Harvesting', 'Loading Operation'],
          location: 'Sugarcane Belt, Zone C', distance: '5.8 km', rating: 4.5, available: true,
          experience: 16, completedJobs: 321, languages: ['Hindi', 'Awadhi'], hourlyRate: 85, verified: true
        }
      ];
      await Worker.insertMany(workers);
    }


    const jobCount = await Job.countDocuments();
    if (jobCount === 0) {
      console.log('Seeding initial Jobs...');
      const jobs = [
        {
          userId: 'demo-farmer',
          title: 'Rice Harvesting - Urgent', description: 'Need experienced workers for rice harvesting.',
          farmOwner: 'Demo Farmer', farmOwnerPhone: '+91 98765 54321', location: 'Sector 7, Village Road',
          distance: '2.3 km', workers: 5, date: '2024-01-15', time: '6:00 AM - 2:00 PM', duration: '8 hours',
          payment: '₹500/day', hourlyRate: 62, skills: ['Harvesting', 'Manual Labor'], urgent: true, verified: true,
          rating: 4.8, status: 'active', requirements: ['Rice harvesting exp', 'Physical fitness'], benefits: ['Lunch provided']
        },
        {
          userId: 'demo-farmer',
          title: 'Cotton Sowing Operation', description: 'Looking for skilled workers for cotton sowing.',
          farmOwner: 'Demo Farmer', farmOwnerPhone: '+91 98765 54322', location: 'North Fields, Plot 12',
          distance: '4.1 km', workers: 3, date: '2024-01-18', time: '7:00 AM - 12:00 PM', duration: '5 hours',
          payment: '₹400/day', hourlyRate: 80, skills: ['Sowing', 'Seed Treatment'], urgent: false, verified: true,
          rating: 4.9, status: 'active', requirements: ['Cotton sowing exp'], benefits: ['Training provided']
        }
      ];
      await Job.insertMany(jobs);
    }

    // Seed Orders
    const orderCount = await Order.countDocuments();
    if (orderCount === 0) {
      console.log('Seeding initial Orders...');
      const orders = [
        {
          orderNumber: 'ORD001', productId: 'PROD001', productName: 'Organic Rice 25kg',
          buyerId: 'demo_buyer', buyerName: 'Anitha R', sellerId: 'demo_farmer', sellerName: 'Ravi Kumar',
          amount: 1250, quantity: '50 bags', status: 'delivered',
          orderDate: new Date('2026-01-28'), deliveryDate: '2026-02-02', trackingId: 'TRK123456'
        },
        {
          orderNumber: 'ORD002', productId: 'PROD002', productName: 'Fresh Vegetables',
          buyerId: 'demo_buyer2', buyerName: 'Deepa S', sellerId: 'demo_farmer', sellerName: 'Lakshmi Devi',
          amount: 450, quantity: '20 kg', status: 'pending',
          orderDate: new Date('2026-02-03'), deliveryDate: 'TBD', trackingId: 'TRK123457'
        },
        {
          orderNumber: 'ORD003', productId: 'PROD003', productName: 'Cotton Bales',
          buyerId: 'demo_buyer', buyerName: 'Anitha R', sellerId: 'demo_farmer', sellerName: 'Priya M',
          amount: 5600, quantity: '10 bales', status: 'shipped',
          orderDate: new Date('2026-02-01'), deliveryDate: '2026-02-05', trackingId: 'TRK123458'
        }
      ];
      await Order.insertMany(orders);
    }

    // --- SEED DEMO USERS ---
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('Seeding initial Demo Users...');

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('password', salt); // Default password for all demo users

      const demoUsers = [
        { email: 'farmer@demo.com', role: 'farmer', name: 'Demo Farmer', phone: '9876543210' },
        { email: 'worker@demo.com', role: 'worker', name: 'Demo Worker', phone: '9876543211' },
        { email: 'buyer@demo.com', role: 'buyer', name: 'Demo Buyer', phone: '9876543212' },
        { email: 'renter@demo.com', role: 'renter', name: 'Demo Renter', phone: '9876543213' }
      ];

      for (const u of demoUsers) {
        // Create User
        const newUser = new User({
          email: u.email,
          password: hashedPassword,
          role: u.role
        });
        const savedUser = await newUser.save();

        // Create Profile
        const newProfile = new UserProfile({
          userId: savedUser._id,
          fullName: u.name,
          phone: u.phone,
          address: 'Demo Address, India',
          farmLocation: u.role === 'farmer' ? 'Demo Farm Location' : undefined,
          farmAreaAcres: u.role === 'farmer' ? 10 : undefined,
          currentCrops: u.role === 'farmer' ? ['Rice', 'Wheat'] : undefined,
          bio: 'This is a demo account.'
        });
        const savedProfile = await newProfile.save();

        // Link
        savedUser.profileId = savedProfile._id;
        await savedUser.save();

        // Seed Lands for Demo Farmer (only if no lands exist yet)
        if (u.role === 'farmer' && (await Land.countDocuments()) === 0) {
          const demoLands = [
            {
              userId: 'demo-farmer',
              name: 'Demo Rice Field',
              location: 'North Field',
              crop: 'Rice',
              acreage: 5.5,
              stage: 'growing',
              plantedDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
              expectedHarvest: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
              soilType: 'clay',
              irrigationType: 'flooding',
              status: 'growing',
              lastUpdated: new Date().toISOString(),
              notes: 'Demo land entry'
            },
            {
              userId: 'demo-farmer',
              name: 'Demo Wheat Plot',
              location: 'South Field',
              crop: 'Wheat',
              acreage: 4.5,
              stage: 'sowing',
              plantedDate: new Date().toISOString(),
              expectedHarvest: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000).toISOString(),
              soilType: 'loam',
              irrigationType: 'sprinkler',
              status: 'sowing',
              lastUpdated: new Date().toISOString(),
              notes: 'Demo land entry 2'
            }
          ];

          for (const land of demoLands) {
            const newLand = new Land(land);
            await newLand.save();
          }
        }
      }
      console.log('Demo Users seeded successfully!');
    }

    // --- SEED AGRO SHOPS ---
    const agroShopCount = await AgroShop.countDocuments();
    if (agroShopCount === 0) {
      console.log('Seeding initial Agro Shops...');
      const agroShops = [
        {
          name: 'Green Valley Agro Store',
          location: 'Main Market, Sector 5',
          distance: '1.2 km',
          phone: '+91 98765 11111',
          email: 'greenvalley@agroshop.com',
          products: ['Seeds', 'Fertilizers', 'Tools', 'Pesticides'],
          productPrices: [
            { name: 'Urea', price: 266.50, unit: '50kg Bag' },
            { name: 'DAP', price: 1350.00, unit: '50kg Bag' },
            { name: 'Potash', price: 1700.00, unit: '50kg Bag' },
            { name: 'Hybrid Paddy Seeds', price: 450.00, unit: 'kg' }
          ],
          rating: 4.6,
          reviewCount: 127,
          open: true,
          openingHours: { open: '8:00 AM', close: '8:00 PM' },
          address: '123 Main Market Road, Sector 5, Agricultural Zone',
          verified: true,
          description: 'One-stop shop for all your farming needs. Quality products at affordable prices.'
        },
        {
          name: 'Farmers Hub',
          location: 'Agricultural Complex',
          distance: '2.8 km',
          phone: '+91 98765 22222',
          email: 'farmershub@agroshop.com',
          products: ['Pesticides', 'Organic Manure', 'Irrigation Equipment', 'Spray Pumps'],
          productPrices: [
            { name: 'Organic Manure', price: 350.00, unit: '25kg Bag' },
            { name: 'Neem Oil', price: 550.00, unit: '1 Liter' },
            { name: 'Spray Pump', price: 2100.00, unit: 'Piece' },
            { name: 'Drip Pipe', price: 12.00, unit: 'per Meter' }
          ],
          rating: 4.8,
          reviewCount: 203,
          open: true,
          openingHours: { open: '7:00 AM', close: '7:00 PM' },
          address: '45 Agricultural Complex, Near Mandi',
          verified: true,
          description: 'Specialized in organic farming products and irrigation solutions.'
        },
        {
          name: 'Krishi Kendra',
          location: 'Near Bus Stand',
          distance: '3.5 km',
          phone: '+91 98765 33333',
          email: 'krishikendra@agroshop.com',
          products: ['Seeds', 'Fertilizers', 'Farm Equipment', 'Bio-Pesticides'],
          productPrices: [
            { name: 'Urea (Govt Subsidized)', price: 242.00, unit: '50kg Bag' },
            { name: 'Zinc Sulphate', price: 850.00, unit: 'kg' },
            { name: 'Wheat Seeds', price: 380.00, unit: 'kg' },
            { name: 'Bio-Fertilizer', price: 150.00, unit: 'Liter' }
          ],
          rating: 4.5,
          reviewCount: 89,
          open: true,
          openingHours: { open: '9:00 AM', close: '6:00 PM' },
          address: '78 Main Road, Near Central Bus Stand',
          verified: true,
          description: 'Government approved Krishi Kendra with subsidized products.'
        },
        {
          name: 'Agri King Supplies',
          location: 'Industrial Area, Phase 2',
          distance: '4.2 km',
          phone: '+91 98765 44444',
          email: 'agriking@agroshop.com',
          products: ['Tractors Parts', 'Machinery', 'Spare Parts', 'Lubricants'],
          productPrices: [
            { name: 'Engine Oil', price: 1850.00, unit: '5 Liter' },
            { name: 'Tractor Tire', price: 32000.00, unit: 'Piece' },
            { name: 'Lube Oil', price: 250.00, unit: 'Liter' }
          ],
          rating: 4.7,
          reviewCount: 156,
          open: true,
          openingHours: { open: '8:00 AM', close: '7:00 PM' },
          address: '234 Industrial Area, Phase 2, East Zone',
          verified: true,
          description: 'Complete range of farm machinery and spare parts.'
        },
        {
          name: 'Organic Farm Solutions',
          location: 'Green Zone, Sector 12',
          distance: '2.1 km',
          phone: '+91 98765 55555',
          email: 'organicfarm@agroshop.com',
          products: ['Organic Seeds', 'Bio-Fertilizers', 'Compost', 'Vermicompost'],
          productPrices: [
            { name: 'Vermicompost', price: 220.00, unit: '25kg Bag' },
            { name: 'Bio-DAP', price: 1100.00, unit: '50kg Bag' },
            { name: 'Organic Pesticide', price: 420.00, unit: 'Liter' }
          ],
          rating: 4.9,
          reviewCount: 178,
          open: true,
          openingHours: { open: '7:30 AM', close: '6:30 PM' },
          address: '56 Green Zone, Sector 12, Eco Park Road',
          verified: true,
          description: '100% organic and eco-friendly farming products.'
        },
        {
          name: 'Seed World',
          location: 'Market Area, Block C',
          distance: '1.8 km',
          phone: '+91 98765 66666',
          email: 'seedworld@agroshop.com',
          products: ['Hybrid Seeds', 'Native Seeds', 'Vegetable Seeds', 'Flower Seeds'],
          productPrices: [
            { name: 'Hybrid Paddy', price: 420.00, unit: 'kg' },
            { name: 'Tomato Seeds', price: 85.00, unit: 'Packet' },
            { name: 'Chilli Seeds', price: 65.00, unit: 'Packet' }
          ],
          rating: 4.6,
          reviewCount: 234,
          open: true,
          openingHours: { open: '8:00 AM', close: '8:00 PM' },
          address: '89 Market Area, Block C, Near Post Office',
          verified: true,
          description: 'Largest collection of quality seeds for all seasons.'
        },
        {
          name: 'Farm Tools Center',
          location: 'Hardware Market',
          distance: '3.0 km',
          phone: '+91 98765 77777',
          email: 'farmtools@agroshop.com',
          products: ['Hand Tools', 'Power Tools', 'Sprayers', 'Protective Gear'],
          productPrices: [
            { name: 'Spade', price: 450.00, unit: 'Piece' },
            { name: 'Sickle', price: 180.00, unit: 'Piece' },
            { name: 'Gloves', price: 250.00, unit: 'Pair' }
          ],
          rating: 4.4,
          reviewCount: 98,
          open: true,
          openingHours: { open: '9:00 AM', close: '7:00 PM' },
          address: '12 Hardware Market, Tool Lane',
          verified: false,
          description: 'Quality farming tools and safety equipment.'
        },
        {
          name: 'Kisan Seva Kendra',
          location: 'Village Center',
          distance: '0.8 km',
          phone: '+91 98765 88888',
          email: 'kisanseva@agroshop.com',
          products: ['Fertilizers', 'Seeds', 'Soil Testing', 'Advisory Services'],
          productPrices: [
            { name: 'Urea', price: 266.00, unit: '50kg Bag' },
            { name: 'DAP', price: 1350.00, unit: '50kg Bag' },
            { name: 'Organic Seeds', price: 320.00, unit: 'kg' }
          ],
          rating: 4.7,
          reviewCount: 312,
          open: true,
          openingHours: { open: '6:00 AM', close: '9:00 PM' },
          address: '1 Village Center, Main Chowk',
          verified: true,
          description: 'Your local farming partner with advisory services.'
        }
      ];
      await AgroShop.insertMany(agroShops);
      console.log('Agro Shops seeded successfully!');
    }

    // Seed Lands
    const landCount = await Land.countDocuments();
    if (landCount === 0) {
      const lands = [
        {
          name: 'Green Valley Rice Field',
          location: 'Thanjavur, Tamil Nadu',
          crop: 'Rice',
          stage: 'Growing',
          acreage: 5.5,
          soilType: 'Clay Loam',
          irrigationType: 'Canal',
          ownerId: 'demo-farmer', // consistent with demo user if possible
          status: 'growing',
          notes: 'High yield expected this season.',
          images: []
        },
        {
          name: 'Sunshine Cotton Farm',
          location: 'Coimbatore, Tamil Nadu',
          crop: 'Cotton',
          stage: 'Sowing',
          acreage: 3.2,
          soilType: 'Black Soil',
          irrigationType: 'Drip',
          ownerId: 'demo-farmer',
          status: 'sowing',
          notes: 'New variety seeded.',
          images: []
        }
      ];
      await Land.insertMany(lands);
      console.log('Lands seeded successfully!');
    }
    // Ensure seeded demo lands/jobs are linked to 'demo-farmer' for quick demo login compatibility
    const demoFarmerUser = await User.findOne({ email: 'farmer@demo.com' });
    if (demoFarmerUser) {
      await Land.updateMany(
        {
          name: { $in: ['Demo Rice Field', 'Demo Wheat Plot'] },
          $or: [{ userId: { $exists: false } }, { userId: null }, { userId: demoFarmerUser._id.toString() }]
        },
        { $set: { userId: 'demo-farmer' } }
      );
      await Job.updateMany(
        {
          title: { $in: ['Rice Harvesting - Urgent', 'Cotton Sowing Operation'] },
          $or: [{ userId: { $exists: false } }, { userId: null }]
        },
        { $set: { userId: 'demo-farmer' } }
      );
    }
  } catch (err) {
    console.error('Seeding error:', err);
  }
};

// ----------------------------------------------------------------------
// API ROUTES FOR DATABASE (MongoDB)
// ----------------------------------------------------------------------

// --- LANDS ---
app.get('/api/lands', async (req, res) => {
  try {
    const { userId } = req.query;
    const query = userId ? { userId } : {};

    // Fall back to showing demo user data if no given userId and some demo cases exist. 
    // Wait, the requirement says "fetch dashboard data only from the database using the authenticated user ID."
    // And "When a new user logs in, the dashboard should display No lands initially"
    // This is satisfied explicitly by filtering by `userId` (or empty array if unmatched).

    const lands = await Land.find(query).sort({ createdAt: -1 });
    // Transform _id to id for frontend compatibility
    const formattedLands = lands.map(l => ({ ...l.toObject(), id: l._id.toString() }));
    res.json(formattedLands);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/lands', async (req, res) => {
  try {
    const newLand = new Land(req.body);
    const savedLand = await newLand.save();
    res.status(201).json({ ...savedLand.toObject(), id: savedLand._id.toString() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/lands/:id', async (req, res) => {
  try {
    const updatedLand = await Land.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updatedLand) return res.status(404).json({ error: 'Land not found' });
    res.json({ ...updatedLand.toObject(), id: updatedLand._id.toString() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- WORKERS ---
app.get('/api/workers', async (req, res) => {
  try {
    // Basic filtering
    const { available, gender } = req.query;
    const query = {};
    if (available !== undefined) query.available = available === 'true';
    if (gender && gender !== 'all') query.gender = { $regex: new RegExp(`^${gender}$`, 'i') }; // Case-insensitive match

    const workers = await Worker.find(query);
    const formattedWorkers = workers.map(w => ({ ...w.toObject(), id: w._id.toString() }));
    res.json(formattedWorkers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- JOBS ---
app.get('/api/jobs', async (req, res) => {
  try {
    const { urgent, userId } = req.query;
    const query = { status: 'active' };
    if (urgent !== undefined) query.urgent = urgent === 'true';
    if (userId) query.userId = userId;

    const jobs = await Job.find(query);
    const formattedJobs = jobs.map(j => ({ ...j.toObject(), id: j._id.toString() }));
    res.json(formattedJobs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/jobs', async (req, res) => {
  try {
    const newJob = new Job(req.body);
    const savedJob = await newJob.save();
    res.status(201).json({ ...savedJob.toObject(), id: savedJob._id.toString() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/jobs/:id/apply', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const applicantData = req.body;
    job.applicants.push({
      workerId: applicantData.id || applicantData.workerId,
      workerName: applicantData.name || applicantData.workerName,
      workerPhone: applicantData.phone || applicantData.workerPhone,
      workerRating: applicantData.rating || applicantData.workerRating,
      message: applicantData.message,
      appliedAt: new Date(),
      status: 'pending'
    });

    await job.save();

    // Create Notification for Farm Owner
    try {
      await Notification.create({
        userId: job.userId || job.farmOwner || 'unknown',
        message: `New application: ${applicantData.name || 'Worker'} applied for ${job.title}`,
        type: 'info',
        relatedId: job._id.toString()
      });
    } catch (notifErr) {
      console.error('Notification creation failed:', notifErr);
      // Don't fail the request if notification fails
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Apply Job Error:', err);
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/jobs/:id/applications', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    const apps = (job.applicants || []).map(a => ({
      ...a.toObject(),
      id: a._id.toString(),
      jobId: job._id.toString()
    }));
    res.json(apps);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/jobs/:jobId/applications/:appId', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['pending', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    const appDoc = job.applicants.id(req.params.appId);
    if (!appDoc) return res.status(404).json({ error: 'Application not found' });
    appDoc.status = status;
    await job.save();
    res.json({ ...appDoc.toObject(), id: appDoc._id.toString() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- NOTIFICATIONS ---
app.get('/api/notifications', async (req, res) => {
  try {
    const { userId } = req.query;
    const query = userId ? { userId } : {};
    const notifications = await Notification.find(query).sort({ createdAt: -1 });
    const formatted = notifications.map(n => ({ ...n.toObject(), id: n._id.toString() }));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/notifications/read-all', async (req, res) => {
  try {
    await Notification.updateMany({ read: false }, { read: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/notifications/:id/read', async (req, res) => {
  try {
    const notif = await Notification.findByIdAndUpdate(req.params.id, { read: true }, { new: true });
    if (!notif) return res.status(404).json({ error: 'Notification not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ADMIN DELETE ROUTES ---

app.delete('/api/jobs/:id', async (req, res) => {
  try {
    const job = await Job.findByIdAndDelete(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ message: 'Job deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    // Attempt to delete profile if exists
    await UserProfile.findOneAndDelete({ userId: req.params.id });
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/orders/:id', async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json({ message: 'Order deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/lands/:id', async (req, res) => {
  try {
    const land = await Land.findByIdAndDelete(req.params.id);
    if (!land) return res.status(404).json({ error: 'Land not found' });
    res.json({ message: 'Land deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ORDERS ---
app.get('/api/orders', async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    const formattedOrders = orders.map(o => ({
      ...o.toObject(),
      id: o._id.toString(), // Ensure ID is string
      product: o.productName, // Map for frontend compatibility if needed
      buyer: o.buyerName,
      seller: o.sellerName
    }));
    res.json(formattedOrders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const newOrder = new Order(req.body);
    const savedOrder = await newOrder.save();
    res.status(201).json(savedOrder);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- AGRO SHOPS ---
app.get('/api/agroshops', async (req, res) => {
  try {
    const { open, maxDistance } = req.query;
    const query = {};
    if (open !== undefined) query.open = open === 'true';

    const shops = await AgroShop.find(query).sort({ rating: -1 });
    const formattedShops = shops.map(s => ({ ...s.toObject(), id: s._id.toString() }));
    res.json(formattedShops);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/agroshops/:id', async (req, res) => {
  try {
    const shop = await AgroShop.findById(req.params.id);
    if (!shop) return res.status(404).json({ error: 'Shop not found' });
    res.json({ ...shop.toObject(), id: shop._id.toString() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/agroshops', async (req, res) => {
  try {
    const newShop = new AgroShop(req.body);
    const savedShop = await newShop.save();
    res.status(201).json({ ...savedShop.toObject(), id: savedShop._id.toString() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/agroshops/:id', async (req, res) => {
  try {
    const updatedShop = await AgroShop.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updatedShop) return res.status(404).json({ error: 'Shop not found' });
    res.json({ ...updatedShop.toObject(), id: updatedShop._id.toString() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/agroshops/:id/prices', async (req, res) => {
  try {
    const { productPrices } = req.body;
    if (!Array.isArray(productPrices)) {
      return res.status(400).json({ error: 'productPrices must be an array' });
    }
    const updatedPrices = productPrices.map(product => ({
      ...product,
      lastUpdated: new Date()
    }));
    const updatedShop = await AgroShop.findByIdAndUpdate(
      req.params.id,
      { productPrices: updatedPrices },
      { new: true, runValidators: true }
    );
    if (!updatedShop) return res.status(404).json({ error: 'Shop not found' });
    res.json({
      success: true,
      message: 'Product prices updated successfully',
      shop: { ...updatedShop.toObject(), id: updatedShop._id.toString() }
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- ANALYTICS ---
app.get('/api/analytics', async (req, res) => {
  try {
    const totalJobs = await Job.countDocuments();
    const activeJobs = await Job.countDocuments({ status: 'active' });
    const completedJobs = await Job.countDocuments({ status: 'completed' });
    const totalWorkers = await Worker.countDocuments();
    const totalOrders = await Order.countDocuments();

    // Calculate Total Revenue (mock logic + real sum)
    const orders = await Order.find();
    const orderRevenue = orders.reduce((sum, order) => sum + (order.amount || 0), 0);

    res.json({
      totalJobs,
      activeJobs,
      completedJobs,
      totalWorkers,
      totalOrders,
      revenue: 2400000 + orderRevenue, // Adding base mock revenue + real order revenue
      averageRating: 4.7,
      totalEarnings: 45000
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ----------------------------------------------------------------------
// AI & EMAIL ROUTES (Existing Logic)
// ----------------------------------------------------------------------

// Content filter
function isAgricultureOrDashboardRelated(text) {
  const lowerText = text.toLowerCase();
  const keywords = [
    'crop', 'farm', 'agri', 'soil', 'fertilizer', 'fertiliser', 'irrigation', 'pest', 'harvest',
    'rice', 'paddy', 'wheat', 'cotton', 'corn', 'maize', 'sugarcane', 'soybean', 'tomato', 'potato',
    'onion', 'chili', 'chilli', 'pulse', 'banana', 'groundnut', 'weather', 'job', 'worker',
    'dashboard', 'yield', 'sowing', 'planting', 'seed', 'water', 'temperature', 'organic',
    'compost', 'vermicompost', 'manure', 'disease', 'insect', 'weed', 'moisture', 'drip',
    'sprinkler', 'land', 'npk', 'urea', 'dap', 'mop', 'potash', 'zinc', 'sulphur', 'nitrogen',
    'phosphorus', 'potassium', 'resource', 'profile', 'bollworm', 'borer', 'hopper', 'aphid',
    'whitefly', 'thrips', 'blast', 'blight', 'wilt', 'rot', 'rust', 'mildew', 'fungus',
    'pesticide', 'fungicide', 'herbicide', 'neem', 'clay', 'loam', 'sandy', 'mulch', 'ph',
    'acre', 'hectare', 'nursery', 'spacing', 'rain', 'humidity', 'sensor', 'iot', 'drone',
    'hello', 'hi', 'help', 'cost', 'subsidy', 'control', 'spray', 'prevent'
  ];
  return keywords.some(k => lowerText.includes(k));
}

app.post('/api/ai', async (req, res) => {
  try {
    const { prompt, context, messages, locale } = req.body || {};
    let finalPrompt = '';

    if (prompt) finalPrompt = String(prompt);
    else if (Array.isArray(messages)) {
      finalPrompt = messages.map(m => (m.role ? `${m.role}: ${m.content || m.text} ` : m.text)).join('\n');
    } else if (context) {
      finalPrompt = `${context} \n${req.body.input || ''}`;
    }

    // Let the LLM handle scope intelligently across ALL languages and ALL agri topics
    // (don't block valid crop/symptom/livestock/scheme/Tamil/Hindi questions with a keyword list).
    const responseLang =
      locale === 'ta'
        ? 'Tamil (or match the user message language if written in English/Tanglish)'
        : locale === 'hi'
          ? 'Hindi (or match the user message language if written in English/Hinglish)'
          : 'the same language as the user question (English, Tamil, Hindi, etc.)';

    const systemInstruction = `You are AgriSmart AI, an expert, practical agricultural advisor.
You must answer ANY question related to agriculture and farming, including:
- All crops (cereals, pulses, oilseeds, vegetables, fruits, spices, flowers, plantation & cash crops, hydroponics, greenhouse/polyhouse farming)
- Soil health, pH, EC, testing, composting, vermicompost, NPK, micronutrients, organic farming
- Irrigation (drip, sprinkler, AWD, canal, borewell, scheduling, costs, subsidies)
- Pests, plant diseases, deficiency symptoms, weeds, IPM, biological/organic & chemical control (with exact dosages, timing, safety & pre-harvest intervals)
- Seeds, varieties, spacing, pruning, grafting, nursery, transplanting, harvesting, curing, storage & post-harvest handling
- Weather, climate resilience, drought/flood/heat/frost management
- Livestock, dairy, cattle, goats, sheep, poultry, beekeeping, sericulture & aquaculture/fish farming
- Farm machinery, tractors, sprayers, drones, IoT sensors & AgriSmart dashboard features
- Agri-economics, market prices, MSP, storage/cold-chain, exports, loans, crop insurance & government schemes (e.g., PM-KISAN, PMFBY, PMKSY, KCC)

Give clear, concise, complete, actionable answers with specific quantities, timing, and practical tips.
Formatting and accuracy rules:
- Use clean Markdown with short headings, bullet points, and compact tables (at most 4 columns so they read cleanly in a chat window).
- Always finish every table, calculation, and total cleanly — never leave a response incomplete.
- Double-check all arithmetic, unit conversions, pipe sizes, and Indian market costs (e.g., 1 acre = 4,047 m², 5 acres ≈ 2.02 ha; typical unsubsidized drip cost in India is roughly ₹40,000–₹70,000/acre for vegetables/cotton and ₹20,000–₹35,000/acre for wide-spaced orchards, with PMKSY subsidy up to 45–55% or higher in some states).
Reply in ${responseLang}.
Only if a question is completely unrelated to agriculture, rural/farm life, or AgriSmart (for example: movies, video games, celebrity gossip, unrelated coding homework), politely reply in one short sentence saying you specialize in agriculture and invite them to ask a farming question.`;

    const enhancedPrompt = `${systemInstruction}\n\nQuestion: ${finalPrompt}\n\nProvide a detailed, practical answer with specific recommendations.`;

    // Try Groq API first when GROQ_API_KEY (gsk_...) is configured
    const activeGroqKey =
      GROQ_API_KEY || (API_KEY && API_KEY.startsWith('gsk_') ? API_KEY : '');
    if (activeGroqKey) {
      try {
        const history = Array.isArray(messages)
          ? messages
              .filter(
                (m) =>
                  m &&
                  (m.role === 'user' || m.role === 'assistant') &&
                  typeof (m.content || m.text) === 'string' &&
                  (m.content || m.text).trim() !== ''
              )
              .slice(-6)
              .map((m) => ({
                role: m.role,
                content: String(m.content || m.text),
              }))
          : [];
        if (history.length > 0 && history[history.length - 1].role === 'user' && history[history.length - 1].content.trim() === finalPrompt.trim()) {
          history.pop();
        }

        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeGroqKey}`,
          },
          body: JSON.stringify({
            model: GROQ_MODEL,
            messages: [
              { role: 'system', content: systemInstruction },
              ...history,
              { role: 'user', content: finalPrompt },
            ],
            temperature: 0.5,
            max_tokens: 3072,
          }),
        });

        const groqJson = await groqRes.json();
        const groqReply = groqJson?.choices?.[0]?.message?.content;
        if (groqRes.ok && groqReply && groqReply.trim() !== '') {
          return res.json({ reply: groqReply.trim(), source: 'groq-ai', model: GROQ_MODEL });
        }
        if (groqJson?.error) {
          console.error('Groq API Error:', groqJson.error);
        }
      } catch (groqErr) {
        console.error('Groq API request failed, trying fallback:', groqErr.message);
      }
    }

    // Try Gemini API next with web search grounding
    if (API_KEY && !API_KEY.startsWith('gsk_') && API_KEY !== 'AIza...your_google_api_key_here') {
      try {
        const modelId = (MODEL && MODEL !== 'gemini-pro') ? MODEL : 'gemini-2.5-flash';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${API_KEY}`;

        const requestBody = {
          contents: [{
            parts: [{ text: enhancedPrompt }]
          }],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048,
          },
          tools: [{ google_search: {} }]
        };

        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody)
        });

        const json = await response.json();

        // Extract reply from Gemini API response
        let reply = '';

        if (json.candidates?.[0]?.content?.parts?.[0]?.text) {
          reply = json.candidates[0].content.parts[0].text;

          // Add grounding metadata if available (sources from web search)
          if (json.candidates[0].groundingMetadata) {
            const sources = json.candidates[0].groundingMetadata.webSearchQueries || [];
            if (sources.length > 0) {
              reply += '\n\n📚 Sources: Web search enabled for latest information';
            }
          }
        } else if (json.error) {
          console.error('Gemini API Error:', json.error);
          throw new Error(json.error.message || 'AI Service Error');
        }

        if (reply && reply.trim() !== '') {
          return res.json({ reply, source: 'gemini-ai-web-search' });
        }
      } catch (apiError) {
        console.error('Gemini API request failed, using fallback:', apiError.message);
        // Continue to fallback
      }
    }

    // Fallback: Enhanced local knowledge base
    if (!isAgricultureOrDashboardRelated(finalPrompt) && !/[\u0B80-\u0BFF\u0900-\u097F]/.test(finalPrompt)) {
      return res.json({
        reply: 'I specialize in agriculture and farming questions. Please ask anything about crops, soil, irrigation, pests, livestock, weather, or farm schemes!',
        source: 'local-knowledge-base',
      });
    }
    const fallbackReply = getEnhancedLocalResponse(finalPrompt, locale);
    res.json({
      reply: fallbackReply,
      source: 'local-knowledge-base',
      note: 'Configure GROQ_API_KEY or GOOGLE_API_KEY for full live AI answers'
    });

  } catch (err) {
    console.error('AI Proxy Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Enhanced local fallback with comprehensive agricultural knowledge
function getEnhancedLocalResponse(question, locale = 'en') {
  const q = question.toLowerCase();
  const note =
    locale === 'en'
      ? '\n\n💡 _Local knowledge base reply. Add `GOOGLE_API_KEY` in Railway Variables (or `server/.env`) for live Gemini AI with web search._'
      : '';

  // Cotton: Pink bollworm / bollworm management
  if (/pink\s*bollworm|bollworm/i.test(q) || (/cotton/i.test(q) && /pest|worm|insect|control|spray|rosette/i.test(q))) {
    return `🌿 **Cotton Pink Bollworm (PBW) Management Guide:**\n\n👁️ **1. Early Monitoring & Traps:**\n- Install **4–5 pheromone traps/acre** at ~45 days after sowing (DAS) to track adult moths (replace lures every 3–4 weeks).\n- **Action Threshold (ETL):** Spray when trap catch reaches **≥8 moths/trap/night for 3 consecutive nights** or **≥10% rosette flowers / damaged green bolls**.\n\n🧹 **2. Cultural & Mechanical Control:**\n- Pluck and destroy **rosette flowers** and dropped squares/bolls weekly.\n- Avoid extending the crop beyond **150–160 days** (no ratoon/second flush).\n- After final picking, shred stalks or let sheep/goats graze to break the pest lifecycle, followed by deep summer ploughing.\n- Practice **crop rotation** with legumes/cereals.\n\n🌱 **3. Organic & Biological Control:**\n- Release **Trichogramma bactrae** egg cards @ 60,000/acre when moths appear.\n- Spray **Neem oil (1500 ppm) @ 5 ml/L** or **NSKE 5%** at early flowering to deter egg laying.\n\n⚗️ **4. Chemical Control (only when ETL is crossed):**\n- Early stage (60–75 DAS): **Profenofos 50% EC @ 2 ml/L** or **Thiodicarb 75% WP @ 1.5 g/L**.\n- Later stage (80–110 DAS): **Emamectin benzoate 5% SG @ 0.4 g/L** or **Chlorantraniliprole 18.5% SC @ 0.3 ml/L**.\n- Rotate chemical groups and avoid repeated synthetic pyrethroids early in the season.${note}`;
  }

  // Rice / Paddy irrigation
  if (/rice|paddy/i.test(q) && /irrigat|water|drip|sprinkler|flood|awd/i.test(q)) {
    return `🌾 **Best Irrigation Methods for Rice (Paddy):**\n\n✅ **Best Overall (Lowland Rice): Alternate Wetting & Drying (AWD)**\n- Saves **25–30% water** and strengthens roots with **no yield loss** compared to continuous flooding.\n- Re-irrigate to **3–5 cm** only when the field water table drops **15 cm below the soil surface** (use a perforated PVC "pani pipe" to check).\n- **Exception:** Keep continuous **3–5 cm shallow standing water** during **transplanting (first 10 days)**, **panicle initiation**, and **flowering/grain filling**.\n\n💧 **Stage-by-Stage Water Guide:**\n- **Nursery / Transplanting (Day 0–20):** Keep puddled field at **2–3 cm** water.\n- **Tillering / Growing (Day 21–55):** Follow **AWD** (brief soil aeration encourages stronger tillers).\n- **Flowering & Milk Stage (Day 56–95):** **Critical stage** — maintain **3–5 cm** standing water; never allow soil to crack.\n- **Pre-Harvest (Last 10–15 days):** **Drain completely** for uniform ripening and easy harvesting.\n\n🚿 **Alternative Methods:**\n- **SRI (System of Rice Intensification):** Keep soil moist (not flooded) during vegetative growth; saves up to 35–40% water.\n- **Drip Irrigation (Aerobic / Upland Rice):** Best in water-scarce regions; pairs well with weekly **fertigation** (40–50% water savings), though initial setup cost is higher.${note}`;
  }

  // Rice diseases
  if (/rice|paddy/i.test(q) && /disease|blast|blight|rot|spot|fungus|pest|hopper|borer/i.test(q)) {
    return `🌾 **Rice Disease & Pest Management:**\n\n🔬 **Blast Disease:**\n- Spray **Tricyclazole 75% WP @ 0.6 g/L** or **Tebuconazole 50% + Trifloxystrobin 25% WG @ 0.4 g/L** at tillering, booting, and heading if spots appear.\n- Use resistant varieties and avoid excess nitrogen.\n\n🦠 **Bacterial Leaf Blight:**\n- Spray **Copper oxychloride 50% WP @ 3 g/L** or **Streptocycline @ 100 ppm**; drain stagnant water and avoid excess urea.\n\n🌿 **Sheath Blight:**\n- **Validamycin 3% L @ 2 ml/L** or **Hexaconazole 5% EC @ 2 ml/L** directed near the water line.\n\n🐛 **Stem Borer / Brown Plant Hopper:**\n- Scout weekly; use **Neem oil (5 ml/L)** preventively and avoid spraying broad-spectrum insecticides early so natural predators survive.\n\n✅ **Prevention:** Balanced NPK, **20×15 cm** spacing, seed treatment with **Carbendazim (2 g/kg)** or *Pseudomonas fluorescens*.${note}`;
  }

  // Rice fertilizer
  if (/rice|paddy/i.test(q) && /fertilizer|fertiliser|npk|urea|dap|nutrient|yield/i.test(q)) {
    return `🌾 **Rice Fertilizer Program (per hectare):**\n\n📊 **Recommended Dose:**\n- **Nitrogen (N):** 120 kg  |  **Phosphorus (P₂O₅):** 60 kg  |  **Potassium (K₂O):** 40 kg  |  **Zinc Sulphate:** 25 kg (if deficient)\n\n⏰ **Split Schedule:**\n1. **Basal (Transplanting):** Full P & K + 50% N (≈ 130 kg DAP + 67 kg MOP + 50 kg Urea) + 2–4 t/acre FYM.\n2. **1st Top Dress (20–25 DAT):** 25% N (≈ 60 kg Urea).\n3. **2nd Top Dress (Panicle initiation, ~50–55 DAT):** 25% N (≈ 60 kg Urea).\n\n💡 Use a Leaf Color Chart (LCC) to avoid excess urea, and apply when soil is slightly drained with no heavy rain forecast for 24–48h.${note}`;
  }

  // Drip irrigation setup & cost
  if (/drip/i.test(q) && /cost|price|acre|setup|budget|subsidy|install/i.test(q)) {
    return `💧 **Drip Irrigation Setup Cost (Approximate, India — 5 Acres):**\n\n💰 **Typical Unsubsidized Cost:**\n- **Close-spaced / vegetables / cotton / sugarcane (5 acres):** ~**₹2.0 lakh – ₹3.5 lakh** (₹40,000 – ₹70,000/acre depending on lateral spacing).\n- **Wide-spaced / orchards (5 acres):** ~**₹1.0 lakh – ₹1.8 lakh** (₹20,000 – ₹36,000/acre).\n\n📦 **Main Components Included:**\n- Sand / disc / screen **filter unit** & venturi **fertigation injector**\n- PVC **mainline & sub-main** pipes + valves + pressure gauge\n- **16 mm inline drip laterals** & emitters/drippers\n\n🏛️ **Government Subsidy (PMKSY – Per Drop More Crop):**\n- **Small & marginal farmers:** up to **55% subsidy** (many states top up higher — up to 75–100% for eligible categories in states like Tamil Nadu/Andhra Pradesh/Maharashtra).\n- **Other farmers:** up to **45% subsidy**.\n\n✅ **Benefits:** 40–60% water savings, 15–30% higher yield, less weed growth, and precise fertilizer savings via fertigation.\n\n_Contact your District Horticulture/Agriculture Office with land records (Chitta/Adangal/Patta) and Aadhaar for exact local subsidy rates._${note}`;
  }

  // General irrigation / sprinkler / water
  if (/irrigat|water|drip|sprinkler/i.test(q)) {
    return `💧 **Smart Irrigation Selection Guide:**\n\n- **Drip Irrigation:** Best for **vegetables, cotton, tomato, chili, sugarcane, orchards** — saves **40–60% water**, ideal for fertigation, keeps leaves dry (lower fungal disease).\n- **Sprinkler Irrigation:** Best for **wheat, groundnut, onion, pulses, uneven/sandy soils** — irrigate early morning so foliage dries before evening.\n- **AWD / Shallow Flood:** Best for **transplanted lowland rice** — alternate wetting & drying saves **25–30% water** except during flowering.\n- **Furrow / Ridge Irrigation:** Practical for **potato, corn/maize, cotton** when drip is not installed; never over-flood ridges.\n\n⏰ **Best Timing:** Early morning (5–8 AM) or late evening to cut evaporation loss. Skip irrigation if rainfall ≥5 mm or rain chance ≥60% is expected within 48 hours.${note}`;
  }

  // Organic alternatives to pesticides
  if (/organic/i.test(q) && /pesticide|pest|insect|spray|chemical|alternative|disease|control/i.test(q)) {
    return `🌱 **Organic Alternatives to Chemical Pesticides:**\n\n1. **Neem Oil (1500 ppm) @ 5 ml/L + mild liquid soap:** Effective against aphids, whiteflies, thrips, mites, and early-stage borers (spray in evening).\n2. **NSKE 5% (Neem Seed Kernel Extract):** Strong antifeedant and egg-laying deterrent for caterpillars and bollworms.\n3. **Pongamia / Karanj Oil @ 10 ml/L:** Good for sucking pests.\n4. **Microbial Biopesticides:**\n   - **Bt (*Bacillus thuringiensis*) @ 1–2 g/L:** Targets leaf-eating caterpillars/borers.\n   - ***Beauveria bassiana* / *Metarhizium*:** Soil pests, beetles, and hoppers.\n   - ***Trichoderma viride*:** Seed/soil treatment against root rot and wilt.\n   - **NPV:** Specific control for *Helicoverpa* / *Spodoptera* larvae.\n5. **Beneficial Insects:** **Trichogramma** cards (50,000–60,000/acre) and **Chrysoperla** larvae.\n6. **Physical Traps:** **Yellow sticky traps** (whitefly/aphids), **blue sticky traps** (thrips), and **pheromone traps** (4–8/acre).\n7. **Traditional Sprays:** Diluted **butter milk / sour curd**, **garlic-chili extract**, or **Dashparni ark** as preventive repellents.${note}`;
  }

  // Wheat fertilizer (including clay soil guidance)
  if (/wheat/i.test(q)) {
    const clayNote = /clay/i.test(q)
      ? '\n\n🧱 **Clay Soil Tip:** Clay holds water and potassium well, so **avoid waterlogging** after the CRI irrigation and split Urea carefully (top-dress on moist—not flooded—soil). Add **FYM / compost** and **gypsum (if alkaline)** to improve drainage and aeration.'
      : '';
    return `🌾 **Wheat Fertilizer & Management Guide (per hectare):**\n\n📊 **Recommended Dose:** **N:** 120–150 kg | **P₂O₅:** 60 kg | **K₂O:** 40 kg | **Sulphur:** 30 kg\n\n⏰ **Schedule:**\n- **At Sowing:** 260 kg DAP + 67 kg MOP + 30 kg Urea (or substitute part with SSP for Sulphur).\n- **CRI Stage (20–25 DAS):** 1st irrigation + **130 kg Urea**.\n- **Late Jointing (40–45 DAS):** 2nd irrigation + **130 kg Urea**.\n- **Micronutrients:** 25 kg Zinc Sulphate if soil is Zn-deficient.${clayNote}\n\n💡 Neem-coated urea improves nitrogen efficiency and reduces losses.${note}`;
  }

  // Soil health / pH / clay / sandy / loam / compost
  if (/soil|ph|compost|vermicompost|manure|clay|sandy|loam/i.test(q)) {
    return `🌍 **Soil Health & Management Guide:**\n\n- **Ideal pH for most crops:** **6.0 – 7.5**.\n  - Acidic soil (< 6.0): Apply **agricultural lime** as per soil test.\n  - Alkaline/sodic soil (> 8.0): Apply **gypsum** + green manure (*Dhaincha*/sunn hemp) and flush excess salts.\n- **Clay Soil:** Retains water longer — install drainage channels, avoid over-irrigation, add organic compost to loosen structure.\n- **Sandy Soil:** Drains fast — use **smaller, frequent irrigations**, organic **mulch**, and split fertilizer doses.\n- **Loam Soil:** Balanced moisture and nutrients — stick to scheduled split NPK + **2–4 t/acre FYM/vermicompost** before sowing.\n- **Always test soil every 2–3 years** for N, P, K, Zn, B, Fe, and organic carbon before buying bulk fertilizers.${note}`;
  }

  // Other supported crops (Cotton general, Corn/Maize, Sugarcane, Soybean, Tomato, Potato, Onion, Chili)
  if (/cotton|corn|maize|sugarcane|soybean|tomato|potato|onion|chili|chilli/i.test(q)) {
    const cropTips = {
      cotton: 'Deep black/loam soil · Sow with 90×60 cm spacing · Drip irrigation saves water · Monitor bollworms/whitefly with pheromone & sticky traps · Stop N excess before boll opening.',
      corn: 'Well-drained loam · Irrigation critical at **knee-high, tasseling & silking** · Split Urea at sowing, Day 25, Day 45 · Watch for **Fall Armyworm** in whorls (spray Neem/Emamectin).',
      maize: 'Well-drained loam · Irrigation critical at **knee-high, tasseling & silking** · Split Urea at sowing, Day 25, Day 45 · Watch for **Fall Armyworm** in whorls (spray Neem/Emamectin).',
      sugarcane: 'High water & nutrient crop · Drip fertigation boosts yield 20–30% · Earthing up at 90–120 days · Control early shoot borer with *Trichogramma* & light earthing up.',
      soybean: 'Treat seeds with *Rhizobium* + PSB · Avoid waterlogging · Critical water stages: flowering & pod filling · Scout for girdle beetle and yellow mosaic.',
      tomato: 'Staking + drip irrigation + mulch · Split NPK/calcium nitrate to prevent blossom-end rot · Scout for leaf curl (whitefly) and early/late blight.',
      potato: 'Plant tubers on ridges in cool weather · **Earthing up** at Day 25–30 · Keep soil evenly moist (no cracks) · Watch for **late blight** in humid weather · Cut haulms 10–14 days before harvest.',
      onion: 'Shallow roots — light frequent irrigation · Avoid overhead water late evening · Stop irrigation 12–15 days before harvest for better curing & storage life.',
      chili: 'Well-drained loam · Prevent flower drop with micronutrient spray · Control **thrips & mites** (leaf curl) using blue sticky traps + neem/suitable miticide.',
      chilli: 'Well-drained loam · Prevent flower drop with micronutrient spray · Control **thrips & mites** (leaf curl) using blue sticky traps + neem/suitable miticide.',
    };
    const matchKey = Object.keys(cropTips).find((k) => q.includes(k));
    if (matchKey) {
      return `🌱 **${matchKey.charAt(0).toUpperCase() + matchKey.slice(1)} Quick Advisory:**\n\n- ${cropTips[matchKey].replace(/ · /g, '\n- ')}\n\n💡 Open **Agri Intelligence** or **Agri Doctor** in your dashboard to see your **registered field's day-by-day step-by-step plan** from sowing to harvest.${note}`;
    }
  }

  // General pest / disease IPM
  if (/pest|disease|insect|bollworm|borer|hopper|aphid|whitefly|thrips|blast|blight|wilt|rot|rust|mildew|pesticide|fungicide/i.test(q)) {
    return `🐛 **Integrated Pest Management (IPM) — Best Practices:**\n\n👁️ **1. Monitoring:** Install **4–8 pheromone traps/acre**, **15–20 yellow/blue sticky traps/acre**, and scout fields twice weekly.\n\n🌿 **2. Prevention:** Crop rotation, resistant varieties, proper spacing, balanced NPK (avoid excess nitrogen), and field sanitation.\n\n🧪 **3. Biological & Organic:**\n- **Trichogramma cards:** 50,000/acre\n- **Neem oil (1500 ppm):** 5 ml/L or **NSKE 5%**\n- **Bt / NPV / *Beauveria bassiana*** based on target pest\n\n⚗️ **4. Chemical (last resort only above ETL):** Rotate chemical mode-of-action groups, follow exact label dosage & Pre-Harvest Interval (PHI), and wear PPE.${note}`;
  }

  // Greeting / Help
  if (/^(hi|hello|hey|help)\b/i.test(q.trim())) {
    return `🌾 **Hello! Welcome to AgriSmart AI.**\n\nAsk me specific questions like:\n- "Which irrigation is best for rice?"\n- "How to control pink bollworm in cotton?"\n- "Drip irrigation setup cost for 5 acres?"\n- "Best fertilizer for wheat in clay soil?"\n- "Organic alternatives to chemical pesticides?"\n- "Best fertilizer schedule for potato / tomato / onion?"${note}`;
  }

  // Default comprehensive response
  return `🌾 AgriSmart AI - Agricultural Advisor\n\nI can help with:\n\n✅ **Crop Management:** Rice, Wheat, Cotton, Maize, Sugarcane, Soybean, Tomato, Potato, Onion, Chili\n✅ **Soil Health:** Testing, amendments, pH management (clay/sandy/loam)\n✅ **Nutrition:** NPK, micronutrients, organic fertilizers\n✅ **Pest & Disease:** Pink bollworm, blast, blight, IPM, biological & organic control\n✅ **Water Management:** AWD for rice, drip setup cost & subsidy, sprinkler scheduling\n\n💡 **Try asking:**\n- "Which irrigation is best for rice?"\n- "How to control pink bollworm in cotton?"\n- "Drip irrigation setup cost for 5 acres?"\n- "Best fertilizer for wheat in clay soil?"\n- "Organic alternatives to chemical pesticides?"${note}`;
}

app.post('/api/send-support-email', async (req, res) => {
  try {
    const { to, from, name, subject, message } = req.body;
    if (!to || !from || !message) return res.status(400).json({ error: 'Missing fields' });

    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      await transporter.sendMail({
        from: `"AgriSmart Support" <${process.env.EMAIL_USER}>`,
        to,
        replyTo: from,
        subject: `Support: ${subject}`,
        text: `From: ${name} (${from})\n\n${message}`
      });
      return res.json({ success: true, delivery: 'smtp' });
    }

    // Fallback when SMTP credentials are not configured: store as notification/log
    console.log(`[Support Inquiry] From: ${name} <${from}> | Subject: ${subject} | Message: ${message}`);
    await Notification.create({
      userId: 'admin',
      message: `Support inquiry from ${name} (${from}): ${subject}`,
      type: 'info',
    }).catch(() => {});

    res.json({ success: true, delivery: 'recorded' });
  } catch (err) {
    console.error('Email Error:', err);
    res.status(500).json({ error: 'Failed to send email' });
  }
});


const port = Number(process.env.PORT) || 3000;
if (!process.env.VERCEL) {
  app.listen(port, '0.0.0.0', () =>
    console.log(`Backend server running on port ${port} with separate User & Profile DB`)
  );
}

module.exports = app;
