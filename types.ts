export enum UserRole {
  CUSTOMER = 'customer',
  BARBER = 'barber',
  SHOP_OWNER = 'shop_owner'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  barbershopId?: string;
  isVerified?: boolean;
}

export interface Barbershop {
  id: string;
  name: string;
  address: string;
  images: string[];
  description?: string;
}

export interface Appointment {
  id: string;
  barberId: string;
  barberName: string;
  customerId: string;
  customerName: string;
  barbershopId: string;
  barbershopName: string;
  date: string; 
  time: string; 
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  serviceName?: string;
  price?: number;
}

export interface CalendarEvent {
  id: string;
  userId: string;
  barbershopId: string;
  title: string;
  description?: string;
  date: string;
  type: 'payment' | 'event' | 'reminder';
  amount?: number;
  isRecurring?: boolean;
}

export interface TimeSlot {
  time: string;
  available: boolean;
}

export interface ServiceItem {
  name: string;
  price: number;
  category: 'cabelo' | 'barba' | 'sobrancelha' | 'combo';
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string;
}

export interface ChatContact {
  user: User;
  lastMessage: Message | null;
}