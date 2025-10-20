import { Router } from 'express';
import { 
  reserveBooking, 
  getEventBookings, 
  getEventInfo 
} from '../controllers/bookingController';

const router = Router();

// POST /api/bookings/reserve - основное задание
router.post('/reserve', reserveBooking);

// GET /api/bookings/events/:eventId - информация о событии
router.get('/events/:eventId', getEventInfo);

// GET /api/bookings/events/:eventId/bookings - список бронирований
router.get('/events/:eventId/bookings', getEventBookings);

export default router;