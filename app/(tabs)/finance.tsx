import { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, Modal, TextInput, ScrollView,
  useWindowDimensions, Linking, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { usePropertyStore, useVendorStore } from '../../stores';
import TwoColumnLayout from '../../components/layouts/TwoColumnLayout';

// ─── Types ────────────────────────────────────────────────────────────────────
type Mortgage = {
  id: string; lender: string; loanAmount: number; apr: number; term: string;
  monthly: number; remaining: number; payoffDate: string; status: string;
  notes: string; autopay: boolean;
};
type HOAFee = {
  id: string; feeName: string; payee: string; frequency: string;
  lastPaid: string; nextDue: string; amount: number; avgMonthly: number;
  status: string; paymentMethod: string; notes: string;
};
type PropertyTax = {
  id: string; jurisdiction: string; taxYear: number; assessmentDate: string;
  amountDue: number; dueDate: string; status: string; paymentMethod: string;
  confirmation: string | null;
};
type Insurance = {
  id: string; type: string; icon: string; active: boolean;
  provider?: string; policyNum?: string; deductible?: number;
  annual?: number; monthly?: number; startDate?: string;
  renewalDate?: string; notes?: string; description?: string;
};

// ─── Initial data ─────────────────────────────────────────────────────────────
const INIT_MORTGAGES: Mortgage[] = [
  {
    id: 'm1', lender: 'Wells Fargo', loanAmount: 385000, apr: 3.25, term: '30 yr',
    monthly: 1450, remaining: 342800, payoffDate: '2052-03-01',
    status: 'Active', notes: 'Auto-pay setup', autopay: true,
  },
];
const INIT_HOA: HOAFee[] = [
  {
    id: 'h1', feeName: 'HOA Fee', payee: 'Broadlands HOA', frequency: 'Quarterly',
    lastPaid: '2026-03-05', nextDue: '2026-06-05', amount: 250, avgMonthly: 83,
    status: 'Due soon', paymentMethod: 'Online portal', notes: 'broadlandshoanova.com',
  },
];
const INIT_TAX: PropertyTax[] = [
  {
    id: 'pt1', jurisdiction: 'Loudoun County', taxYear: 2026,
    assessmentDate: '2026-01-01', amountDue: 4200,
    dueDate: '2026-10-05', status: 'Upcoming', paymentMethod: 'Online / check', confirmation: null,
  },
];
const INIT_INSURANCE: Insurance[] = [
  {
    id: 'i1', type: 'Homeowners', icon: '🏠', active: true,
    provider: 'State Farm', policyNum: 'HO-4829-3341',
    deductible: 2500, annual: 1200, monthly: 100,
    startDate: '2022-09-01', renewalDate: '2026-09-01',
    notes: 'Agent: Mike 703-555-0199',
  },
  { id: 'i2', type: 'Flood', icon: '🌊', active: false, description: 'Covers flood damage not included in standard homeowners policy.' },
  { id: 'i3', type: 'Earthquake', icon: '⚡', active: false, description: 'Covers structural damage from seismic events.' },
  { id: 'i4', type: 'Windstorm / Hurricane', icon: '🌀', active: false, description: 'Required in some coastal areas. Separate from homeowners.' },
  { id: 'i5', type: 'Umbrella Liability', icon: '☂️', active: false, description: 'Extra liability coverage above home & auto limits.' },
];
const ADDITIONAL_FINANCING = [
  { id: 'af1', type: 'Mortgage Insurance', sub: 'PMI / MIP', icon: '🔒', description: 'Required when down payment is less than 20%. Auto-cancels at 80% LTV.' },
  { id: 'af2', type: 'Home Equity Loan', sub: 'Fixed lump sum', icon: '🏛️', description: 'Fixed-rate lump sum borrowed against your home equity.' },
  { id: 'af3', type: 'HELOC', sub: 'Revolving credit line', icon: '💳', description: 'Flexible revolving credit line based on home equity.' },
  { id: 'af4', type: 'Second Mortgage', sub: 'Subordinate loan', icon: '📋', description: 'A separate loan secured by your primary mortgage.' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getDays(iso?: string | null): number | null {
  if (!iso) return null;
  return Math.ceil((new Date(iso + 'T12:00:00').getTime() - Date.now()) / 86400000);
}
function fmtDate(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
}
function fmtShort(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
}
function fmtMoney(n?: number | null): string {
  if (n == null) return '—';
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

// ─── Badge ────────────────────────────────────────────────────────────────────
type BT = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
function Bdg({ label, type = 'neutral' }: { label: string; type?: BT }) {
  const bg = type === 'success' ? Colors.successBg : type === 'warning' ? Colors.warningBg
    : type === 'danger' ? Colors.dangerBg : type === 'info' ? Colors.accentBlueBg : Colors.border;
  const clr = type === 'success' ? Colors.success : type === 'warning' ? Colors.warning
    : type === 'danger' ? Colors.danger : type === 'info' ? Colors.accentBlue : Colors.textSecondary;
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 }}>
      <Text style={{ fontSize: 11, fontWeight: '600', color: clr }}>{label}</Text>
    </View>
  );
}

// ─── Info card + row ──────────────────────────────────────────────────────────
function InfoCard({ title, onAdd, children }: {
  title: string; onAdd?: () => void; children: React.ReactNode;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 9, backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
        <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 }}>{title}</Text>
        {onAdd && (
          <TouchableOpacity onPress={onAdd}>
            <Text style={{ fontSize: 12, color: Colors.success, fontWeight: '600' }}>+ Add</Text>
          </TouchableOpacity>
        )}
      </View>
      <View style={{ padding: 12 }}>{children}</View>
    </View>
  );
}

function IR({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <View style={{ flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
      <Text style={{ flex: 1, fontSize: 12, color: Colors.textSecondary }}>{label}</Text>
      <Text style={{ flex: 1.5, fontSize: 12, color: valueColor ?? Colors.textPrimary, fontWeight: '500', textAlign: 'right' }}>{value}</Text>
    </View>
  );
}

function EmptyState({ msg }: { msg: string }) {
  return <Text style={{ fontSize: 12, color: Colors.textMuted, paddingVertical: 8 }}>{msg}</Text>;
}

// ─── Expandable Row Shell (identical pattern to vehicles.tsx) ─────────────────
function VRow({
  id, expandedId, onToggle, iconName, iconBg, iconColor,
  title, subtitle, detail, amount, badge, isWeb, children,
}: {
  id: string; expandedId: string | null; onToggle: (id: string | null) => void;
  iconName: any; iconBg: string; iconColor: string;
  title: string; subtitle: string; detail?: string;
  amount?: string; badge: React.ReactNode; isWeb: boolean;
  children: React.ReactNode;
}) {
  const open = expandedId === id;
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: Colors.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: open ? Colors.successBg : Colors.card }}>
        <View style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: iconBg, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
          <Ionicons name={iconName} size={17} color={iconColor} />
        </View>
        <View style={{ flex: isWeb ? 1.8 : 2 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.textPrimary }}>{title}</Text>
          <Text style={{ fontSize: 11, color: Colors.textSecondary, marginTop: 1 }} numberOfLines={1}>{subtitle}</Text>
        </View>
        {isWeb && detail != null && (
          <Text style={{ flex: 1.5, fontSize: 12, color: Colors.textSecondary }} numberOfLines={1}>{detail}</Text>
        )}
        {amount != null && (
          <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.textPrimary, minWidth: 72, textAlign: 'right', marginHorizontal: 8 }}>{amount}</Text>
        )}
        <View style={{ minWidth: 80, alignItems: 'flex-end' }}>{badge}</View>
        <TouchableOpacity onPress={() => onToggle(open ? null : id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.textSecondary} style={{ marginLeft: 4 }} />
        </TouchableOpacity>
      </View>
      {open && (
        <View style={{ backgroundColor: Colors.background, padding: 12 }}>
          {children}
        </View>
      )}
    </View>
  );
}

// ─── Card grid helper ─────────────────────────────────────────────────────────
function CardGrid({ isWeb, children }: { isWeb: boolean; children: React.ReactNode[] }) {
  if (isWeb) {
    return (
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
        {children.map((c, i) => <View key={i} style={{ flex: 1 }}>{c}</View>)}
      </View>
    );
  }
  return <View style={{ gap: 8 }}>{children.map((c, i) => <View key={i}>{c}</View>)}</View>;
}

// ─── Action Button Strip ──────────────────────────────────────────────────────
function ActionStrip({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>{children}</View>;
}
function ActBtn({ label, primary, onPress }: { label: string; primary?: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8,
        backgroundColor: primary ? Colors.success : Colors.card,
        borderWidth: primary ? 0 : 1, borderColor: Colors.border,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', color: primary ? Colors.white : Colors.textPrimary }}>{label}</Text>
    </TouchableOpacity>
  );
}

// ─── Group Header ──────────────────────────────────────────────────────────────
function GroupHeader({ label, badge, cols, isWeb, onAdd }: {
  label: string; badge?: string; cols?: string[]; isWeb: boolean; onAdd?: () => void;
}) {
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
        <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {badge && <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary }}>{badge}</Text>}
          {onAdd && (
            <TouchableOpacity onPress={onAdd}>
              <Text style={{ fontSize: 12, color: Colors.success, fontWeight: '600' }}>+ Add</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
      {isWeb && cols && (
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 6, backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
          {cols.map((c, i) => (
            <Text key={i} style={{
              flex: i === 0 ? 1.8 : i === 1 ? 1.5 : 1,
              fontSize: 10, fontWeight: '700', color: Colors.textMuted,
              textTransform: 'uppercase', letterSpacing: 0.5,
              textAlign: i > 1 ? 'right' : 'left',
            }}>{c}</Text>
          ))}
          <View style={{ width: 100 }} />
        </View>
      )}
    </View>
  );
}

// ─── Section: MORTGAGE ────────────────────────────────────────────────────────
function MortgageSection({ mortgage, isWeb, onEdit, onLogPayment }: {
  mortgage: Mortgage | null; isWeb: boolean; onEdit: () => void; onLogPayment: () => void;
}) {
  const cards = [
    <InfoCard key="loan" title="Loan Details">
      {!mortgage ? <EmptyState msg="No mortgage added. Tap Edit to add." /> : <>
        <IR label="Lender" value={mortgage.lender} />
        <IR label="Loan Amount" value={fmtMoney(mortgage.loanAmount)} />
        <IR label="APR" value={`${mortgage.apr}%`} />
        <IR label="Term" value={mortgage.term} />
        <IR label="Monthly Payment" value={fmtMoney(mortgage.monthly)} />
        <IR label="Remaining Balance" value={fmtMoney(mortgage.remaining)} valueColor={Colors.danger} />
        <IR label="Payoff Date" value={fmtDate(mortgage.payoffDate)} />
        <IR label="Auto-pay" value={mortgage.autopay ? 'Yes' : 'No'} />
        {mortgage.notes ? <IR label="Notes" value={mortgage.notes} /> : null}
      </>}
    </InfoCard>,
    <InfoCard key="history" title="Payment History" onAdd={onLogPayment}>
      <EmptyState msg="No payments logged yet." />
    </InfoCard>,
    <InfoCard key="docs" title="Documents">
      <EmptyState msg="No documents uploaded." />
    </InfoCard>,
  ];
  return (
    <>
      <ActionStrip>
        <ActBtn label="Edit" onPress={onEdit} />
        <ActBtn label="+ Log payment" primary onPress={onLogPayment} />
      </ActionStrip>
      <CardGrid isWeb={isWeb}>{cards}</CardGrid>
    </>
  );
}

// ─── Section: HOA ─────────────────────────────────────────────────────────────
function HOASection({ hoa, isWeb, onEdit, onLogPayment }: {
  hoa: HOAFee | null; isWeb: boolean; onEdit: () => void; onLogPayment: () => void;
}) {
  const cards = [
    <InfoCard key="details" title="Fee Details">
      {!hoa ? <EmptyState msg="No HOA fee added. Tap Edit to add." /> : <>
        <IR label="Fee Name" value={hoa.feeName} />
        <IR label="Payee" value={hoa.payee} />
        <IR label="Frequency" value={hoa.frequency} />
        <IR label="Amount" value={fmtMoney(hoa.amount)} />
        <IR label="Monthly Avg" value={fmtMoney(hoa.avgMonthly)} />
        <IR label="Last Paid" value={fmtDate(hoa.lastPaid)} />
        <IR label="Next Due" value={fmtDate(hoa.nextDue)} />
        <IR label="Payment Method" value={hoa.paymentMethod} />
        {hoa.notes ? <IR label="Notes" value={hoa.notes} /> : null}
      </>}
    </InfoCard>,
    <InfoCard key="history" title="Payment History" onAdd={onLogPayment}>
      <EmptyState msg="No payments logged yet." />
    </InfoCard>,
    <InfoCard key="docs" title="Documents">
      <EmptyState msg="No documents uploaded." />
    </InfoCard>,
  ];
  return (
    <>
      <ActionStrip>
        <ActBtn label="Edit" onPress={onEdit} />
        <ActBtn label="+ Log payment" primary onPress={onLogPayment} />
      </ActionStrip>
      <CardGrid isWeb={isWeb}>{cards}</CardGrid>
    </>
  );
}

// ─── Section: PROPERTY TAX ────────────────────────────────────────────────────
function PropertyTaxSection({ tax, isWeb, onEdit, onLogPayment }: {
  tax: PropertyTax | null; isWeb: boolean; onEdit: () => void; onLogPayment: () => void;
}) {
  const cards = [
    <InfoCard key="details" title="Tax Details">
      {!tax ? <EmptyState msg="No tax record added. Tap Edit to add." /> : <>
        <IR label="Jurisdiction" value={tax.jurisdiction} />
        <IR label="Tax Year" value={String(tax.taxYear)} />
        <IR label="Assessment Date" value={fmtDate(tax.assessmentDate)} />
        <IR label="Amount Due" value={fmtMoney(tax.amountDue)} valueColor={Colors.danger} />
        <IR label="Due Date" value={fmtDate(tax.dueDate)} />
        <IR label="Status" value={tax.status} />
        <IR label="Payment Method" value={tax.paymentMethod} />
        <IR label="Confirmation #" value={tax.confirmation ?? '—'} />
      </>}
    </InfoCard>,
    <InfoCard key="history" title="Payment History" onAdd={onLogPayment}>
      <EmptyState msg="No payments logged yet." />
    </InfoCard>,
    <InfoCard key="docs" title="Documents">
      <EmptyState msg="No documents uploaded." />
    </InfoCard>,
  ];
  return (
    <>
      <ActionStrip>
        <ActBtn label="Edit" onPress={onEdit} />
        <ActBtn label="+ Log payment" primary onPress={onLogPayment} />
      </ActionStrip>
      <CardGrid isWeb={isWeb}>{cards}</CardGrid>
    </>
  );
}

// ─── Section: INSURANCE DETAIL ────────────────────────────────────────────────
function InsuranceDetailSection({ ins, isWeb, onEdit }: {
  ins: Insurance; isWeb: boolean; onEdit: () => void;
}) {
  const cards = [
    <InfoCard key="policy" title="Policy Details">
      {!ins.active ? <EmptyState msg={ins.description ?? 'Not added. Tap to add this coverage.'} /> : <>
        <IR label="Provider" value={ins.provider ?? '—'} />
        <IR label="Policy #" value={ins.policyNum ?? '—'} />
        <IR label="Deductible" value={fmtMoney(ins.deductible)} valueColor={Colors.danger} />
        <IR label="Annual Premium" value={fmtMoney(ins.annual)} />
        <IR label="Monthly" value={fmtMoney(ins.monthly)} />
        <IR label="Start Date" value={fmtDate(ins.startDate)} />
        <IR label="Renewal Date" value={fmtDate(ins.renewalDate)} />
        {ins.notes ? <IR label="Notes" value={ins.notes} /> : null}
      </>}
    </InfoCard>,
    <InfoCard key="claims" title="Claims History">
      <EmptyState msg="No claims filed." />
    </InfoCard>,
    <InfoCard key="docs" title="Documents">
      <EmptyState msg="No documents uploaded." />
    </InfoCard>,
  ];
  return (
    <>
      <ActionStrip>
        <ActBtn label={ins.active ? 'Edit' : '+ Add policy'} primary={!ins.active} onPress={onEdit} />
      </ActionStrip>
      <CardGrid isWeb={isWeb}>{cards}</CardGrid>
    </>
  );
}

// ─── Modal helpers ────────────────────────────────────────────────────────────
function ModalHeader({ title, onSave, onClose }: { title: string; onSave: () => void; onClose: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
      <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>{title}</Text>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <TouchableOpacity onPress={onSave} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, backgroundColor: Colors.success }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.white }}>Save</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onClose} style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="close" size={16} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function Field({ label, value, onChange, keyboardType, placeholder }: {
  label: string; value: string; onChange: (t: string) => void;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad'; placeholder?: string;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 6 }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder ?? label}
        keyboardType={keyboardType ?? 'default'}
        placeholderTextColor={Colors.textMuted}
        style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.card }}
      />
    </View>
  );
}

// ─── Mortgage Modal ───────────────────────────────────────────────────────────
function MortgageModal({ visible, mortgage, onSave, onClose }: {
  visible: boolean; mortgage: Mortgage | null; onSave: (m: Mortgage) => void; onClose: () => void;
}) {
  const [lender, setLender] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [apr, setApr] = useState('');
  const [term, setTerm] = useState('');
  const [monthly, setMonthly] = useState('');
  const [remaining, setRemaining] = useState('');
  const [payoffDate, setPayoffDate] = useState('');
  const [notes, setNotes] = useState('');
  const [autopay, setAutopay] = useState(false);

  useEffect(() => {
    if (visible) {
      setLender(mortgage?.lender ?? '');
      setLoanAmount(mortgage ? String(mortgage.loanAmount) : '');
      setApr(mortgage ? String(mortgage.apr) : '');
      setTerm(mortgage?.term ?? '');
      setMonthly(mortgage ? String(mortgage.monthly) : '');
      setRemaining(mortgage ? String(mortgage.remaining) : '');
      setPayoffDate(mortgage?.payoffDate ?? '');
      setNotes(mortgage?.notes ?? '');
      setAutopay(mortgage?.autopay ?? false);
    }
  }, [visible]);

  function handleSave() {
    onSave({
      id: mortgage?.id ?? `m${Date.now()}`,
      lender, loanAmount: parseFloat(loanAmount) || 0,
      apr: parseFloat(apr) || 0, term,
      monthly: parseFloat(monthly) || 0,
      remaining: parseFloat(remaining) || 0,
      payoffDate, status: 'Active', notes, autopay,
    });
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: Colors.overlay, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '85%', overflow: 'hidden' }}>
          <ModalHeader title={mortgage ? 'Edit Mortgage' : 'Add Mortgage'} onSave={handleSave} onClose={onClose} />
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <Field label="Lender" value={lender} onChange={setLender} />
            <Field label="Loan Amount" value={loanAmount} onChange={setLoanAmount} keyboardType="decimal-pad" />
            <Field label="APR (%)" value={apr} onChange={setApr} keyboardType="decimal-pad" />
            <Field label="Term (e.g. 30 yr)" value={term} onChange={setTerm} />
            <Field label="Monthly Payment" value={monthly} onChange={setMonthly} keyboardType="decimal-pad" />
            <Field label="Remaining Balance" value={remaining} onChange={setRemaining} keyboardType="decimal-pad" />
            <Field label="Payoff Date (YYYY-MM-DD)" value={payoffDate} onChange={setPayoffDate} />
            <Field label="Notes" value={notes} onChange={setNotes} />
            <TouchableOpacity onPress={() => setAutopay(!autopay)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <View style={{ width: 20, height: 20, borderRadius: 4, borderWidth: 1, borderColor: autopay ? Colors.success : Colors.border, backgroundColor: autopay ? Colors.success : Colors.card, alignItems: 'center', justifyContent: 'center' }}>
                {autopay && <Ionicons name="checkmark" size={13} color={Colors.white} />}
              </View>
              <Text style={{ fontSize: 14, color: Colors.textPrimary }}>Auto-pay enabled</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ─── HOA Modal ────────────────────────────────────────────────────────────────
function HOAModal({ visible, hoa, onSave, onClose }: {
  visible: boolean; hoa: HOAFee | null; onSave: (h: HOAFee) => void; onClose: () => void;
}) {
  const [feeName, setFeeName] = useState('');
  const [payee, setPayee] = useState('');
  const [frequency, setFrequency] = useState('');
  const [amount, setAmount] = useState('');
  const [avgMonthly, setAvgMonthly] = useState('');
  const [lastPaid, setLastPaid] = useState('');
  const [nextDue, setNextDue] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (visible) {
      setFeeName(hoa?.feeName ?? ''); setPayee(hoa?.payee ?? ''); setFrequency(hoa?.frequency ?? '');
      setAmount(hoa ? String(hoa.amount) : ''); setAvgMonthly(hoa ? String(hoa.avgMonthly) : '');
      setLastPaid(hoa?.lastPaid ?? ''); setNextDue(hoa?.nextDue ?? '');
      setPaymentMethod(hoa?.paymentMethod ?? ''); setNotes(hoa?.notes ?? '');
    }
  }, [visible]);

  function handleSave() {
    const days = getDays(nextDue);
    const status = days == null ? 'Upcoming' : days < 0 ? 'Overdue' : days <= 7 ? 'Due soon' : 'Upcoming';
    onSave({
      id: hoa?.id ?? `h${Date.now()}`,
      feeName, payee, frequency,
      amount: parseFloat(amount) || 0,
      avgMonthly: parseFloat(avgMonthly) || 0,
      lastPaid, nextDue, status, paymentMethod, notes,
    });
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: Colors.overlay, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '85%', overflow: 'hidden' }}>
          <ModalHeader title={hoa ? 'Edit HOA Fee' : 'Add HOA Fee'} onSave={handleSave} onClose={onClose} />
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <Field label="Fee Name" value={feeName} onChange={setFeeName} />
            <Field label="Payee" value={payee} onChange={setPayee} />
            <Field label="Frequency" value={frequency} onChange={setFrequency} placeholder="Monthly / Quarterly / Annually" />
            <Field label="Amount" value={amount} onChange={setAmount} keyboardType="decimal-pad" />
            <Field label="Monthly Average" value={avgMonthly} onChange={setAvgMonthly} keyboardType="decimal-pad" />
            <Field label="Last Paid (YYYY-MM-DD)" value={lastPaid} onChange={setLastPaid} />
            <Field label="Next Due (YYYY-MM-DD)" value={nextDue} onChange={setNextDue} />
            <Field label="Payment Method" value={paymentMethod} onChange={setPaymentMethod} />
            <Field label="Notes" value={notes} onChange={setNotes} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ─── Property Tax Modal ───────────────────────────────────────────────────────
function PropertyTaxModal({ visible, tax, onSave, onClose }: {
  visible: boolean; tax: PropertyTax | null; onSave: (t: PropertyTax) => void; onClose: () => void;
}) {
  const [jurisdiction, setJurisdiction] = useState('');
  const [taxYear, setTaxYear] = useState('');
  const [assessmentDate, setAssessmentDate] = useState('');
  const [amountDue, setAmountDue] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [confirmation, setConfirmation] = useState('');

  useEffect(() => {
    if (visible) {
      setJurisdiction(tax?.jurisdiction ?? ''); setTaxYear(tax ? String(tax.taxYear) : '');
      setAssessmentDate(tax?.assessmentDate ?? ''); setAmountDue(tax ? String(tax.amountDue) : '');
      setDueDate(tax?.dueDate ?? ''); setPaymentMethod(tax?.paymentMethod ?? '');
      setConfirmation(tax?.confirmation ?? '');
    }
  }, [visible]);

  function handleSave() {
    const days = getDays(dueDate);
    const status = days == null ? 'Upcoming' : days < 0 ? 'Overdue' : days <= 90 ? 'Due soon' : 'Upcoming';
    onSave({
      id: tax?.id ?? `pt${Date.now()}`,
      jurisdiction, taxYear: parseInt(taxYear) || new Date().getFullYear(),
      assessmentDate, amountDue: parseFloat(amountDue) || 0,
      dueDate, status, paymentMethod,
      confirmation: confirmation || null,
    });
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: Colors.overlay, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '85%', overflow: 'hidden' }}>
          <ModalHeader title={tax ? 'Edit Property Tax' : 'Add Property Tax'} onSave={handleSave} onClose={onClose} />
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <Field label="Jurisdiction" value={jurisdiction} onChange={setJurisdiction} />
            <Field label="Tax Year" value={taxYear} onChange={setTaxYear} keyboardType="numeric" />
            <Field label="Assessment Date (YYYY-MM-DD)" value={assessmentDate} onChange={setAssessmentDate} />
            <Field label="Amount Due" value={amountDue} onChange={setAmountDue} keyboardType="decimal-pad" />
            <Field label="Due Date (YYYY-MM-DD)" value={dueDate} onChange={setDueDate} />
            <Field label="Payment Method" value={paymentMethod} onChange={setPaymentMethod} />
            <Field label="Confirmation #" value={confirmation} onChange={setConfirmation} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ─── Insurance Modal ──────────────────────────────────────────────────────────
function InsuranceModal({ visible, ins, onSave, onClose }: {
  visible: boolean; ins: Insurance | null; onSave: (i: Insurance) => void; onClose: () => void;
}) {
  const [provider, setProvider] = useState('');
  const [policyNum, setPolicyNum] = useState('');
  const [deductible, setDeductible] = useState('');
  const [annual, setAnnual] = useState('');
  const [monthly, setMonthly] = useState('');
  const [startDate, setStartDate] = useState('');
  const [renewalDate, setRenewalDate] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (visible && ins) {
      setProvider(ins.provider ?? ''); setPolicyNum(ins.policyNum ?? '');
      setDeductible(ins.deductible != null ? String(ins.deductible) : '');
      setAnnual(ins.annual != null ? String(ins.annual) : '');
      setMonthly(ins.monthly != null ? String(ins.monthly) : '');
      setStartDate(ins.startDate ?? ''); setRenewalDate(ins.renewalDate ?? '');
      setNotes(ins.notes ?? '');
    }
  }, [visible, ins?.id]);

  function handleSave() {
    if (!ins) return;
    onSave({
      ...ins, active: true,
      provider, policyNum,
      deductible: parseFloat(deductible) || undefined,
      annual: parseFloat(annual) || undefined,
      monthly: parseFloat(monthly) || undefined,
      startDate, renewalDate, notes,
    });
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: Colors.overlay, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '85%', overflow: 'hidden' }}>
          <ModalHeader
            title={ins?.active ? `Edit ${ins?.type} Insurance` : `Add ${ins?.type} Insurance`}
            onSave={handleSave}
            onClose={onClose}
          />
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <Field label="Provider" value={provider} onChange={setProvider} />
            <Field label="Policy Number" value={policyNum} onChange={setPolicyNum} />
            <Field label="Deductible" value={deductible} onChange={setDeductible} keyboardType="decimal-pad" />
            <Field label="Annual Premium" value={annual} onChange={setAnnual} keyboardType="decimal-pad" />
            <Field label="Monthly" value={monthly} onChange={setMonthly} keyboardType="decimal-pad" />
            <Field label="Start Date (YYYY-MM-DD)" value={startDate} onChange={setStartDate} />
            <Field label="Renewal Date (YYYY-MM-DD)" value={renewalDate} onChange={setRenewalDate} />
            <Field label="Notes" value={notes} onChange={setNotes} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
type ActiveModal = 'mortgage' | 'hoa' | 'tax' | null;

export default function FinanceTab() {
  const { width } = useWindowDimensions();
  const isWeb = width >= 768;
  const { selectedPropertyId } = usePropertyStore();
  const { vendors, fetchVendors } = useVendorStore();

  const [mortgages, setMortgages] = useState(INIT_MORTGAGES);
  const [hoaFees, setHoaFees] = useState(INIT_HOA);
  const [propertyTaxes, setPropertyTaxes] = useState(INIT_TAX);
  const [insurances, setInsurances] = useState(INIT_INSURANCE);

  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [insuranceModal, setInsuranceModal] = useState<Insurance | null>(null);

  useEffect(() => {
    if (selectedPropertyId) fetchVendors(selectedPropertyId);
  }, [selectedPropertyId]);

  function toggleSection(id: string | null) {
    setExpandedSection((cur) => (cur === id ? null : id));
  }

  // Derived values
  const mortgage = mortgages[0] ?? null;
  const hoa = hoaFees[0] ?? null;
  const tax = propertyTaxes[0] ?? null;
  const activeIns = insurances.find((i) => i.active && i.type === 'Homeowners');

  const mortgageMonthly = mortgage?.monthly ?? 0;
  const hoaMonthlyAvg = hoa?.avgMonthly ?? 0;
  const insMonthly = insurances.filter((i) => i.active && i.monthly).reduce((s, i) => s + (i.monthly ?? 0), 0);
  const totalMonthlyRecurring = mortgageMonthly + hoaMonthlyAvg + insMonthly;
  const currentMonth = new Date().getMonth();
  const ytdRecurring = totalMonthlyRecurring * (currentMonth + 1);

  const taxDueDays = getDays(tax?.dueDate);

  // Alert bar
  const alerts: { label: string; overdue: boolean }[] = [];
  if (hoa) { const d = getDays(hoa.nextDue); if (d != null && d < 0) alerts.push({ label: 'HOA Fee', overdue: true }); else if (d != null && d <= 30) alerts.push({ label: 'HOA Fee', overdue: false }); }
  if (tax) { const d = getDays(tax.dueDate); if (d != null && d < 0) alerts.push({ label: 'Property Tax', overdue: true }); else if (d != null && d <= 90) alerts.push({ label: 'Property Tax', overdue: false }); }
  if (activeIns) { const d = getDays(activeIns.renewalDate); if (d != null && d < 0) alerts.push({ label: 'Home Insurance', overdue: true }); else if (d != null && d <= 30) alerts.push({ label: 'Home Insurance', overdue: false }); }
  const hasOverdue = alerts.some((a) => a.overdue);

  // Row badges
  const mortgageBadge = !mortgage ? <Bdg label="—" /> : mortgage.autopay ? <Bdg label="Auto-pay" type="success" /> : <Bdg label="Active" type="info" />;

  const hoaDays = getDays(hoa?.nextDue);
  const hoaBadge = !hoa ? <Bdg label="—" /> :
    hoaDays == null ? <Bdg label="Current" type="success" /> :
    hoaDays < 0 ? <Bdg label="Overdue" type="danger" /> :
    hoaDays <= 7 ? <Bdg label="Due soon" type="warning" /> :
    <Bdg label="Current" type="success" />;

  const taxBadge = !tax ? <Bdg label="—" /> :
    taxDueDays == null ? <Bdg label="Upcoming" type="neutral" /> :
    taxDueDays < 0 ? <Bdg label="Overdue" type="danger" /> :
    taxDueDays <= 90 ? <Bdg label="Due soon" type="warning" /> :
    <Bdg label="Upcoming" type="neutral" />;

  const financeVendors = vendors.slice(0, 4);

  // ─── LEFT CONTENT ─────────────────────────────────────────────────────────
  const leftContent = (
    <>
      {/* ── Hero KPI Card ──────────────────────────────────────────────────── */}
      <View style={{ backgroundColor: Colors.card, borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: Colors.border }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="home" size={26} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>Home Finance</Text>
            <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
              {mortgage?.lender ?? 'No mortgage'}{tax ? ` · ${tax.jurisdiction}` : ''}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            { label: 'MONTHLY', value: fmtMoney(totalMonthlyRecurring), sub: '/mo' },
            { label: 'YTD TOTAL', value: fmtMoney(Math.floor(ytdRecurring)) },
            { label: 'PROPERTY TAX', value: fmtMoney(tax?.amountDue) },
            { label: 'INSURANCE', value: activeIns ? '✓' : '—', color: activeIns ? Colors.success : Colors.textMuted },
          ].map((stat) => (
            <View key={stat.label} style={{ flex: 1, backgroundColor: Colors.background, borderRadius: 8, padding: 10, alignItems: 'center', borderWidth: 1, borderColor: Colors.border }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: stat.color ?? Colors.textPrimary }}>
                {stat.value}
                {stat.sub ? <Text style={{ fontSize: 11, fontWeight: '400' }}> {stat.sub}</Text> : null}
              </Text>
              <Text style={{ fontSize: 9, color: Colors.textMuted, marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.5 }}>{stat.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* ── Alert Bar ─────────────────────────────────────────────────────── */}
      {alerts.length > 0 && (
        <View style={{
          flexDirection: 'row', alignItems: 'center', gap: 8,
          backgroundColor: hasOverdue ? Colors.dangerBg : Colors.warningBg,
          borderRadius: 8, padding: 12, marginBottom: 12,
          borderWidth: 1, borderColor: hasOverdue ? Colors.dangerLight : Colors.warningLight,
        }}>
          <Ionicons name={hasOverdue ? 'warning-outline' : 'time-outline'} size={14} color={hasOverdue ? Colors.danger : Colors.warning} />
          <Text style={{ fontSize: 12, color: hasOverdue ? Colors.danger : Colors.warning, fontWeight: '600', flex: 1 }} numberOfLines={1}>
            {alerts.length} {hasOverdue ? 'overdue' : 'upcoming'}: {alerts.map((a) => a.label).join(' · ')}
          </Text>
        </View>
      )}

      {/* ── RECURRING COSTS Group ─────────────────────────────────────────── */}
      <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, marginBottom: 12, overflow: 'hidden' }}>
        <GroupHeader
          label="Recurring Costs"
          badge={totalMonthlyRecurring > 0 ? `${fmtMoney(totalMonthlyRecurring)}/mo total` : undefined}
          cols={['Section', 'Details', 'Amount', 'Status']}
          isWeb={isWeb}
          onAdd={() => setActiveModal('mortgage')}
        />

        <VRow
          id="fin-mortgage"
          expandedId={expandedSection}
          onToggle={toggleSection}
          iconName="home-outline"
          iconBg={Colors.accentBlueBg}
          iconColor={Colors.accentBlue}
          title="Mortgage"
          subtitle={mortgage ? `${mortgage.lender} · ${mortgage.apr}% APR${mortgage.autopay ? ' · Auto-pay' : ''}` : 'Not added'}
          detail={mortgage ? `Balance ${fmtMoney(mortgage.remaining)} · Payoff ${fmtShort(mortgage.payoffDate)}` : '—'}
          amount={mortgage ? `${fmtMoney(mortgage.monthly)}/mo` : undefined}
          badge={mortgageBadge}
          isWeb={isWeb}
        >
          <MortgageSection
            mortgage={mortgage}
            isWeb={isWeb}
            onEdit={() => setActiveModal('mortgage')}
            onLogPayment={() => Alert.alert('Log Payment', 'Log a mortgage payment')}
          />
        </VRow>

        <VRow
          id="fin-hoa"
          expandedId={expandedSection}
          onToggle={toggleSection}
          iconName="business-outline"
          iconBg={Colors.warningBg}
          iconColor={Colors.warning}
          title="HOA & Property Fees"
          subtitle={hoa ? `${hoa.payee} · ${hoa.frequency}` : 'Not added'}
          detail={hoa ? `Next due ${fmtShort(hoa.nextDue)} · Avg ${fmtMoney(hoa.avgMonthly)}/mo` : '—'}
          amount={hoa ? fmtMoney(hoa.amount) : undefined}
          badge={hoaBadge}
          isWeb={isWeb}
        >
          <HOASection
            hoa={hoa}
            isWeb={isWeb}
            onEdit={() => setActiveModal('hoa')}
            onLogPayment={() => Alert.alert('Log Payment', 'Log an HOA payment')}
          />
        </VRow>

        <VRow
          id="fin-tax"
          expandedId={expandedSection}
          onToggle={toggleSection}
          iconName="receipt-outline"
          iconBg={Colors.warningBg}
          iconColor={Colors.accentOrange}
          title="Property Tax"
          subtitle={tax ? `${tax.jurisdiction} · ${tax.taxYear}` : 'Not added'}
          detail={tax ? `Due ${fmtDate(tax.dueDate)} · ${tax.paymentMethod}` : '—'}
          amount={tax ? fmtMoney(tax.amountDue) : undefined}
          badge={taxBadge}
          isWeb={isWeb}
        >
          <PropertyTaxSection
            tax={tax}
            isWeb={isWeb}
            onEdit={() => setActiveModal('tax')}
            onLogPayment={() => Alert.alert('Log Payment', 'Log a tax payment')}
          />
        </VRow>
      </View>

      {/* ── INSURANCE Group ───────────────────────────────────────────────── */}
      <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, marginBottom: 12, overflow: 'hidden' }}>
        <GroupHeader
          label="Home Insurance"
          badge={`${insurances.filter((i) => i.active).length} active`}
          cols={['Coverage', 'Provider / Details', 'Annual', 'Status']}
          isWeb={isWeb}
          onAdd={() => {
            const first = insurances.find((i) => !i.active);
            if (first) setInsuranceModal(first);
          }}
        />

        {insurances.map((ins) => {
          const insDays = getDays(ins.renewalDate);
          const insBadge = !ins.active
            ? <Bdg label="Not added" />
            : insDays == null ? <Bdg label="✓ Current" type="success" />
            : insDays < 0 ? <Bdg label="Expired" type="danger" />
            : insDays <= 30 ? <Bdg label="Renewing soon" type="warning" />
            : <Bdg label="✓ Current" type="success" />;

          return (
            <VRow
              key={ins.id}
              id={`fin-ins-${ins.id}`}
              expandedId={expandedSection}
              onToggle={toggleSection}
              iconName="shield-checkmark-outline"
              iconBg={ins.active ? Colors.successBg : Colors.border}
              iconColor={ins.active ? Colors.success : Colors.textMuted}
              title={`${ins.icon} ${ins.type}`}
              subtitle={ins.active ? `${ins.provider ?? '—'} · Policy ${ins.policyNum ?? '—'}` : (ins.description ?? 'Tap to add this coverage')}
              detail={ins.active ? (ins.renewalDate ? `Renews ${fmtShort(ins.renewalDate)}` : '—') : '—'}
              amount={ins.active && ins.annual != null ? fmtMoney(ins.annual) : undefined}
              badge={insBadge}
              isWeb={isWeb}
            >
              <InsuranceDetailSection
                ins={ins}
                isWeb={isWeb}
                onEdit={() => setInsuranceModal(ins)}
              />
            </VRow>
          );
        })}
      </View>

      {/* ── ADDITIONAL FINANCING Group ────────────────────────────────────── */}
      <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, marginBottom: 12, overflow: 'hidden' }}>
        <GroupHeader
          label="Additional Financing"
          badge="Optional — add what applies"
          cols={['Type', 'Description', 'Amount', 'Status']}
          isWeb={isWeb}
        />

        {ADDITIONAL_FINANCING.map((af) => (
          <VRow
            key={af.id}
            id={`fin-af-${af.id}`}
            expandedId={expandedSection}
            onToggle={toggleSection}
            iconName="card-outline"
            iconBg={Colors.primaryLight}
            iconColor={Colors.primary}
            title={af.icon + ' ' + af.type}
            subtitle={af.sub}
            detail={af.description}
            badge={<Bdg label="Not added" />}
            isWeb={isWeb}
          >
            <ActionStrip>
              <ActBtn label="+ Set up" primary onPress={() => Alert.alert('Add', `Set up ${af.type}`)} />
            </ActionStrip>
            <InfoCard title="About">
              <Text style={{ fontSize: 12, color: Colors.textSecondary, lineHeight: 18 }}>{af.description}</Text>
            </InfoCard>
          </VRow>
        ))}
      </View>

      {/* ── Home Inventory Summary ─────────────────────────────────────────── */}
      <View style={{ backgroundColor: Colors.card, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden', marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
          <Ionicons name="shield-outline" size={16} color={Colors.textSecondary} style={{ marginRight: 8 }} />
          <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary, flex: 1 }}>Home Inventory — Insurance Coverage</Text>
          <TouchableOpacity>
            <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>Review full inventory →</Text>
          </TouchableOpacity>
        </View>
        <View style={{ padding: 14 }}>
          <View style={{ flexDirection: isWeb ? 'row' : 'column', gap: 10 }}>
            {[
              { value: '$22,100', label: 'Insured Value', sub: '10 items covered', bg: Colors.successBg, border: Colors.successLight, clr: Colors.success },
              { value: '$4,400', label: 'Uninsured', sub: '4 items at risk', bg: Colors.dangerBg, border: Colors.dangerLight, clr: Colors.danger },
              { value: '$26,500', label: 'Total Value', sub: '14 items tracked', bg: Colors.background, border: Colors.border, clr: Colors.textPrimary },
            ].map((item) => (
              <View key={item.label} style={{ flex: 1, backgroundColor: item.bg, borderRadius: 10, padding: 14, borderWidth: 1, borderColor: item.border }}>
                <Text style={{ fontSize: 22, fontWeight: '900', color: item.clr }}>{item.value}</Text>
                <Text style={{ fontSize: 10, fontWeight: '700', color: item.clr, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 4 }}>{item.label}</Text>
                <Text style={{ fontSize: 11, color: Colors.textSecondary, marginTop: 2 }}>{item.sub}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </>
  );

  // ─── RIGHT CONTENT ────────────────────────────────────────────────────────
  const rightContent = (
    <View>
      {/* Financial Emergency */}
      <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 2, borderColor: Colors.danger, overflow: 'hidden', marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.dangerLight }}>
          <Ionicons name="warning-outline" size={15} color={Colors.danger} style={{ marginRight: 6 }} />
          <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.danger, flex: 1 }}>Financial Emergency</Text>
          <TouchableOpacity style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6, backgroundColor: Colors.danger }}>
            <Text style={{ fontSize: 11, color: Colors.white, fontWeight: '600' }}>Edit</Text>
          </TouchableOpacity>
        </View>
        <View style={{ padding: 12 }}>
          {[
            { label: 'Mortgage Servicer', name: 'Wells Fargo', phone: '18004161472', display: '1-800-416-1472', icon: '🏦' },
            { label: 'Home Insurance', name: 'State Farm · Agent: Mike', phone: '7035550199', display: '703-555-0199', icon: '🛡' },
          ].map((c, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: i === 0 ? 1 : 0, borderBottomColor: Colors.border, gap: 8 }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 16 }}>{c.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 10, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.4, fontWeight: '700' }}>{c.label}</Text>
                <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textPrimary }}>{c.name}</Text>
                <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{c.display}</Text>
              </View>
              <TouchableOpacity
                onPress={() => Linking.openURL(`tel:${c.phone}`)}
                style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons name="call-outline" size={14} color={Colors.white} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>

      {/* Monthly Recurring summary */}
      <View style={{ backgroundColor: Colors.primary, borderRadius: 10, overflow: 'hidden', marginBottom: 16 }}>
        <View style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.15)' }}>
          <Text style={{ fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}>Monthly Recurring</Text>
          <Text style={{ fontSize: 26, fontWeight: '900', color: Colors.white }}>{fmtMoney(totalMonthlyRecurring)}<Text style={{ fontSize: 14, fontWeight: '600' }}>/mo</Text></Text>
        </View>
        <View style={{ padding: 12 }}>
          {[
            { label: 'Mortgage', sub: mortgage ? `${mortgage.lender}${mortgage.autopay ? ' · Auto-pay' : ''}` : '—', amount: fmtMoney(mortgageMonthly), suffix: '/mo' },
            { label: 'HOA Fee', sub: hoa ? `${hoa.payee} · ${hoa.frequency}` : '—', amount: fmtMoney(hoaMonthlyAvg), suffix: ' avg/mo' },
            { label: 'Home Insurance', sub: activeIns?.provider ?? 'Not added', amount: fmtMoney(insMonthly), suffix: '/mo' },
          ].map((item, i, arr) => (
            <View key={item.label} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: i < arr.length - 1 ? 1 : 0, borderBottomColor: 'rgba(255,255,255,0.12)' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.white }}>{item.label}</Text>
                <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.6)' }}>{item.sub}</Text>
              </View>
              <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.white }}>{item.amount}<Text style={{ fontSize: 10, fontWeight: '400' }}>{item.suffix}</Text></Text>
            </View>
          ))}
          <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', marginTop: 8 }}>Property Tax not included — one-time annual cost.</Text>
        </View>
      </View>

      {/* Notes */}
      <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden', marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
          <Ionicons name="document-text-outline" size={15} color={Colors.textPrimary} style={{ marginRight: 6 }} />
          <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary, flex: 1 }}>Notes</Text>
          <TouchableOpacity style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, backgroundColor: Colors.success }}>
            <Text style={{ fontSize: 12, color: Colors.white, fontWeight: '600' }}>+ Add</Text>
          </TouchableOpacity>
        </View>
        <View style={{ padding: 12 }}>
          <View style={{ backgroundColor: Colors.warningBg, borderRadius: 8, padding: 10, borderLeftWidth: 3, borderLeftColor: Colors.warning }}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.warning, marginBottom: 4 }}>BUDGET · PINNED</Text>
            <Text style={{ fontSize: 12, color: Colors.textPrimary, lineHeight: 18 }}>Monthly budget target: $3,500. Mortgage $1,450, utilities ~$400, HOA $250.</Text>
            <Text style={{ fontSize: 10, color: Colors.textMuted, marginTop: 4 }}>Budget · added Jan 01</Text>
          </View>
        </View>
      </View>

      {/* Vendor Directory */}
      <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary, flex: 1 }}>Vendor Directory</Text>
          <TouchableOpacity>
            <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>View all →</Text>
          </TouchableOpacity>
        </View>
        <View style={{ padding: 12 }}>
          {financeVendors.length === 0 ? (
            <EmptyState msg="No vendors added yet." />
          ) : (
            financeVendors.map((v) => (
              <View key={v.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8 }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.primary }}>{v.name.charAt(0)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary }}>{v.name}</Text>
                  <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{v.trade}{v.rating ? ` · ★ ${v.rating}` : ''}</Text>
                </View>
                {v.phone && (
                  <TouchableOpacity
                    onPress={() => Linking.openURL(`tel:${v.phone}`)}
                    style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Ionicons name="call-outline" size={13} color={Colors.white} />
                  </TouchableOpacity>
                )}
              </View>
            ))
          )}
        </View>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <TwoColumnLayout leftContent={leftContent} rightContent={rightContent} />

      <MortgageModal
        visible={activeModal === 'mortgage'}
        mortgage={mortgage}
        onSave={(m) => setMortgages([m])}
        onClose={() => setActiveModal(null)}
      />
      <HOAModal
        visible={activeModal === 'hoa'}
        hoa={hoa}
        onSave={(h) => setHoaFees([h])}
        onClose={() => setActiveModal(null)}
      />
      <PropertyTaxModal
        visible={activeModal === 'tax'}
        tax={tax}
        onSave={(t) => setPropertyTaxes([t])}
        onClose={() => setActiveModal(null)}
      />
      <InsuranceModal
        visible={insuranceModal !== null}
        ins={insuranceModal}
        onSave={(updated) => setInsurances((prev) => prev.map((i) => i.id === updated.id ? updated : i))}
        onClose={() => setInsuranceModal(null)}
      />
    </View>
  );
}
