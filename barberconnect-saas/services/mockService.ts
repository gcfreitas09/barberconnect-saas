import { Appointment, User, UserRole, Barbershop, Message, ChatContact, CalendarEvent } from '../types';
import { supabase } from './supabaseClient';
import { MOCK_BARBERSHOPS } from '../constants';
import { GoogleGenAI } from "@google/genai";

export interface ServiceResponse {
    success: boolean;
    message?: string;
}

class SupabaseService {
  private ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  async login(email: string, password: string, role: UserRole): Promise<User | null> {
    let query = supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .eq('password', password)
      .maybeSingle();
      
    const { data, error } = await query;
    if (error || !data) return null;

    const userRole = data.role as UserRole;
    const isOwner = userRole === UserRole.SHOP_OWNER;
    const verifiedStatus = isOwner ? true : data.is_verified;

    const user: User = {
        id: data.id,
        name: data.name,
        email: data.email,
        role: userRole,
        barbershopId: data.barbershop_id,
        isVerified: verifiedStatus
    };
    
    if (role === UserRole.BARBER && (userRole === UserRole.BARBER || userRole === UserRole.SHOP_OWNER)) return user;
    if (role === UserRole.SHOP_OWNER && userRole === UserRole.SHOP_OWNER) return user;
    if (role === UserRole.CUSTOMER && userRole === UserRole.CUSTOMER) return user;

    return null;
  }

  // Método novo para atualizar dados da sessão
  async getUserById(userId: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) return null;

    return {
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role as UserRole,
        barbershopId: data.barbershop_id,
        isVerified: data.is_verified
    };
  }

  async register(name: string, email: string, password: string, role: UserRole, barbershopId?: string): Promise<User> {
    let isVerified = role === UserRole.CUSTOMER; 
    const { data, error } = await supabase
      .from('users')
      .insert([{ name, email, password, role, barbershop_id: barbershopId || null, is_verified: isVerified }])
      .select().single();
    if (error) throw error;
    return { id: data.id, name: data.name, email: data.email, role: data.role as UserRole, barbershopId: data.barbershop_id, isVerified: data.is_verified };
  }

  async requestPasswordReset(email: string): Promise<{ success: boolean; code: string; simulatedEmail: string }> {
    const { data, error } = await supabase.from('users').select('name').eq('email', email).maybeSingle();
    if (error || !data) throw new Error('E-mail não encontrado.');

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const prompt = `Gere um corpo de e-mail profissional e curto em português para recuperação de senha da plataforma "BarberConnect". Nome do usuário: ${data.name}. Código: ${code}.`;

    const response = await this.ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return { success: true, code, simulatedEmail: response.text || `Código: ${code}` };
  }

  async resetPassword(email: string, newPassword: string): Promise<boolean> {
    const { error } = await supabase.from('users').update({ password: newPassword }).eq('email', email);
    return !error;
  }

  async getCalendarEvents(shopId: string): Promise<CalendarEvent[]> {
    const { data, error } = await supabase.from('calendar_events').select('*').eq('barbershop_id', shopId);
    if (error) {
        console.error("Supabase Calendar Fetch Error:", error);
        throw error; // Propaga para o componente tratar o erro de tabela inexistente
    }
    return data.map((item: any) => ({
        id: item.id,
        userId: item.user_id,
        barbershopId: item.barbershop_id,
        title: item.title,
        description: item.description,
        date: item.date,
        type: item.type,
        amount: Number(item.amount),
        isRecurring: item.is_recurring
    }));
  }

  async createCalendarEvent(event: Omit<CalendarEvent, 'id'>): Promise<CalendarEvent | null> {
    const payload = {
        user_id: event.userId,
        barbershop_id: event.barbershopId,
        title: event.title,
        description: event.description,
        date: event.date,
        type: event.type,
        amount: Number(event.amount),
        is_recurring: event.isRecurring || false
    };

    const { data, error } = await supabase
        .from('calendar_events')
        .insert([payload])
        .select()
        .single();
    
    if (error) {
        console.error("Supabase Save Error:", error);
        throw error; // Propaga erro PGRST205 se a tabela sumiu
    }
    
    return {
        id: data.id,
        userId: data.user_id,
        barbershopId: data.barbershop_id,
        title: data.title,
        description: data.description,
        date: data.date,
        type: data.type,
        amount: Number(data.amount),
        isRecurring: data.is_recurring
    };
  }

  async deleteCalendarEvent(eventId: string): Promise<boolean> {
      const { error } = await supabase.from('calendar_events').delete().eq('id', eventId);
      return !error;
  }

  async getBarberAppointments(barberId: string): Promise<Appointment[]> {
    const { data, error } = await supabase.from('appointments').select('*').eq('barber_id', barberId);
    if (error) return [];
    return data.map((item: any) => ({ id: item.id, barberId: item.barber_id, barberName: item.barber_name, customerId: item.customer_id, customerName: item.customer_name, barbershopId: item.barbershop_id, barbershopName: item.barbershop_name, date: item.date, time: item.time, status: item.status, serviceName: item.service_name, price: item.price }));
  }

  async getShopAppointments(shopId: string): Promise<Appointment[]> {
    const { data, error } = await supabase.from('appointments').select('*').eq('barbershop_id', shopId);
    if (error) return [];
    return data.map((item: any) => ({ id: item.id, barberId: item.barber_id, barberName: item.barber_name, customerId: item.customer_id, customerName: item.customer_name, barbershopId: item.barbershop_id, barbershopName: item.barbershop_name, date: item.date, time: item.time, status: item.status, serviceName: item.service_name, price: item.price }));
  }

  async getCustomerAppointments(customerId: string): Promise<Appointment[]> {
    const { data, error } = await supabase.from('appointments').select('*').eq('customer_id', customerId);
    if (error) return [];
    return data.map((item: any) => ({
      id: item.id,
      barberId: item.barber_id,
      barberName: item.barber_name,
      customerId: item.customer_id,
      customerName: item.customer_name,
      barbershopId: item.barbershop_id,
      barbershopName: item.barbershop_name,
      date: item.date,
      time: item.time,
      status: item.status,
      serviceName: item.service_name,
      price: item.price
    }));
  }

  async cancelAppointment(appointmentId: string): Promise<boolean> {
    const { error } = await supabase.from('appointments').delete().eq('id', appointmentId);
    return !error;
  }
  
  async completeAppointment(appointmentId: string): Promise<boolean> {
      const { error } = await supabase.from('appointments').update({ status: 'completed' }).eq('id', appointmentId);
      return !error;
  }

  async getShopTeam(shopId: string): Promise<User[]> {
    const { data, error } = await supabase.from('users').select('*').eq('barbershop_id', shopId);
    if (error) return [];
    return data.map((item: any) => ({ id: item.id, name: item.name, email: item.email, role: item.role as UserRole, barbershopId: item.barbershop_id, isVerified: item.role === UserRole.SHOP_OWNER ? true : item.is_verified }));
  }

  async approveBarber(barberId: string): Promise<ServiceResponse> {
      const { error } = await supabase.from('users').update({ is_verified: true }).eq('id', barberId);
      return { success: !error, message: error?.message };
  }

  async removeBarber(barberId: string): Promise<ServiceResponse> {
      const { error } = await supabase.from('users').update({ barbershop_id: null, is_verified: false }).eq('id', barberId);
      return { success: !error, message: error?.message };
  }
  
  async joinBarbershop(userId: string, shopId: string): Promise<boolean> {
      const { error } = await supabase.from('users').update({ barbershop_id: shopId, is_verified: false }).eq('id', userId);
      return !error;
  }

  async registerShop(shopName: string, shopAddress: string, shopImages: string[], shopDescription: string, ownerName: string, ownerEmail: string, ownerPassword: string): Promise<User> {
    const { data: shopData, error: shopError } = await supabase.from('barbershops').insert([{ name: shopName, address: shopAddress, images: shopImages, description: shopDescription }]).select().single();
    if (shopError) throw shopError; 
    const { data: userData, error: userError } = await supabase.from('users').insert([{ name: ownerName, email: ownerEmail, password: ownerPassword, role: UserRole.SHOP_OWNER, barbershop_id: shopData.id, is_verified: true }]).select().single();
    if (userError) throw userError;
    return { id: userData.id, name: userData.name, email: userData.email, role: UserRole.SHOP_OWNER, barbershopId: userData.barbershop_id, isVerified: true };
  }

  async getBarbershops(): Promise<Barbershop[]> {
    const { data, error } = await supabase.from('barbershops').select('*');
    if (error) return MOCK_BARBERSHOPS; 
    return data.map((item: any) => ({ id: item.id, name: item.name, address: item.address, images: item.images || (item.image ? [item.image] : []), description: item.description }));
  }

  async getBookingBarbers(shopId: string): Promise<User[]> {
    const team = await this.getShopTeam(shopId);
    return team.filter(user => user.role === UserRole.BARBER && user.isVerified);
  }

  async createAppointment(appointment: Omit<Appointment, 'id' | 'status'>): Promise<Appointment> {
    const { data, error } = await supabase.from('appointments').insert([{ barber_id: appointment.barberId, barber_name: appointment.barberName, customer_id: appointment.customerId, customer_name: appointment.customerName, barbershop_id: appointment.barbershopId, barbershop_name: appointment.barbershopName, date: appointment.date, time: appointment.time, status: 'pending', service_name: appointment.serviceName, price: appointment.price }]).select().single();
    if (error) throw error;
    return { id: data.id, barberId: data.barber_id, barberName: data.barber_name, customerId: data.customer_id, customerName: data.customer_name, barbershopId: data.barbershop_id, barbershopName: data.barbershop_name, date: data.date, time: data.time, status: data.status, serviceName: data.service_name, price: data.price };
  }

  async getChatContacts(userId: string): Promise<ChatContact[]> { return []; }
  async getMessages(userId: string, contactId: string): Promise<Message[]> { return []; }
  async sendMessage(senderId: string, receiverId: string, content: string): Promise<Message | null> { return null; }

  async getShopById(shopId: string): Promise<Barbershop | null> {
      const { data, error } = await supabase.from('barbershops').select('*').eq('id', shopId).single();
      if (error || !data) return null;
      return { id: data.id, name: data.name, address: data.address, images: data.images || [], description: data.description };
  }
  
  async updateShop(shop: Barbershop): Promise<boolean> {
      const { error } = await supabase.from('barbershops').update({ name: shop.name, address: shop.address, images: shop.images, description: shop.description }).eq('id', shop.id);
      return !error;
  }
}

export const api = new SupabaseService();