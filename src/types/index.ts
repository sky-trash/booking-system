export interface Event {
  id: number;
  name: string;
  total_seats: number;
  created_at: Date;
}

export interface Booking {
  id: number;
  event_id: number;
  user_id: string;
  created_at: Date;
}

export interface BookingRequest {
  event_id: number;
  user_id: string;
}

export interface BookingResponse {
  id: number;
  event_id: number;
  user_id: string;
  created_at: Date;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}