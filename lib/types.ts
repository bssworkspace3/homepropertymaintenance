export type Property = {
  id: string;
  userId: string;
  name: string;
  address: string;
  type: string;
  createdAt: string;
};

export type Category = {
  id: string;
  propertyId: string;
  userId: string;
  name: string;
  icon?: string;
  color?: string;
  createdAt: string;
};

export type Task = {
  id: string;
  categoryId: string;
  userId: string;
  title: string;
  subtitle?: string;
  dueDate?: string;
  status: 'overdue' | 'due_soon' | 'done' | 'pending';
  imageUrl?: string;
  notes?: string;
  recurrence: 'none' | 'weekly' | 'monthly' | 'yearly';
  createdAt: string;
};

export type Reminder = {
  id: string;
  taskId?: string;
  propertyId: string;
  userId: string;
  title: string;
  description?: string;
  dueDate?: string;
  status: 'pending' | 'done' | 'snoozed';
  recurrence: 'none' | 'weekly' | 'monthly' | 'yearly';
  createdAt: string;
};

export type RecurringBill = {
  id: string;
  propertyId: string;
  userId: string;
  name: string;
  lastPaidDate?: string;
  nextDueDate?: string;
  amount: number;
  paymentMethod?: string;
  vendorName?: string;
  frequency?: string;
  notes?: string;
  createdAt: string;
};

export type Vendor = {
  id: string;
  propertyId: string;
  userId: string;
  name: string;
  trade: string;
  phone?: string;
  email?: string;
  notes?: string;
  avatarUrl?: string;
  rating?: number;
  category: 'home' | 'vehicle';
  createdAt: string;
};

export type Repair = {
  id: string;
  propertyId: string;
  userId: string;
  title: string;
  date?: string;
  vendorName?: string;
  vendorId?: string;
  vendorType: 'self' | 'vendor' | 'contractor';
  cost: number;
  repairType?: 'repair' | 'service' | 'improvement';
  categoryId?: string;
  notes?: string;
  createdAt: string;
};

export type Vehicle = {
  id: string;
  propertyId: string;
  userId: string;
  make: string;
  model: string;
  year: number;
  licensePlate?: string;
  vin?: string;
  imageUrl?: string;
  insuranceExpiry?: string;
  registrationExpiry?: string;
  createdAt: string;
};
