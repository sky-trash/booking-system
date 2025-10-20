import { Request, Response, NextFunction } from 'express';
import { pool } from '../config/database';
import { bookingSchema } from '../utils/validation';
import { AppError } from '../middleware/errorHandler';
import { BookingResponse, ApiResponse } from '../types';

export const reserveBooking = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const validatedData = bookingSchema.parse(req.body);
    const { event_id, user_id } = validatedData;

    await client.query('BEGIN');

    const eventQuery = await client.query(
      `SELECT id, name, total_seats 
       FROM events 
       WHERE id = $1 
       FOR UPDATE`,
      [event_id]
    );

    if (eventQuery.rows.length === 0) {
      throw new AppError('Event not found', 404);
    }

    const event = eventQuery.rows[0];


    const existingBooking = await client.query(
      `SELECT id FROM bookings 
       WHERE event_id = $1 AND user_id = $2`,
      [event_id, user_id]
    );

    if (existingBooking.rows.length > 0) {
      throw new AppError('User has already booked a seat for this event', 400);
    }

    const bookingsCount = await client.query(
      `SELECT COUNT(*) as count 
       FROM bookings 
       WHERE event_id = $1`,
      [event_id]
    );

    const currentBookings = parseInt(bookingsCount.rows[0].count);

    if (currentBookings >= event.total_seats) {
      throw new AppError('No available seats for this event', 400);
    }

    const bookingResult = await client.query(
      `INSERT INTO bookings (event_id, user_id) 
       VALUES ($1, $2) 
       RETURNING id, event_id, user_id, created_at`,
      [event_id, user_id]
    );


    await client.query('COMMIT');

    const booking: BookingResponse = bookingResult.rows[0];

    const response: ApiResponse<BookingResponse> = {
      success: true,
      data: booking,
      message: 'Booking created successfully'
    };

    res.status(201).json(response);

  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

export const getEventBookings = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { eventId } = req.params;

    const result = await pool.query(
      `SELECT 
         b.id, b.user_id, b.created_at,
         e.name as event_name, e.total_seats
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       WHERE b.event_id = $1
       ORDER BY b.created_at DESC`,
      [eventId]
    );

    const response: ApiResponse<any> = {
      success: true,
      data: {
        bookings: result.rows,
        total: result.rows.length
      }
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
};

export const getEventInfo = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { eventId } = req.params;

    const result = await pool.query(
      `SELECT 
         e.*,
         COUNT(b.id) as booked_seats,
         (e.total_seats - COUNT(b.id)) as available_seats
       FROM events e
       LEFT JOIN bookings b ON e.id = b.event_id
       WHERE e.id = $1
       GROUP BY e.id`,
      [eventId]
    );

    if (result.rows.length === 0) {
      throw new AppError('Event not found', 404);
    }

    const response: ApiResponse<any> = {
      success: true,
      data: result.rows[0]
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
};