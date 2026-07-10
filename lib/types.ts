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

export type BillPayment = {
  id: string;
  billId: string;
  userId: string;
  propertyId: string;
  paidDate: string;
  amountPaid: number;
  status: 'Paid' | 'Late' | 'Missed';
  receiptPhotoUrl?: string;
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
  trim?: string;
  color?: string;
  assignedDriver?: string;
  odometer?: number;
  emoji?: string;
  state?: string;
  licensePlate?: string;
  vin?: string;
  imageUrl?: string;
  warrantyExpiry?: string;
  warrantyMileage?: number;
  notes?: string;
  insuranceExpiry?: string;
  registrationExpiry?: string;
  createdAt: string;
  updatedAt?: string;
};

export type VehicleInsurance = {
  id: string;
  vehicleId: string;
  userId: string;
  propertyId: string;
  provider?: string;
  policyNumber?: string;
  coverageType?: string;
  monthlyCost?: number;
  annualCost?: number;
  deductible?: number;
  renewalDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
};

export type VehicleLoan = {
  id: string;
  vehicleId: string;
  userId: string;
  propertyId: string;
  lender?: string;
  loanAmount?: number;
  apr?: number;
  termMonths?: number;
  monthlyPayment?: number;
  remainingBalance?: number;
  payoffDate?: string;
  accountNumber?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
};

export type VehicleRegistration = {
  id: string;
  vehicleId: string;
  userId: string;
  propertyId: string;
  state?: string;
  plateNumber?: string;
  expiryDate?: string;
  fee?: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
};

export type VehicleTax = {
  id: string;
  vehicleId: string;
  userId: string;
  propertyId: string;
  jurisdiction?: string;
  amountDue?: number;
  dueDate?: string;
  status?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
};

export type VehicleFuelLog = {
  id: string;
  vehicleId: string;
  userId: string;
  propertyId: string;
  fillDate: string;
  gallons?: number;
  cost?: number;
  odometer?: number;
  mpg?: number;
  notes?: string;
  createdAt: string;
};

export type VehicleServiceLog = {
  id: string;
  vehicleId: string;
  userId: string;
  propertyId: string;
  serviceName: string;
  serviceDate: string;
  shop?: string;
  odometer?: number;
  cost?: number;
  intervalType?: string;
  notes?: string;
  createdAt: string;
};

export type VehicleServiceInterval = {
  id: string;
  vehicleId: string;
  userId: string;
  propertyId: string;
  name: string;
  intervalMiles?: number;
  intervalMonths?: number;
  lastServiceDate?: string;
  lastServiceOdometer?: number;
  nextDueDate?: string;
  nextDueOdometer?: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
};

export type VehicleRepair = {
  id: string;
  vehicleId: string;
  userId: string;
  propertyId: string;
  description: string;
  repairType?: string;
  repairDate?: string;
  shop?: string;
  odometer?: number;
  cost?: number;
  notes?: string;
  createdAt: string;
};

export type VehicleInspection = {
  id: string;
  vehicleId: string;
  userId: string;
  propertyId: string;
  inspectionType?: string;
  inspectionDate?: string;
  result?: string;
  station?: string;
  stickerExpiry?: string;
  fee?: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
};

export type VehicleEmergencyContact = {
  id: string;
  vehicleId: string;
  userId: string;
  propertyId: string;
  name: string;
  phone?: string;
  role?: string;
  sortOrder?: number;
  createdAt: string;
};
