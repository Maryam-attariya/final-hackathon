
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const connectDB = require('./config/db');
const { initSocket } = require('./config/socket');

const sanitize = require('./middleware/sanitize');
const {
  notFound,
  errorHandler
} = require('./middleware/errorHandler');

const User = require('./models/User');
const Service = require('./models/Service');
const ProviderProfile = require('./models/ProviderProfile');

const { ensureWallet } = require('./utils/wallet');
const { AREAS } = require('./config/constants');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET is missing or too short.');
}

const isVercel = process.env.VERCEL === '1';

const app = express();

const uploadsDir = isVercel
  ? path.join('/tmp', 'sahulat-uploads')
  : path.join(__dirname, 'uploads');

fs.mkdirSync(uploadsDir, { recursive: true });

app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));

app.use(express.json({ limit: '1mb' }));
app.use(sanitize);

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

app.use('/uploads', express.static(uploadsDir));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'sahulat-api',
    environment: isVercel ? 'vercel' : 'local'
  });
});

async function connectWithRetry(tries = 3) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      await connectDB();
      return;
    } catch (err) {
      console.error(
        `MongoDB attempt ${attempt}/${tries} failed:`,
        err.message
      );

      if (attempt === tries) throw err;

      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
}

async function seedDemoDataIfEmpty() {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.AUTO_SEED !== 'true'
  ) {
    console.log('Production demo seeding disabled.');
    return;
  }

  if (process.env.AUTO_SEED === 'false') {
    console.log('Demo seeding disabled.');
    return;
  }

  const [usersCount, servicesCount] = await Promise.all([
    User.countDocuments(),
    Service.countDocuments()
  ]);

  if (usersCount > 0 || servicesCount > 0) {
    console.log('Demo data already exists. Skipping.');
    return;
  }

  console.log('Creating demo data...');

  const serviceDocs = {};

  const services = readCsv('services.csv');

  for (const service of services) {
    serviceDocs[service.service_id] = await Service.create({
      code: service.service_id,
      category: service.category,
      name: service.service_name,
      minPrice: Number(service.min_price_pkr),
      maxPrice: Number(service.max_price_pkr)
    });
  }

  const welcome = Number(process.env.WELCOME_BALANCE) || 10000;

  const createUser = async (
    name,
    email,
    password,
    role,
    area,
    phone
  ) => {
    const user = await User.create({
      name,
      email,
      password,
      role,
      area,
      phone
    });

    await ensureWallet(user._id, welcome);
    return user;
  };

  await createUser(
    'Sahulat Admin',
    'admin@sahulat.pk',
    'Admin@12345',
    'admin',
    'Clifton',
    '0300-0000001'
  );

  await createUser(
    'Ayesha Customer',
    'customer@sahulat.pk',
    'Customer@123',
    'customer',
    'Clifton',
    '0300-0000002'
  );

  await createUser(
    'Bilal Customer',
    'customer2@sahulat.pk',
    'Customer@123',
    'customer',
    'DHA',
    '0300-0000003'
  );

  const demoProvider = await createUser(
    'Usman AC Expert',
    'provider@sahulat.pk',
    'Provider@123',
    'provider',
    'Clifton',
    '0300-0000004'
  );

  if (serviceDocs.S001) {
    await ProviderProfile.create({
      user: demoProvider._id,
      service: serviceDocs.S001._id,
      areasServed: ['Clifton', 'DHA', 'PECHS'],
      yearsExperience: 7,
      bio: 'AC repair and gas refill. Same-day service.',
      status: 'verified',
      verifiedAt: new Date()
    });
  }

  const pendingProvider = await createUser(
    'Hina Pending',
    'pending@sahulat.pk',
    'Provider@123',
    'provider',
    'Saddar',
    '0300-0000005'
  );

  if (serviceDocs.S007) {
    await ProviderProfile.create({
      user: pendingProvider._id,
      service: serviceDocs.S007._id,
      areasServed: ['Saddar', 'Clifton'],
      yearsExperience: 4,
      bio: 'GP consultation at home.',
      status: 'pending'
    });
  }

  const providers = readCsv('providers.csv');

  let providerCount = 0;

  for (const provider of providers) {
    providerCount++;

    const areas = provider.areas_served
      .split(';')
      .filter(area => AREAS.includes(area));

    if (!areas.length || !serviceDocs[provider.service_id]) {
      continue;
    }

    const user = await createUser(
      provider.provider_name,
      `provider${String(providerCount).padStart(2, '0')}@sahulat.pk`,
      'Provider@123',
      'provider',
      areas[0]
    );

    await ProviderProfile.create({
      user: user._id,
      service: serviceDocs[provider.service_id]._id,
      areasServed: areas,
      yearsExperience: Number(provider.years_experience) || 0,
      status: provider.verified === 'True' ? 'verified' : 'pending',
      verifiedAt: provider.verified === 'True' ? new Date() : undefined,
      ratingAvg: Number(provider.rating_avg) || 0,
      ratingCount: provider.verified === 'True' ? 10 : 0
    });
  }

  console.log('Demo data creation completed.');
}

function readCsv(file) {
  const fullPath = path.join(__dirname, 'data', file);

  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing data file: ${fullPath}`);
  }

  const content = fs.readFileSync(fullPath, 'utf8').trim();

  if (!content) return [];

  const [head, ...lines] = content.split(/\r?\n/);
  const keys = head.split(',').map(key => key.trim());

  return lines.map(line =>
    Object.fromEntries(
      line.split(',').map((value, index) => [
        keys[index],
        value.trim()
      ])
    )
  );
}

let initializationPromise;

function initializeApp() {
  if (!initializationPromise) {
    initializationPromise = (async () => {
      await connectWithRetry();
      await seedDemoDataIfEmpty();
    })().catch(err => {
      initializationPromise = null;
      throw err;
    });
  }

  return initializationPromise;
}

app.use(async (req, res, next) => {
  try {
    await initializeApp();
    next();
  } catch (err) {
    console.error('Backend initialization failed:', err);

    res.status(500).json({
      success: false,
      message: 'Backend initialization failed.'
    });
  }
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/services', require('./routes/serviceRoutes'));
app.use('/api/providers', require('./routes/providerRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/wallet', require('./routes/walletRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/public', require('./routes/publicRoutes'));

app.use(notFound);
app.use(errorHandler);

if (isVercel) {
  module.exports = app;
} else {
  const server = http.createServer(app);

  initSocket(server);

  const PORT = process.env.PORT || 5000;

  initializeApp()
    .then(() => {
      server.listen(PORT, () => {
        console.log(`Sahulat API running on port ${PORT}`);
      });
    })
    .catch(err => {
      console.error('Server startup failed:', err);
      process.exit(1);
    });

  module.exports = app;
}
