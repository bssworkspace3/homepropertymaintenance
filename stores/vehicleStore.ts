import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import {
  Vehicle, VehicleInsurance, VehicleLoan, VehicleRegistration,
  VehicleTax, VehicleFuelLog, VehicleServiceLog, VehicleServiceInterval,
  VehicleRepair, VehicleInspection, VehicleEmergencyContact,
} from '../lib/types';

type VehicleStore = {
  vehicles: Vehicle[];
  loading: boolean;
  fetchVehicles: (propertyId: string) => Promise<void>;
  addVehicle: (v: Partial<Vehicle> & { propertyId: string; make: string; model: string }) => Promise<Vehicle | null>;
  updateVehicle: (id: string, v: Partial<Vehicle>) => Promise<void>;
  deleteVehicle: (id: string) => Promise<void>;

  insuranceByVehicle: Record<string, VehicleInsurance | null | undefined>;
  fetchInsurance: (vehicleId: string) => Promise<void>;
  saveInsurance: (vehicleId: string, propertyId: string, data: Partial<VehicleInsurance>, existingId?: string) => Promise<void>;

  loanByVehicle: Record<string, VehicleLoan | null | undefined>;
  fetchLoan: (vehicleId: string) => Promise<void>;
  saveLoan: (vehicleId: string, propertyId: string, data: Partial<VehicleLoan>, existingId?: string) => Promise<void>;

  registrationByVehicle: Record<string, VehicleRegistration | null | undefined>;
  fetchRegistration: (vehicleId: string) => Promise<void>;
  saveRegistration: (vehicleId: string, propertyId: string, data: Partial<VehicleRegistration>, existingId?: string) => Promise<void>;

  taxByVehicle: Record<string, VehicleTax | null | undefined>;
  fetchVehicleTax: (vehicleId: string) => Promise<void>;
  saveVehicleTax: (vehicleId: string, propertyId: string, data: Partial<VehicleTax>, existingId?: string) => Promise<void>;

  fuelLogsByVehicle: Record<string, VehicleFuelLog[] | undefined>;
  fetchFuelLogs: (vehicleId: string) => Promise<void>;
  addFuelLog: (vehicleId: string, propertyId: string, data: Partial<VehicleFuelLog> & { fillDate: string }) => Promise<void>;
  deleteFuelLog: (id: string, vehicleId: string) => Promise<void>;

  serviceLogsByVehicle: Record<string, VehicleServiceLog[] | undefined>;
  fetchServiceLogs: (vehicleId: string) => Promise<void>;
  addServiceLog: (vehicleId: string, propertyId: string, data: Partial<VehicleServiceLog> & { serviceName: string; serviceDate: string }) => Promise<void>;
  deleteServiceLog: (id: string, vehicleId: string) => Promise<void>;

  serviceIntervalsByVehicle: Record<string, VehicleServiceInterval[] | undefined>;
  fetchServiceIntervals: (vehicleId: string) => Promise<void>;
  addServiceInterval: (vehicleId: string, propertyId: string, data: Partial<VehicleServiceInterval> & { name: string }) => Promise<void>;
  updateServiceInterval: (id: string, vehicleId: string, data: Partial<VehicleServiceInterval>) => Promise<void>;
  deleteServiceInterval: (id: string, vehicleId: string) => Promise<void>;

  repairsByVehicle: Record<string, VehicleRepair[] | undefined>;
  fetchVehicleRepairs: (vehicleId: string) => Promise<void>;
  addVehicleRepair: (vehicleId: string, propertyId: string, data: Partial<VehicleRepair> & { description: string }) => Promise<void>;
  deleteVehicleRepair: (id: string, vehicleId: string) => Promise<void>;

  inspectionByVehicle: Record<string, VehicleInspection | null | undefined>;
  fetchInspection: (vehicleId: string) => Promise<void>;
  saveInspection: (vehicleId: string, propertyId: string, data: Partial<VehicleInspection>, existingId?: string) => Promise<void>;

  emergencyContactsByVehicle: Record<string, VehicleEmergencyContact[] | undefined>;
  fetchEmergencyContacts: (vehicleId: string) => Promise<void>;
  addEmergencyContact: (vehicleId: string, propertyId: string, data: Partial<VehicleEmergencyContact> & { name: string }) => Promise<void>;
  updateEmergencyContact: (id: string, vehicleId: string, data: Partial<VehicleEmergencyContact>) => Promise<void>;
  deleteEmergencyContact: (id: string, vehicleId: string) => Promise<void>;
};

async function getUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export const useVehicleStore = create<VehicleStore>((set, get) => ({
  vehicles: [],
  loading: false,

  fetchVehicles: async (propertyId) => {
    set({ loading: true });
    const { data } = await supabase
      .from('vehicles')
      .select('*')
      .eq('property_id', propertyId)
      .order('make');
    set({ vehicles: data ?? [], loading: false });
  },

  addVehicle: async (v) => {
    const user = await getUser();
    const { data } = await supabase
      .from('vehicles')
      .insert({
        user_id: user?.id,
        property_id: v.propertyId,
        make: v.make,
        model: v.model,
        year: v.year,
        trim: v.trim,
        color: v.color,
        assigned_driver: v.assignedDriver,
        odometer: v.odometer ?? 0,
        emoji: v.emoji ?? '🚗',
        state: v.state,
        license_plate: v.licensePlate,
        vin: v.vin,
        warranty_expiry: v.warrantyExpiry,
        warranty_mileage: v.warrantyMileage,
        notes: v.notes,
      })
      .select()
      .single();
    if (data) set((s) => ({ vehicles: [...s.vehicles, data] }));
    return data ?? null;
  },

  updateVehicle: async (id, v) => {
    const { data } = await supabase
      .from('vehicles')
      .update({
        make: v.make,
        model: v.model,
        year: v.year,
        trim: v.trim,
        color: v.color,
        assigned_driver: v.assignedDriver,
        odometer: v.odometer,
        emoji: v.emoji,
        state: v.state,
        license_plate: v.licensePlate,
        vin: v.vin,
        warranty_expiry: v.warrantyExpiry,
        warranty_mileage: v.warrantyMileage,
        notes: v.notes,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    if (data) set((s) => ({ vehicles: s.vehicles.map((x) => x.id === id ? data : x) }));
  },

  deleteVehicle: async (id) => {
    await supabase.from('vehicles').delete().eq('id', id);
    set((s) => ({ vehicles: s.vehicles.filter((v) => v.id !== id) }));
  },

  // ── Insurance ─────────────────────────────────────────────────────────────
  insuranceByVehicle: {},

  fetchInsurance: async (vehicleId) => {
    const { data } = await supabase
      .from('vehicle_insurance')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    set((s) => ({ insuranceByVehicle: { ...s.insuranceByVehicle, [vehicleId]: data } }));
  },

  saveInsurance: async (vehicleId, propertyId, data, existingId) => {
    const user = await getUser();
    const payload = {
      vehicle_id: vehicleId,
      user_id: user?.id,
      property_id: propertyId,
      provider: data.provider,
      policy_number: data.policyNumber,
      coverage_type: data.coverageType,
      monthly_cost: data.monthlyCost,
      annual_cost: data.annualCost,
      deductible: data.deductible,
      renewal_date: data.renewalDate,
      notes: data.notes,
      updated_at: new Date().toISOString(),
    };
    if (existingId) {
      const { data: updated } = await supabase.from('vehicle_insurance').update(payload).eq('id', existingId).select().single();
      if (updated) set((s) => ({ insuranceByVehicle: { ...s.insuranceByVehicle, [vehicleId]: updated } }));
    } else {
      const { data: inserted } = await supabase.from('vehicle_insurance').insert(payload).select().single();
      if (inserted) set((s) => ({ insuranceByVehicle: { ...s.insuranceByVehicle, [vehicleId]: inserted } }));
    }
  },

  // ── Loan ──────────────────────────────────────────────────────────────────
  loanByVehicle: {},

  fetchLoan: async (vehicleId) => {
    const { data } = await supabase
      .from('vehicle_loans')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    set((s) => ({ loanByVehicle: { ...s.loanByVehicle, [vehicleId]: data } }));
  },

  saveLoan: async (vehicleId, propertyId, data, existingId) => {
    const user = await getUser();
    const payload = {
      vehicle_id: vehicleId,
      user_id: user?.id,
      property_id: propertyId,
      lender: data.lender,
      loan_amount: data.loanAmount,
      apr: data.apr,
      term_months: data.termMonths,
      monthly_payment: data.monthlyPayment,
      remaining_balance: data.remainingBalance,
      payoff_date: data.payoffDate,
      account_number: data.accountNumber,
      notes: data.notes,
      updated_at: new Date().toISOString(),
    };
    if (existingId) {
      const { data: updated } = await supabase.from('vehicle_loans').update(payload).eq('id', existingId).select().single();
      if (updated) set((s) => ({ loanByVehicle: { ...s.loanByVehicle, [vehicleId]: updated } }));
    } else {
      const { data: inserted } = await supabase.from('vehicle_loans').insert(payload).select().single();
      if (inserted) set((s) => ({ loanByVehicle: { ...s.loanByVehicle, [vehicleId]: inserted } }));
    }
  },

  // ── Registration ──────────────────────────────────────────────────────────
  registrationByVehicle: {},

  fetchRegistration: async (vehicleId) => {
    const { data } = await supabase
      .from('vehicle_registrations')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    set((s) => ({ registrationByVehicle: { ...s.registrationByVehicle, [vehicleId]: data } }));
  },

  saveRegistration: async (vehicleId, propertyId, data, existingId) => {
    const user = await getUser();
    const payload = {
      vehicle_id: vehicleId,
      user_id: user?.id,
      property_id: propertyId,
      state: data.state,
      plate_number: data.plateNumber,
      expiry_date: data.expiryDate,
      fee: data.fee,
      notes: data.notes,
      updated_at: new Date().toISOString(),
    };
    if (existingId) {
      const { data: updated } = await supabase.from('vehicle_registrations').update(payload).eq('id', existingId).select().single();
      if (updated) set((s) => ({ registrationByVehicle: { ...s.registrationByVehicle, [vehicleId]: updated } }));
    } else {
      const { data: inserted } = await supabase.from('vehicle_registrations').insert(payload).select().single();
      if (inserted) set((s) => ({ registrationByVehicle: { ...s.registrationByVehicle, [vehicleId]: inserted } }));
    }
  },

  // ── Tax ───────────────────────────────────────────────────────────────────
  taxByVehicle: {},

  fetchVehicleTax: async (vehicleId) => {
    const { data } = await supabase
      .from('vehicle_tax')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    set((s) => ({ taxByVehicle: { ...s.taxByVehicle, [vehicleId]: data } }));
  },

  saveVehicleTax: async (vehicleId, propertyId, data, existingId) => {
    const user = await getUser();
    const payload = {
      vehicle_id: vehicleId,
      user_id: user?.id,
      property_id: propertyId,
      jurisdiction: data.jurisdiction,
      amount_due: data.amountDue,
      due_date: data.dueDate,
      status: data.status ?? 'pending',
      notes: data.notes,
      updated_at: new Date().toISOString(),
    };
    if (existingId) {
      const { data: updated } = await supabase.from('vehicle_tax').update(payload).eq('id', existingId).select().single();
      if (updated) set((s) => ({ taxByVehicle: { ...s.taxByVehicle, [vehicleId]: updated } }));
    } else {
      const { data: inserted } = await supabase.from('vehicle_tax').insert(payload).select().single();
      if (inserted) set((s) => ({ taxByVehicle: { ...s.taxByVehicle, [vehicleId]: inserted } }));
    }
  },

  // ── Fuel Logs ─────────────────────────────────────────────────────────────
  fuelLogsByVehicle: {},

  fetchFuelLogs: async (vehicleId) => {
    const { data } = await supabase
      .from('vehicle_fuel_logs')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('fill_date', { ascending: false });
    set((s) => ({ fuelLogsByVehicle: { ...s.fuelLogsByVehicle, [vehicleId]: data ?? [] } }));
  },

  addFuelLog: async (vehicleId, propertyId, data) => {
    const user = await getUser();
    const { data: inserted } = await supabase
      .from('vehicle_fuel_logs')
      .insert({
        vehicle_id: vehicleId,
        user_id: user?.id,
        property_id: propertyId,
        fill_date: data.fillDate,
        gallons: data.gallons,
        cost: data.cost,
        odometer: data.odometer,
        mpg: data.mpg,
        notes: data.notes,
      })
      .select()
      .single();
    if (inserted) set((s) => ({
      fuelLogsByVehicle: {
        ...s.fuelLogsByVehicle,
        [vehicleId]: [inserted, ...(s.fuelLogsByVehicle[vehicleId] ?? [])],
      },
    }));
  },

  deleteFuelLog: async (id, vehicleId) => {
    await supabase.from('vehicle_fuel_logs').delete().eq('id', id);
    set((s) => ({
      fuelLogsByVehicle: {
        ...s.fuelLogsByVehicle,
        [vehicleId]: (s.fuelLogsByVehicle[vehicleId] ?? []).filter((x) => x.id !== id),
      },
    }));
  },

  // ── Service Logs ──────────────────────────────────────────────────────────
  serviceLogsByVehicle: {},

  fetchServiceLogs: async (vehicleId) => {
    const { data } = await supabase
      .from('vehicle_service_logs')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('service_date', { ascending: false });
    set((s) => ({ serviceLogsByVehicle: { ...s.serviceLogsByVehicle, [vehicleId]: data ?? [] } }));
  },

  addServiceLog: async (vehicleId, propertyId, data) => {
    const user = await getUser();
    const { data: inserted } = await supabase
      .from('vehicle_service_logs')
      .insert({
        vehicle_id: vehicleId,
        user_id: user?.id,
        property_id: propertyId,
        service_name: data.serviceName,
        service_date: data.serviceDate,
        shop: data.shop,
        odometer: data.odometer,
        cost: data.cost,
        interval_type: data.intervalType,
        notes: data.notes,
      })
      .select()
      .single();
    if (inserted) set((s) => ({
      serviceLogsByVehicle: {
        ...s.serviceLogsByVehicle,
        [vehicleId]: [inserted, ...(s.serviceLogsByVehicle[vehicleId] ?? [])],
      },
    }));
  },

  deleteServiceLog: async (id, vehicleId) => {
    await supabase.from('vehicle_service_logs').delete().eq('id', id);
    set((s) => ({
      serviceLogsByVehicle: {
        ...s.serviceLogsByVehicle,
        [vehicleId]: (s.serviceLogsByVehicle[vehicleId] ?? []).filter((x) => x.id !== id),
      },
    }));
  },

  // ── Service Intervals ─────────────────────────────────────────────────────
  serviceIntervalsByVehicle: {},

  fetchServiceIntervals: async (vehicleId) => {
    const { data } = await supabase
      .from('vehicle_service_intervals')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('name');
    set((s) => ({ serviceIntervalsByVehicle: { ...s.serviceIntervalsByVehicle, [vehicleId]: data ?? [] } }));
  },

  addServiceInterval: async (vehicleId, propertyId, data) => {
    const user = await getUser();
    const { data: inserted } = await supabase
      .from('vehicle_service_intervals')
      .insert({
        vehicle_id: vehicleId,
        user_id: user?.id,
        property_id: propertyId,
        name: data.name,
        interval_miles: data.intervalMiles,
        interval_months: data.intervalMonths,
        last_service_date: data.lastServiceDate,
        last_service_odometer: data.lastServiceOdometer,
        next_due_date: data.nextDueDate,
        next_due_odometer: data.nextDueOdometer,
        notes: data.notes,
      })
      .select()
      .single();
    if (inserted) set((s) => ({
      serviceIntervalsByVehicle: {
        ...s.serviceIntervalsByVehicle,
        [vehicleId]: [...(s.serviceIntervalsByVehicle[vehicleId] ?? []), inserted],
      },
    }));
  },

  updateServiceInterval: async (id, vehicleId, data) => {
    const { data: updated } = await supabase
      .from('vehicle_service_intervals')
      .update({
        name: data.name,
        interval_miles: data.intervalMiles,
        interval_months: data.intervalMonths,
        last_service_date: data.lastServiceDate,
        last_service_odometer: data.lastServiceOdometer,
        next_due_date: data.nextDueDate,
        next_due_odometer: data.nextDueOdometer,
        notes: data.notes,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    if (updated) set((s) => ({
      serviceIntervalsByVehicle: {
        ...s.serviceIntervalsByVehicle,
        [vehicleId]: (s.serviceIntervalsByVehicle[vehicleId] ?? []).map((x) => x.id === id ? updated : x),
      },
    }));
  },

  deleteServiceInterval: async (id, vehicleId) => {
    await supabase.from('vehicle_service_intervals').delete().eq('id', id);
    set((s) => ({
      serviceIntervalsByVehicle: {
        ...s.serviceIntervalsByVehicle,
        [vehicleId]: (s.serviceIntervalsByVehicle[vehicleId] ?? []).filter((x) => x.id !== id),
      },
    }));
  },

  // ── Vehicle Repairs ───────────────────────────────────────────────────────
  repairsByVehicle: {},

  fetchVehicleRepairs: async (vehicleId) => {
    const { data } = await supabase
      .from('vehicle_repairs')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('repair_date', { ascending: false });
    set((s) => ({ repairsByVehicle: { ...s.repairsByVehicle, [vehicleId]: data ?? [] } }));
  },

  addVehicleRepair: async (vehicleId, propertyId, data) => {
    const user = await getUser();
    const { data: inserted } = await supabase
      .from('vehicle_repairs')
      .insert({
        vehicle_id: vehicleId,
        user_id: user?.id,
        property_id: propertyId,
        description: data.description,
        repair_type: data.repairType ?? 'Repair',
        repair_date: data.repairDate,
        shop: data.shop,
        odometer: data.odometer,
        cost: data.cost,
        notes: data.notes,
      })
      .select()
      .single();
    if (inserted) set((s) => ({
      repairsByVehicle: {
        ...s.repairsByVehicle,
        [vehicleId]: [inserted, ...(s.repairsByVehicle[vehicleId] ?? [])],
      },
    }));
  },

  deleteVehicleRepair: async (id, vehicleId) => {
    await supabase.from('vehicle_repairs').delete().eq('id', id);
    set((s) => ({
      repairsByVehicle: {
        ...s.repairsByVehicle,
        [vehicleId]: (s.repairsByVehicle[vehicleId] ?? []).filter((x) => x.id !== id),
      },
    }));
  },

  // ── Inspection ────────────────────────────────────────────────────────────
  inspectionByVehicle: {},

  fetchInspection: async (vehicleId) => {
    const { data } = await supabase
      .from('vehicle_inspections')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('inspection_date', { ascending: false })
      .limit(1)
      .maybeSingle();
    set((s) => ({ inspectionByVehicle: { ...s.inspectionByVehicle, [vehicleId]: data } }));
  },

  saveInspection: async (vehicleId, propertyId, data, existingId) => {
    const user = await getUser();
    const payload = {
      vehicle_id: vehicleId,
      user_id: user?.id,
      property_id: propertyId,
      inspection_type: data.inspectionType,
      inspection_date: data.inspectionDate,
      result: data.result ?? 'Pass',
      station: data.station,
      sticker_expiry: data.stickerExpiry,
      fee: data.fee,
      notes: data.notes,
      updated_at: new Date().toISOString(),
    };
    if (existingId) {
      const { data: updated } = await supabase.from('vehicle_inspections').update(payload).eq('id', existingId).select().single();
      if (updated) set((s) => ({ inspectionByVehicle: { ...s.inspectionByVehicle, [vehicleId]: updated } }));
    } else {
      const { data: inserted } = await supabase.from('vehicle_inspections').insert(payload).select().single();
      if (inserted) set((s) => ({ inspectionByVehicle: { ...s.inspectionByVehicle, [vehicleId]: inserted } }));
    }
  },

  // ── Emergency Contacts ────────────────────────────────────────────────────
  emergencyContactsByVehicle: {},

  fetchEmergencyContacts: async (vehicleId) => {
    const { data } = await supabase
      .from('vehicle_emergency_contacts')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('sort_order');
    set((s) => ({ emergencyContactsByVehicle: { ...s.emergencyContactsByVehicle, [vehicleId]: data ?? [] } }));
  },

  addEmergencyContact: async (vehicleId, propertyId, data) => {
    const user = await getUser();
    const existing = get().emergencyContactsByVehicle[vehicleId] ?? [];
    const { data: inserted } = await supabase
      .from('vehicle_emergency_contacts')
      .insert({
        vehicle_id: vehicleId,
        user_id: user?.id,
        property_id: propertyId,
        name: data.name,
        phone: data.phone,
        role: data.role,
        sort_order: existing.length,
      })
      .select()
      .single();
    if (inserted) set((s) => ({
      emergencyContactsByVehicle: {
        ...s.emergencyContactsByVehicle,
        [vehicleId]: [...(s.emergencyContactsByVehicle[vehicleId] ?? []), inserted],
      },
    }));
  },

  updateEmergencyContact: async (id, vehicleId, data) => {
    const { data: updated } = await supabase
      .from('vehicle_emergency_contacts')
      .update({ name: data.name, phone: data.phone, role: data.role })
      .eq('id', id)
      .select()
      .single();
    if (updated) set((s) => ({
      emergencyContactsByVehicle: {
        ...s.emergencyContactsByVehicle,
        [vehicleId]: (s.emergencyContactsByVehicle[vehicleId] ?? []).map((x) => x.id === id ? updated : x),
      },
    }));
  },

  deleteEmergencyContact: async (id, vehicleId) => {
    await supabase.from('vehicle_emergency_contacts').delete().eq('id', id);
    set((s) => ({
      emergencyContactsByVehicle: {
        ...s.emergencyContactsByVehicle,
        [vehicleId]: (s.emergencyContactsByVehicle[vehicleId] ?? []).filter((x) => x.id !== id),
      },
    }));
  },
}));
