import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

export const initializeDatabase = async (): Promise<void> => {
  const client = await pool.connect();
  
  try {
    console.log('Initializing database...');
    
    // Создаем таблицу events
    await client.query(`
      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        total_seats INTEGER NOT NULL CHECK (total_seats > 0),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Создаем таблицу bookings
    await client.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        user_id VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(event_id, user_id)
      )
    `);

    // Создаем индексы для производительности
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_bookings_event_id 
      ON bookings(event_id)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_bookings_user_id 
      ON bookings(user_id)
    `);

    // Добавляем тестовые данные
    await client.query(`
      INSERT INTO events (name, total_seats) 
      VALUES 
        ('Tech Conference 2024', 100),
        ('Music Festival', 500),
        ('Business Workshop', 50)
      ON CONFLICT DO NOTHING
    `);

    console.log('Database initialized successfully!');
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  } finally {
    client.release();
  }
};

export const testConnection = async (): Promise<boolean> => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();
    console.log('Database connected successfully');
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
};