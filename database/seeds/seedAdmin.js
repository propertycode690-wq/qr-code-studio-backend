import bcrypt from 'bcrypt';
import pool from '../../src/config/db.js';

const DEMO_ADMIN = {
  name: 'System Administrator',
  email: 'demo@qrgenerator.com',
  password: 'Demo@12345',
};

async function seedAdmin() {
  try {
    const passwordHash = await bcrypt.hash(DEMO_ADMIN.password, 10);

    const [existing] = await pool.execute(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [DEMO_ADMIN.email]
    );

    if (existing.length > 0) {
      await pool.execute(
        'UPDATE users SET name = ?, password_hash = ? WHERE id = ?',
        [DEMO_ADMIN.name, passwordHash, existing[0].id]
      );
      console.log(`Updated existing demo administrator (${DEMO_ADMIN.email}).`);
    } else {
      await pool.execute(
        'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
        [DEMO_ADMIN.name, DEMO_ADMIN.email, passwordHash]
      );
      console.log(`Created demo administrator (${DEMO_ADMIN.email}).`);
    }
  } catch (error) {
    console.error('Failed to seed administrator:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seedAdmin();
