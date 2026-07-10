import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useVehicleStore } from '../../stores';
import DatePickerModal from '../finance/DatePickerModal';
import type {
  Vehicle, VehicleInsurance, VehicleLoan, VehicleRegistration,
  VehicleTax, VehicleInspection, VehicleServiceInterval,
} from '../../lib/types';

// ─── Shared helpers ───────────────────────────────────────────────────────────

function isoToDisplay(iso?: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return '';
  return `${m}/${d}/${y}`;
}

function displayToIso(v: string): string {
  const d = v.replace(/\D/g, '');
  if (d.length < 8) return '';
  return `${d.slice(4, 8)}-${d.slice(0, 2)}-${d.slice(2, 4)}`;
}

function autoFormatDate(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

function isValidDisplay(v: string): boolean {
  if (v.length < 10) return false;
  const iso = displayToIso(v);
  if (!iso) return false;
  return !isNaN(new Date(iso + 'T12:00:00').getTime());
}

// ─── Shared form components ───────────────────────────────────────────────────

function FF({
  label, value, onChange, placeholder, keyboard, multiline,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; keyboard?: any; multiline?: boolean;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 4 }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        keyboardType={keyboard}
        multiline={multiline}
        style={{
          borderWidth: 1, borderColor: Colors.border, borderRadius: 8,
          paddingHorizontal: 12, paddingVertical: 10, fontSize: 14,
          color: Colors.textPrimary, backgroundColor: Colors.background,
          minHeight: multiline ? 72 : undefined, textAlignVertical: multiline ? 'top' : 'center',
        }}
      />
    </View>
  );
}

function DF({
  label, value, onChange,
}: {
  label: string; value: string; onChange: (iso: string) => void;
}) {
  const [show, setShow] = useState(false);
  const [disp, setDisp] = useState(() => isoToDisplay(value));
  const [err, setErr] = useState('');

  useEffect(() => { setDisp(isoToDisplay(value)); }, [value]);

  function handleText(t: string) {
    const f = autoFormatDate(t);
    setDisp(f);
    if (f.length === 10) {
      if (isValidDisplay(f)) { onChange(displayToIso(f)); setErr(''); }
      else setErr('Invalid date');
    } else { setErr(''); }
  }

  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 4 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput
          value={disp}
          onChangeText={handleText}
          placeholder="mm/dd/yyyy"
          placeholderTextColor={Colors.textMuted}
          keyboardType="numeric"
          maxLength={10}
          style={{
            flex: 1, borderWidth: 1, borderColor: err ? Colors.danger : Colors.border,
            borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10,
            fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background,
          }}
        />
        <TouchableOpacity onPress={() => setShow(true)} style={{ padding: 8 }}>
          <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
        </TouchableOpacity>
      </View>
      {!!err && <Text style={{ fontSize: 11, color: Colors.danger, marginTop: 2 }}>{err}</Text>}
      <DatePickerModal
        visible={show}
        value={value}
        onSelect={(iso) => { onChange(iso); setDisp(isoToDisplay(iso)); setShow(false); }}
        onClose={() => setShow(false)}
      />
    </View>
  );
}

function SF({
  label, value, onChange, options,
}: {
  label: string; value: string; onChange: (v: string) => void; options: string[];
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 4 }}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((opt) => (
          <TouchableOpacity
            key={opt}
            onPress={() => onChange(opt)}
            style={{
              paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8,
              borderWidth: 1,
              borderColor: value === opt ? Colors.primary : Colors.border,
              backgroundColor: value === opt ? Colors.primaryLight : Colors.background,
            }}
          >
            <Text style={{ fontSize: 13, color: value === opt ? Colors.primary : Colors.textSecondary, fontWeight: '500' }}>{opt}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// ─── Modal shell ─────────────────────────────────────────────────────────────

function ModalShell({
  visible, title, onSave, onClose, saving, children,
}: {
  visible: boolean; title: string; onSave: () => void; onClose: () => void;
  saving?: boolean; children: React.ReactNode;
}) {
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: Colors.overlay, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '90%', overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.textPrimary }}>{title}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TouchableOpacity
                onPress={onSave}
                disabled={saving}
                style={{ backgroundColor: Colors.success, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, opacity: saving ? 0.6 : 1 }}
              >
                <Text style={{ color: Colors.white, fontSize: 13, fontWeight: '700' }}>{saving ? 'Saving…' : 'Save'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onClose}
                style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons name="close" size={18} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20 }} showsVerticalScrollIndicator>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ─── Vehicle Form Modal ───────────────────────────────────────────────────────

export function VehicleFormModal({
  visible, vehicle, propertyId, onClose,
}: {
  visible: boolean; vehicle?: Partial<Vehicle> | null; propertyId: string; onClose: () => void;
}) {
  const { addVehicle, updateVehicle } = useVehicleStore();
  const [year, setYear] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [trim, setTrim] = useState('');
  const [color, setColor] = useState('');
  const [driver, setDriver] = useState('');
  const [odometer, setOdometer] = useState('');
  const [emoji, setEmoji] = useState('🚗');
  const [state, setState] = useState('');
  const [plate, setPlate] = useState('');
  const [vin, setVin] = useState('');
  const [warrantyDate, setWarrantyDate] = useState('');
  const [warrantyMiles, setWarrantyMiles] = useState('');
  const [notes, setNotes] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setYear(vehicle?.year ? String(vehicle.year) : '');
      setMake((vehicle as any)?.make ?? '');
      setModel((vehicle as any)?.model ?? '');
      setTrim((vehicle as any)?.trim ?? (vehicle as any)?.trim ?? '');
      setColor((vehicle as any)?.color ?? '');
      setDriver((vehicle as any)?.assigned_driver ?? vehicle?.assignedDriver ?? '');
      setOdometer((vehicle as any)?.odometer ? String((vehicle as any).odometer) : '');
      setEmoji((vehicle as any)?.emoji ?? '🚗');
      setState((vehicle as any)?.state ?? '');
      setPlate((vehicle as any)?.license_plate ?? vehicle?.licensePlate ?? '');
      setVin((vehicle as any)?.vin ?? '');
      setWarrantyDate((vehicle as any)?.warranty_expiry ?? vehicle?.warrantyExpiry ?? '');
      setWarrantyMiles((vehicle as any)?.warranty_mileage ? String((vehicle as any).warranty_mileage) : '');
      setNotes((vehicle as any)?.notes ?? '');
    }
  }, [visible, vehicle]);

  async function handleSave() {
    if (!make.trim() || !model.trim()) return;
    setSaving(true);
    try {
      const data = {
        year: year ? parseInt(year) : new Date().getFullYear(),
        make: make.trim(), model: model.trim(), trim: trim.trim(),
        color: color.trim(), assignedDriver: driver.trim(),
        odometer: odometer ? parseInt(odometer) : 0,
        emoji: emoji || '🚗', state: state.trim(), licensePlate: plate.trim(),
        vin: vin.trim(), warrantyExpiry: warrantyDate || undefined,
        warrantyMileage: warrantyMiles ? parseInt(warrantyMiles) : undefined,
        notes: notes.trim(),
      };
      if (vehicle?.id) {
        await updateVehicle(vehicle.id, data);
      } else {
        await addVehicle({ ...data, propertyId });
      }
      onClose();
    } finally { setSaving(false); }
  }

  const EMOJIS = ['🚗', '🚙', '🛻', '🚕', '🚐', '🏎️', '🚓', '🚑'];

  return (
    <ModalShell
      visible={visible}
      title={vehicle?.id ? 'Edit Vehicle' : 'Add Vehicle'}
      onSave={handleSave}
      onClose={onClose}
      saving={saving}
    >
      <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 4 }}>Emoji</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        {EMOJIS.map((e) => (
          <TouchableOpacity
            key={e}
            onPress={() => setEmoji(e)}
            style={{
              width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
              borderWidth: 1, borderColor: emoji === e ? Colors.primary : Colors.border,
              backgroundColor: emoji === e ? Colors.primaryLight : Colors.background,
            }}
          >
            <Text style={{ fontSize: 20 }}>{e}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><FF label="Year" value={year} onChange={setYear} placeholder="2022" keyboard="numeric" /></View>
        <View style={{ flex: 2 }}><FF label="Make *" value={make} onChange={setMake} placeholder="Toyota" /></View>
      </View>
      <FF label="Model *" value={model} onChange={setModel} placeholder="RAV4 Hybrid" />
      <FF label="Trim" value={trim} onChange={setTrim} placeholder="XLE Premium" />
      <FF label="Color" value={color} onChange={setColor} placeholder="White" />
      <FF label="Assigned Driver" value={driver} onChange={setDriver} placeholder="Name" />
      <FF label="Odometer (mi)" value={odometer} onChange={setOdometer} placeholder="36420" keyboard="numeric" />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><FF label="State" value={state} onChange={setState} placeholder="VA" /></View>
        <View style={{ flex: 2 }}><FF label="License Plate" value={plate} onChange={setPlate} placeholder="KZN-4821" /></View>
      </View>
      <FF label="VIN" value={vin} onChange={setVin} placeholder="1HGBH41JXMN109186" />
      <DF label="Warranty Expiry Date" value={warrantyDate} onChange={setWarrantyDate} />
      <FF label="Warranty Mileage" value={warrantyMiles} onChange={setWarrantyMiles} placeholder="60000" keyboard="numeric" />
      <FF label="Notes" value={notes} onChange={setNotes} multiline />
    </ModalShell>
  );
}

// ─── Insurance Modal ──────────────────────────────────────────────────────────

export function InsuranceModal({
  visible, vehicleId, propertyId, existing, onClose,
}: {
  visible: boolean; vehicleId: string; propertyId: string;
  existing?: VehicleInsurance | null; onClose: () => void;
}) {
  const { saveInsurance } = useVehicleStore();
  const [provider, setProvider] = useState('');
  const [policy, setPolicy] = useState('');
  const [coverage, setCoverage] = useState('');
  const [monthly, setMonthly] = useState('');
  const [annual, setAnnual] = useState('');
  const [deductible, setDeductible] = useState('');
  const [renewal, setRenewal] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      const e = existing as any;
      setProvider(e?.provider ?? '');
      setPolicy(e?.policy_number ?? existing?.policyNumber ?? '');
      setCoverage(e?.coverage_type ?? existing?.coverageType ?? '');
      setMonthly(e?.monthly_cost != null ? String(e.monthly_cost) : existing?.monthlyCost != null ? String(existing.monthlyCost) : '');
      setAnnual(e?.annual_cost != null ? String(e.annual_cost) : existing?.annualCost != null ? String(existing.annualCost) : '');
      setDeductible(e?.deductible != null ? String(e.deductible) : existing?.deductible != null ? String(existing.deductible) : '');
      setRenewal(e?.renewal_date ?? existing?.renewalDate ?? '');
      setNotes(e?.notes ?? '');
    }
  }, [visible, existing]);

  async function handleSave() {
    setSaving(true);
    try {
      await saveInsurance(vehicleId, propertyId, {
        provider, policyNumber: policy, coverageType: coverage,
        monthlyCost: monthly ? parseFloat(monthly) : undefined,
        annualCost: annual ? parseFloat(annual) : undefined,
        deductible: deductible ? parseFloat(deductible) : undefined,
        renewalDate: renewal || undefined, notes,
      }, existing?.id);
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <ModalShell visible={visible} title={existing ? 'Edit Insurance' : 'Add Insurance'} onSave={handleSave} onClose={onClose} saving={saving}>
      <FF label="Provider" value={provider} onChange={setProvider} placeholder="GEICO" />
      <FF label="Policy Number" value={policy} onChange={setPolicy} placeholder="04-2871-336" />
      <FF label="Coverage Type" value={coverage} onChange={setCoverage} placeholder="Liability + Collision" />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><FF label="Monthly Cost ($)" value={monthly} onChange={setMonthly} placeholder="185" keyboard="decimal-pad" /></View>
        <View style={{ flex: 1 }}><FF label="Annual Cost ($)" value={annual} onChange={setAnnual} placeholder="2220" keyboard="decimal-pad" /></View>
      </View>
      <FF label="Deductible ($)" value={deductible} onChange={setDeductible} placeholder="500" keyboard="decimal-pad" />
      <DF label="Renewal Date" value={renewal} onChange={setRenewal} />
      <FF label="Notes" value={notes} onChange={setNotes} multiline />
    </ModalShell>
  );
}

// ─── Loan Modal ───────────────────────────────────────────────────────────────

export function LoanModal({
  visible, vehicleId, propertyId, existing, onClose,
}: {
  visible: boolean; vehicleId: string; propertyId: string;
  existing?: VehicleLoan | null; onClose: () => void;
}) {
  const { saveLoan } = useVehicleStore();
  const [lender, setLender] = useState('');
  const [amount, setAmount] = useState('');
  const [apr, setApr] = useState('');
  const [term, setTerm] = useState('');
  const [monthly, setMonthly] = useState('');
  const [balance, setBalance] = useState('');
  const [payoff, setPayoff] = useState('');
  const [acct, setAcct] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      const e = existing as any;
      setLender(e?.lender ?? '');
      setAmount(e?.loan_amount != null ? String(e.loan_amount) : existing?.loanAmount != null ? String(existing.loanAmount) : '');
      setApr(e?.apr != null ? String(e.apr) : existing?.apr != null ? String(existing.apr) : '');
      setTerm(e?.term_months != null ? String(e.term_months) : existing?.termMonths != null ? String(existing.termMonths) : '');
      setMonthly(e?.monthly_payment != null ? String(e.monthly_payment) : existing?.monthlyPayment != null ? String(existing.monthlyPayment) : '');
      setBalance(e?.remaining_balance != null ? String(e.remaining_balance) : existing?.remainingBalance != null ? String(existing.remainingBalance) : '');
      setPayoff(e?.payoff_date ?? existing?.payoffDate ?? '');
      setAcct(e?.account_number ?? existing?.accountNumber ?? '');
      setNotes(e?.notes ?? '');
    }
  }, [visible, existing]);

  async function handleSave() {
    setSaving(true);
    try {
      await saveLoan(vehicleId, propertyId, {
        lender, loanAmount: amount ? parseFloat(amount) : undefined,
        apr: apr ? parseFloat(apr) : undefined,
        termMonths: term ? parseInt(term) : undefined,
        monthlyPayment: monthly ? parseFloat(monthly) : undefined,
        remainingBalance: balance ? parseFloat(balance) : undefined,
        payoffDate: payoff || undefined, accountNumber: acct, notes,
      }, existing?.id);
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <ModalShell visible={visible} title={existing ? 'Edit Loan' : 'Add Loan'} onSave={handleSave} onClose={onClose} saving={saving}>
      <FF label="Lender" value={lender} onChange={setLender} placeholder="Toyota Financial" />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><FF label="Loan Amount ($)" value={amount} onChange={setAmount} placeholder="32000" keyboard="decimal-pad" /></View>
        <View style={{ flex: 1 }}><FF label="APR (%)" value={apr} onChange={setApr} placeholder="3.9" keyboard="decimal-pad" /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><FF label="Term (months)" value={term} onChange={setTerm} placeholder="72" keyboard="numeric" /></View>
        <View style={{ flex: 1 }}><FF label="Monthly Payment ($)" value={monthly} onChange={setMonthly} placeholder="412" keyboard="decimal-pad" /></View>
      </View>
      <FF label="Remaining Balance ($)" value={balance} onChange={setBalance} placeholder="28400" keyboard="decimal-pad" />
      <DF label="Payoff Date" value={payoff} onChange={setPayoff} />
      <FF label="Account Number" value={acct} onChange={setAcct} placeholder="••••1234" />
      <FF label="Notes" value={notes} onChange={setNotes} multiline />
    </ModalShell>
  );
}

// ─── Registration Modal ───────────────────────────────────────────────────────

export function RegistrationModal({
  visible, vehicleId, propertyId, existing, onClose,
}: {
  visible: boolean; vehicleId: string; propertyId: string;
  existing?: VehicleRegistration | null; onClose: () => void;
}) {
  const { saveRegistration } = useVehicleStore();
  const [state, setState] = useState('');
  const [plate, setPlate] = useState('');
  const [expiry, setExpiry] = useState('');
  const [fee, setFee] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      const e = existing as any;
      setState(e?.state ?? '');
      setPlate(e?.plate_number ?? existing?.plateNumber ?? '');
      setExpiry(e?.expiry_date ?? existing?.expiryDate ?? '');
      setFee(e?.fee != null ? String(e.fee) : existing?.fee != null ? String(existing.fee) : '');
      setNotes(e?.notes ?? '');
    }
  }, [visible, existing]);

  async function handleSave() {
    setSaving(true);
    try {
      await saveRegistration(vehicleId, propertyId, {
        state, plateNumber: plate, expiryDate: expiry || undefined,
        fee: fee ? parseFloat(fee) : undefined, notes,
      }, existing?.id);
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <ModalShell visible={visible} title={existing ? 'Edit Registration' : 'Add Registration'} onSave={handleSave} onClose={onClose} saving={saving}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><FF label="State" value={state} onChange={setState} placeholder="VA" /></View>
        <View style={{ flex: 2 }}><FF label="Plate Number" value={plate} onChange={setPlate} placeholder="KZN-4821" /></View>
      </View>
      <DF label="Expiry Date" value={expiry} onChange={setExpiry} />
      <FF label="Fee ($)" value={fee} onChange={setFee} placeholder="80.75" keyboard="decimal-pad" />
      <FF label="Notes" value={notes} onChange={setNotes} multiline />
    </ModalShell>
  );
}

// ─── Tax Modal ────────────────────────────────────────────────────────────────

export function TaxModal({
  visible, vehicleId, propertyId, existing, onClose,
}: {
  visible: boolean; vehicleId: string; propertyId: string;
  existing?: VehicleTax | null; onClose: () => void;
}) {
  const { saveVehicleTax } = useVehicleStore();
  const [jurisdiction, setJurisdiction] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('pending');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      const e = existing as any;
      setJurisdiction(e?.jurisdiction ?? '');
      setAmount(e?.amount_due != null ? String(e.amount_due) : existing?.amountDue != null ? String(existing.amountDue) : '');
      setDueDate(e?.due_date ?? existing?.dueDate ?? '');
      setStatus(e?.status ?? existing?.status ?? 'pending');
      setNotes(e?.notes ?? '');
    }
  }, [visible, existing]);

  async function handleSave() {
    setSaving(true);
    try {
      await saveVehicleTax(vehicleId, propertyId, {
        jurisdiction, amountDue: amount ? parseFloat(amount) : undefined,
        dueDate: dueDate || undefined, status, notes,
      }, existing?.id);
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <ModalShell visible={visible} title={existing ? 'Edit Tax' : 'Add Tax'} onSave={handleSave} onClose={onClose} saving={saving}>
      <FF label="Jurisdiction" value={jurisdiction} onChange={setJurisdiction} placeholder="Loudoun Co." />
      <FF label="Amount Due ($)" value={amount} onChange={setAmount} placeholder="612" keyboard="decimal-pad" />
      <DF label="Due Date" value={dueDate} onChange={setDueDate} />
      <SF label="Status" value={status} onChange={setStatus} options={['pending', 'paid', 'overdue']} />
      <FF label="Notes" value={notes} onChange={setNotes} multiline />
    </ModalShell>
  );
}

// ─── Service Log Modal ────────────────────────────────────────────────────────

export function ServiceLogModal({
  visible, vehicleId, propertyId, onClose,
}: {
  visible: boolean; vehicleId: string; propertyId: string; onClose: () => void;
}) {
  const { addServiceLog } = useVehicleStore();
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [shop, setShop] = useState('');
  const [odometer, setOdometer] = useState('');
  const [cost, setCost] = useState('');
  const [intervalType, setIntervalType] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) { setName(''); setDate(''); setShop(''); setOdometer(''); setCost(''); setIntervalType(''); setNotes(''); }
  }, [visible]);

  async function handleSave() {
    if (!name.trim() || !date) return;
    setSaving(true);
    try {
      await addServiceLog(vehicleId, propertyId, {
        serviceName: name.trim(), serviceDate: date, shop: shop.trim(),
        odometer: odometer ? parseInt(odometer) : undefined,
        cost: cost ? parseFloat(cost) : undefined,
        intervalType: intervalType.trim(), notes: notes.trim(),
      });
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <ModalShell visible={visible} title="Log Service" onSave={handleSave} onClose={onClose} saving={saving}>
      <FF label="Service Name *" value={name} onChange={setName} placeholder="Oil & filter change" />
      <DF label="Date *" value={date} onChange={setDate} />
      <FF label="Shop / Vendor" value={shop} onChange={setShop} placeholder="Coleman PS" />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><FF label="Odometer (mi)" value={odometer} onChange={setOdometer} placeholder="35800" keyboard="numeric" /></View>
        <View style={{ flex: 1 }}><FF label="Cost ($)" value={cost} onChange={setCost} placeholder="0.00" keyboard="decimal-pad" /></View>
      </View>
      <FF label="Interval Type" value={intervalType} onChange={setIntervalType} placeholder="e.g. Every 5,000 mi" />
      <FF label="Notes" value={notes} onChange={setNotes} multiline />
    </ModalShell>
  );
}

// ─── Service Intervals Modal ──────────────────────────────────────────────────

export function ServiceIntervalsModal({
  visible, vehicleId, propertyId, onClose,
}: {
  visible: boolean; vehicleId: string; propertyId: string; onClose: () => void;
}) {
  const { serviceIntervalsByVehicle, addServiceInterval, updateServiceInterval, deleteServiceInterval, fetchServiceIntervals } = useVehicleStore();
  const intervals = serviceIntervalsByVehicle[vehicleId] ?? [];
  const [newName, setNewName] = useState('');
  const [newMiles, setNewMiles] = useState('');
  const [newMonths, setNewMonths] = useState('');
  const [newLastDate, setNewLastDate] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible && serviceIntervalsByVehicle[vehicleId] === undefined) {
      fetchServiceIntervals(vehicleId);
    }
  }, [visible]);

  async function handleAdd() {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      await addServiceInterval(vehicleId, propertyId, {
        name: newName.trim(),
        intervalMiles: newMiles ? parseInt(newMiles) : undefined,
        intervalMonths: newMonths ? parseInt(newMonths) : undefined,
        lastServiceDate: newLastDate || undefined,
      });
      setNewName(''); setNewMiles(''); setNewMonths(''); setNewLastDate('');
    } finally { setSaving(false); }
  }

  return (
    <ModalShell visible={visible} title="Service Intervals" onSave={onClose} onClose={onClose} saving={false}>
      {intervals.map((iv) => {
        const e = iv as any;
        return (
          <View key={iv.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary }}>{iv.name}</Text>
              <Text style={{ fontSize: 11, color: Colors.textSecondary }}>
                {e.interval_miles ? `Every ${e.interval_miles.toLocaleString()} mi` : ''}
                {e.interval_miles && e.interval_months ? ' · ' : ''}
                {e.interval_months ? `Every ${e.interval_months} mo` : ''}
              </Text>
            </View>
            <TouchableOpacity onPress={() => deleteServiceInterval(iv.id, vehicleId)}>
              <Ionicons name="trash-outline" size={16} color={Colors.danger} />
            </TouchableOpacity>
          </View>
        );
      })}
      <View style={{ marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: Colors.border }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 10 }}>Add Interval</Text>
        <FF label="Name *" value={newName} onChange={setNewName} placeholder="Tire rotation" />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><FF label="Every X miles" value={newMiles} onChange={setNewMiles} placeholder="5000" keyboard="numeric" /></View>
          <View style={{ flex: 1 }}><FF label="Every X months" value={newMonths} onChange={setNewMonths} placeholder="6" keyboard="numeric" /></View>
        </View>
        <DF label="Last Service Date" value={newLastDate} onChange={setNewLastDate} />
        <TouchableOpacity
          onPress={handleAdd}
          disabled={saving}
          style={{ backgroundColor: Colors.success, padding: 12, borderRadius: 8, alignItems: 'center' }}
        >
          <Text style={{ color: Colors.white, fontWeight: '700' }}>+ Add Interval</Text>
        </TouchableOpacity>
      </View>
    </ModalShell>
  );
}

// ─── Repair Modal ─────────────────────────────────────────────────────────────

export function RepairModal({
  visible, vehicleId, propertyId, onClose,
}: {
  visible: boolean; vehicleId: string; propertyId: string; onClose: () => void;
}) {
  const { addVehicleRepair } = useVehicleStore();
  const [desc, setDesc] = useState('');
  const [type, setType] = useState('Repair');
  const [date, setDate] = useState('');
  const [shop, setShop] = useState('');
  const [odometer, setOdometer] = useState('');
  const [cost, setCost] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) { setDesc(''); setType('Repair'); setDate(''); setShop(''); setOdometer(''); setCost(''); setNotes(''); }
  }, [visible]);

  async function handleSave() {
    if (!desc.trim()) return;
    setSaving(true);
    try {
      await addVehicleRepair(vehicleId, propertyId, {
        description: desc.trim(), repairType: type, repairDate: date || undefined,
        shop: shop.trim(),
        odometer: odometer ? parseInt(odometer) : undefined,
        cost: cost ? parseFloat(cost) : undefined,
        notes: notes.trim(),
      });
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <ModalShell visible={visible} title="Log Repair" onSave={handleSave} onClose={onClose} saving={saving}>
      <FF label="Description *" value={desc} onChange={setDesc} placeholder="Replace front brake pads" />
      <SF label="Type" value={type} onChange={setType} options={['Repair', 'Service', 'Improvement']} />
      <DF label="Date" value={date} onChange={setDate} />
      <FF label="Shop / Vendor" value={shop} onChange={setShop} placeholder="Coleman PS" />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><FF label="Odometer (mi)" value={odometer} onChange={setOdometer} placeholder="36000" keyboard="numeric" /></View>
        <View style={{ flex: 1 }}><FF label="Cost ($)" value={cost} onChange={setCost} placeholder="0.00" keyboard="decimal-pad" /></View>
      </View>
      <FF label="Notes" value={notes} onChange={setNotes} multiline />
    </ModalShell>
  );
}

// ─── Inspection Modal ─────────────────────────────────────────────────────────

export function InspectionModal({
  visible, vehicleId, propertyId, existing, onClose,
}: {
  visible: boolean; vehicleId: string; propertyId: string;
  existing?: VehicleInspection | null; onClose: () => void;
}) {
  const { saveInspection } = useVehicleStore();
  const [inspType, setInspType] = useState('');
  const [date, setDate] = useState('');
  const [result, setResult] = useState('Pass');
  const [station, setStation] = useState('');
  const [sticker, setSticker] = useState('');
  const [fee, setFee] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      const e = existing as any;
      setInspType(e?.inspection_type ?? existing?.inspectionType ?? '');
      setDate(e?.inspection_date ?? existing?.inspectionDate ?? '');
      setResult(e?.result ?? existing?.result ?? 'Pass');
      setStation(e?.station ?? '');
      setSticker(e?.sticker_expiry ?? existing?.stickerExpiry ?? '');
      setFee(e?.fee != null ? String(e.fee) : existing?.fee != null ? String(existing.fee) : '');
      setNotes(e?.notes ?? '');
    }
  }, [visible, existing]);

  async function handleSave() {
    setSaving(true);
    try {
      await saveInspection(vehicleId, propertyId, {
        inspectionType: inspType, inspectionDate: date || undefined,
        result, station, stickerExpiry: sticker || undefined,
        fee: fee ? parseFloat(fee) : undefined, notes,
      }, existing?.id);
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <ModalShell visible={visible} title={existing ? 'Edit Inspection' : 'Add Inspection'} onSave={handleSave} onClose={onClose} saving={saving}>
      <FF label="Inspection Type" value={inspType} onChange={setInspType} placeholder="VA Safety + Emissions" />
      <DF label="Inspection Date" value={date} onChange={setDate} />
      <SF label="Result" value={result} onChange={setResult} options={['Pass', 'Fail']} />
      <FF label="Station" value={station} onChange={setStation} placeholder="Meineke #1203" />
      <DF label="Sticker Expiry" value={sticker} onChange={setSticker} />
      <FF label="Fee ($)" value={fee} onChange={setFee} placeholder="20" keyboard="decimal-pad" />
      <FF label="Notes" value={notes} onChange={setNotes} multiline />
    </ModalShell>
  );
}

// ─── Fuel Log Modal ───────────────────────────────────────────────────────────

export function FuelLogModal({
  visible, vehicleId, propertyId, prevOdometer, onClose,
}: {
  visible: boolean; vehicleId: string; propertyId: string;
  prevOdometer?: number; onClose: () => void;
}) {
  const { addFuelLog } = useVehicleStore();
  const [date, setDate] = useState('');
  const [gallons, setGallons] = useState('');
  const [cost, setCost] = useState('');
  const [odometer, setOdometer] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) { setDate(''); setGallons(''); setCost(''); setOdometer(''); setNotes(''); }
  }, [visible]);

  function computedMpg(): number | undefined {
    const g = parseFloat(gallons);
    const odo = parseInt(odometer);
    if (!g || !odo || !prevOdometer || odo <= prevOdometer) return undefined;
    return parseFloat(((odo - prevOdometer) / g).toFixed(2));
  }

  async function handleSave() {
    if (!date) return;
    setSaving(true);
    try {
      await addFuelLog(vehicleId, propertyId, {
        fillDate: date,
        gallons: gallons ? parseFloat(gallons) : undefined,
        cost: cost ? parseFloat(cost) : undefined,
        odometer: odometer ? parseInt(odometer) : undefined,
        mpg: computedMpg(),
        notes: notes.trim(),
      });
      onClose();
    } finally { setSaving(false); }
  }

  const mpg = computedMpg();

  return (
    <ModalShell visible={visible} title="Log Fill-up" onSave={handleSave} onClose={onClose} saving={saving}>
      <DF label="Date *" value={date} onChange={setDate} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><FF label="Gallons" value={gallons} onChange={setGallons} placeholder="12.5" keyboard="decimal-pad" /></View>
        <View style={{ flex: 1 }}><FF label="Total Cost ($)" value={cost} onChange={setCost} placeholder="48.00" keyboard="decimal-pad" /></View>
      </View>
      <FF label="Odometer (mi)" value={odometer} onChange={setOdometer} placeholder="36800" keyboard="numeric" />
      {mpg != null && (
        <View style={{ backgroundColor: Colors.successBg, padding: 12, borderRadius: 8, marginBottom: 14 }}>
          <Text style={{ fontSize: 13, color: Colors.success, fontWeight: '600' }}>Calculated MPG: {mpg.toFixed(1)}</Text>
        </View>
      )}
      <FF label="Notes" value={notes} onChange={setNotes} multiline />
    </ModalShell>
  );
}

// ─── Emergency Contacts Modal ─────────────────────────────────────────────────

export function EmergencyContactsModal({
  visible, vehicleId, propertyId, onClose,
}: {
  visible: boolean; vehicleId: string; propertyId: string; onClose: () => void;
}) {
  const { emergencyContactsByVehicle, addEmergencyContact, deleteEmergencyContact, fetchEmergencyContacts } = useVehicleStore();
  const contacts = emergencyContactsByVehicle[vehicleId] ?? [];
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible && emergencyContactsByVehicle[vehicleId] === undefined) {
      fetchEmergencyContacts(vehicleId);
    }
  }, [visible]);

  async function handleAdd() {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await addEmergencyContact(vehicleId, propertyId, { name: name.trim(), phone: phone.trim(), role: role.trim() });
      setName(''); setPhone(''); setRole('');
    } finally { setSaving(false); }
  }

  return (
    <ModalShell visible={visible} title="Emergency / Roadside" onSave={onClose} onClose={onClose}>
      {contacts.map((c) => {
        const e = c as any;
        return (
          <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary }}>{c.name}</Text>
              <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{e.role ?? c.role} · {e.phone ?? c.phone}</Text>
            </View>
            <TouchableOpacity onPress={() => deleteEmergencyContact(c.id, vehicleId)}>
              <Ionicons name="trash-outline" size={16} color={Colors.danger} />
            </TouchableOpacity>
          </View>
        );
      })}
      <View style={{ marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: Colors.border }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 10 }}>Add Contact</Text>
        <FF label="Name *" value={name} onChange={setName} placeholder="GEICO Roadside" />
        <FF label="Phone" value={phone} onChange={setPhone} placeholder="1-800-424-3426" keyboard="phone-pad" />
        <FF label="Role / Type" value={role} onChange={setRole} placeholder="Roadside Assistance" />
        <TouchableOpacity
          onPress={handleAdd}
          disabled={saving}
          style={{ backgroundColor: Colors.success, padding: 12, borderRadius: 8, alignItems: 'center' }}
        >
          <Text style={{ color: Colors.white, fontWeight: '700' }}>+ Add Contact</Text>
        </TouchableOpacity>
      </View>
    </ModalShell>
  );
}
