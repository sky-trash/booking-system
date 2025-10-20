import { z } from 'zod';

// Схема для бронирования
export const bookingSchema = z.object({
  event_id: z.number({
    required_error: "Event ID is required",
    invalid_type_error: "Event ID must be a number"
  }).int().positive("Event ID must be positive"),
  user_id: z.string({
    required_error: "User ID is required"
  }).min(1, "User ID cannot be empty").max(255, "User ID too long")
});

// Схема для создания события
export const eventSchema = z.object({
  name: z.string().min(1, "Event name is required").max(255, "Event name too long"),
  total_seats: z.number().int().positive("Total seats must be positive")
});

export type BookingInput = z.infer<typeof bookingSchema>;
export type EventInput = z.infer<typeof eventSchema>;