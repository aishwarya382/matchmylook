import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import User from '../models/User.js';

dotenv.config();

/**
 * Provision or promote an Admin user via environment variables or CLI flags:
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run seed:admin
 */
const run = async () => {
  const email = (process.env.ADMIN_EMAIL || process.argv[2] || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || process.argv[3] || '';
  const name = (process.env.ADMIN_NAME || 'Atelier Admin').trim();

  if (!email || !password || password.length < 6) {
    console.error(
      'Usage: set ADMIN_EMAIL and ADMIN_PASSWORD (min 6 chars) in server/.env or pass as CLI args:\n' +
        '  node src/scripts/seedAdmin.js admin@example.com StrongPass123'
    );
    process.exit(1);
  }

  await connectDB();

  let user = await User.findOne({ email });
  if (user) {
    user.role = 'admin';
    user.isActive = true;
    await user.save();
    console.log(`Promoted existing user ${email} to admin.`);
  } else {
    user = await User.create({
      name,
      email,
      password,
      role: 'admin',
    });
    console.log(`Created admin user: ${user.email}`);
  }

  process.exit(0);
};

run().catch((err) => {
  console.error('Failed to seed admin:', err.message);
  process.exit(1);
});
