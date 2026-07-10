import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  useWindowDimensions, Linking, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useVehicleStore, usePropertyStore, useVendorStore } from '../../stores';
import TwoColumnLayout from '../../components/layouts/TwoColumnLayout';
import {
  VehicleFormModal, InsuranceModal, LoanModal, RegistrationModal,
  TaxModal, ServiceLogModal, ServiceIntervalsModal, RepairModal,
  InspectionModal, FuelLogModal, EmergencyContactsModal,
} from '../../components/vehicles/VehicleModals';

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

function getVal(obj: any, snake: string, camel: string): any {
  return obj?.[snake] ?? obj?.[camel];
}

function thisYear() { return new Date().getFullYear(); }
function ytdSum(items: any[], costKey: string, dateKey: string): number {
  const yr = thisYear();
  return items.reduce((s, x) => {
    const d = x[dateKey];
    if (!d) return s;
    if (new Date(d).getFullYear() !== yr) return s;
    return s + (parseFloat(x[costKey]) || 0);
  }, 0);
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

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

function InfoCard({ title, onAdd, flex, children }: {
  title: string; onAdd?: () => void; flex?: number; children: React.ReactNode;
}) {
  return (
    <View style={{
      flex: flex ?? 1, backgroundColor: Colors.card, borderRadius: 10,
      borderWidth: 1, borderColor: Colors.border, overflow: 'hidden',
    }}>
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 12, paddingVertical: 9, backgroundColor: Colors.background,
        borderBottomWidth: 1, borderBottomColor: Colors.border,
      }}>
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

function IR({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
      <Text style={{ flex: 1, fontSize: 12, color: Colors.textSecondary }}>{label}</Text>
      <Text style={{ flex: 1.5, fontSize: 12, color: Colors.textPrimary, fontWeight: '500', textAlign: 'right' }}>{value}</Text>
    </View>
  );
}

function EmptyState({ msg }: { msg: string }) {
  return <Text style={{ fontSize: 12, color: Colors.textMuted, paddingVertical: 8 }}>{msg}</Text>;
}

// ─── Expandable Row Shell ─────────────────────────────────────────────────────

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
      <View
        style={{
          flexDirection: 'row', alignItems: 'center', padding: 14,
          backgroundColor: open ? Colors.successBg : Colors.card,
        }}
      >
        <View style={{
          width: 34, height: 34, borderRadius: 8,
          backgroundColor: iconBg, alignItems: 'center', justifyContent: 'center', marginRight: 12,
        }}>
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
        {children.map((c, i) => (
          <View key={i} style={{ flex: 1 }}>{c}</View>
        ))}
      </View>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      {children.map((c, i) => <View key={i}>{c}</View>)}
    </View>
  );
}

// ─── Action Button Strip ──────────────────────────────────────────────────────

function ActionStrip({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
      {children}
    </View>
  );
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

// ─── Section: INSURANCE ───────────────────────────────────────────────────────

function InsuranceSection({
  vehicleId, propertyId, isWeb, onEdit,
}: { vehicleId: string; propertyId: string; isWeb: boolean; onEdit: () => void }) {
  const { insuranceByVehicle, fetchInsurance } = useVehicleStore();
  const ins = insuranceByVehicle[vehicleId];

  useEffect(() => {
    if (ins === undefined) fetchInsurance(vehicleId);
  }, [vehicleId]);

  if (ins === undefined) return <ActivityIndicator color={Colors.primary} style={{ margin: 16 }} />;

  const e = ins as any;
  const cards = [
    <InfoCard key="policy" title="Policy Details">
      {!ins ? <EmptyState msg="No insurance added. Tap Edit to add." /> : <>
        <IR label="Provider" value={getVal(e, 'provider', 'provider') ?? '—'} />
        <IR label="Policy #" value={getVal(e, 'policy_number', 'policyNumber') ?? '—'} />
        <IR label="Coverage" value={getVal(e, 'coverage_type', 'coverageType') ?? '—'} />
        <IR label="Monthly" value={fmtMoney(getVal(e, 'monthly_cost', 'monthlyCost'))} />
        <IR label="Annual" value={fmtMoney(getVal(e, 'annual_cost', 'annualCost'))} />
        <IR label="Deductible" value={fmtMoney(getVal(e, 'deductible', 'deductible'))} />
        <IR label="Renewal" value={fmtDate(getVal(e, 'renewal_date', 'renewalDate'))} />
        {ins.notes ? <IR label="Notes" value={ins.notes} /> : null}
      </>}
    </InfoCard>,
    <InfoCard key="payments" title="Payment History">
      <EmptyState msg="No payments logged." />
    </InfoCard>,
    <InfoCard key="docs" title="Documents">
      <EmptyState msg="No documents uploaded." />
    </InfoCard>,
  ];

  return (
    <>
      <ActionStrip>
        <ActBtn label="Edit" onPress={onEdit} />
      </ActionStrip>
      <CardGrid isWeb={isWeb}>{cards}</CardGrid>
    </>
  );
}

// ─── Section: LOAN ────────────────────────────────────────────────────────────

function LoanSection({
  vehicleId, propertyId, isWeb, onEdit,
}: { vehicleId: string; propertyId: string; isWeb: boolean; onEdit: () => void }) {
  const { loanByVehicle, fetchLoan } = useVehicleStore();
  const loan = loanByVehicle[vehicleId];

  useEffect(() => {
    if (loan === undefined) fetchLoan(vehicleId);
  }, [vehicleId]);

  if (loan === undefined) return <ActivityIndicator color={Colors.primary} style={{ margin: 16 }} />;

  const e = loan as any;
  const cards = [
    <InfoCard key="details" title="Loan Details">
      {!loan ? <EmptyState msg="No loan — owned outright." /> : <>
        <IR label="Lender" value={e?.lender ?? '—'} />
        <IR label="Loan Amount" value={fmtMoney(getVal(e, 'loan_amount', 'loanAmount'))} />
        <IR label="APR" value={e?.apr ? `${e.apr}%` : '—'} />
        <IR label="Term" value={getVal(e, 'term_months', 'termMonths') ? `${getVal(e, 'term_months', 'termMonths')} mo` : '—'} />
        <IR label="Monthly Payment" value={fmtMoney(getVal(e, 'monthly_payment', 'monthlyPayment'))} />
        <IR label="Remaining Balance" value={fmtMoney(getVal(e, 'remaining_balance', 'remainingBalance'))} />
        <IR label="Payoff Date" value={fmtDate(getVal(e, 'payoff_date', 'payoffDate'))} />
        <IR label="Account #" value={getVal(e, 'account_number', 'accountNumber') ?? '—'} />
      </>}
    </InfoCard>,
    <InfoCard key="payments" title="Payment History">
      <EmptyState msg="No payments logged." />
    </InfoCard>,
    <InfoCard key="docs" title="Documents">
      <EmptyState msg="No documents uploaded." />
    </InfoCard>,
  ];

  return (
    <>
      <ActionStrip><ActBtn label="Edit" onPress={onEdit} /></ActionStrip>
      <CardGrid isWeb={isWeb}>{cards}</CardGrid>
    </>
  );
}

// ─── Section: REGISTRATION ────────────────────────────────────────────────────

function RegistrationSection({
  vehicleId, propertyId, isWeb, onEdit,
}: { vehicleId: string; propertyId: string; isWeb: boolean; onEdit: () => void }) {
  const { registrationByVehicle, fetchRegistration } = useVehicleStore();
  const reg = registrationByVehicle[vehicleId];

  useEffect(() => {
    if (reg === undefined) fetchRegistration(vehicleId);
  }, [vehicleId]);

  if (reg === undefined) return <ActivityIndicator color={Colors.primary} style={{ margin: 16 }} />;

  const e = reg as any;
  const cards = [
    <InfoCard key="details" title="Registration Details">
      {!reg ? <EmptyState msg="No registration added." /> : <>
        <IR label="State" value={e?.state ?? '—'} />
        <IR label="Plate Number" value={getVal(e, 'plate_number', 'plateNumber') ?? '—'} />
        <IR label="Expiry Date" value={fmtDate(getVal(e, 'expiry_date', 'expiryDate'))} />
        <IR label="Fee" value={fmtMoney(e?.fee)} />
        {reg.notes ? <IR label="Notes" value={reg.notes} /> : null}
      </>}
    </InfoCard>,
    <InfoCard key="history" title="Renewal History" onAdd={onEdit}>
      <EmptyState msg="No renewal history." />
    </InfoCard>,
  ];

  return (
    <>
      <ActionStrip><ActBtn label="Edit" onPress={onEdit} /></ActionStrip>
      <CardGrid isWeb={isWeb}>{cards}</CardGrid>
    </>
  );
}

// ─── Section: TAX ─────────────────────────────────────────────────────────────

function TaxSection({
  vehicleId, propertyId, isWeb, onEdit,
}: { vehicleId: string; propertyId: string; isWeb: boolean; onEdit: () => void }) {
  const { taxByVehicle, fetchVehicleTax } = useVehicleStore();
  const tax = taxByVehicle[vehicleId];

  useEffect(() => {
    if (tax === undefined) fetchVehicleTax(vehicleId);
  }, [vehicleId]);

  if (tax === undefined) return <ActivityIndicator color={Colors.primary} style={{ margin: 16 }} />;

  const e = tax as any;
  const cards = [
    <InfoCard key="details" title="Tax Details">
      {!tax ? <EmptyState msg="No tax record added." /> : <>
        <IR label="Jurisdiction" value={e?.jurisdiction ?? '—'} />
        <IR label="Amount Due" value={fmtMoney(getVal(e, 'amount_due', 'amountDue'))} />
        <IR label="Due Date" value={fmtDate(getVal(e, 'due_date', 'dueDate'))} />
        <IR label="Status" value={e?.status ?? '—'} />
        {tax.notes ? <IR label="Notes" value={tax.notes} /> : null}
      </>}
    </InfoCard>,
    <InfoCard key="history" title="Payment History" onAdd={onEdit}>
      <EmptyState msg="No payment history." />
    </InfoCard>,
  ];

  return (
    <>
      <ActionStrip><ActBtn label="Edit" onPress={onEdit} /></ActionStrip>
      <CardGrid isWeb={isWeb}>{cards}</CardGrid>
    </>
  );
}

// ─── Section: SERVICE ─────────────────────────────────────────────────────────

function ServiceSection({
  vehicleId, propertyId, isWeb, onLogService, onEditIntervals,
}: {
  vehicleId: string; propertyId: string; isWeb: boolean;
  onLogService: () => void; onEditIntervals: () => void;
}) {
  const {
    serviceLogsByVehicle, fetchServiceLogs,
    serviceIntervalsByVehicle, fetchServiceIntervals,
  } = useVehicleStore();
  const logs = serviceLogsByVehicle[vehicleId];
  const intervals = serviceIntervalsByVehicle[vehicleId];
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (logs === undefined) fetchServiceLogs(vehicleId);
    if (intervals === undefined) fetchServiceIntervals(vehicleId);
  }, [vehicleId]);

  const loading = logs === undefined || intervals === undefined;
  if (loading) return <ActivityIndicator color={Colors.primary} style={{ margin: 16 }} />;
  const displayLogs = showAll ? (logs ?? []) : (logs ?? []).slice(0, 5);

  const upcomingCard = (
    <InfoCard key="upcoming" title="Upcoming" onAdd={onEditIntervals}>
      {(intervals ?? []).length === 0
        ? <EmptyState msg="No service intervals set." />
        : (intervals ?? []).map((iv) => {
          const e = iv as any;
          const daysLeft = getDays(e.next_due_date ?? iv.nextDueDate);
          const color = daysLeft == null ? Colors.textMuted
            : daysLeft < 0 ? Colors.danger
            : daysLeft <= 7 ? Colors.warning
            : Colors.success;
          return (
            <View key={iv.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary }}>{iv.name}</Text>
              <Text style={{ fontSize: 11, color: Colors.textSecondary }}>
                {e.interval_miles ? `Every ${e.interval_miles.toLocaleString()} mi` : e.interval_months ? `Every ${e.interval_months} mo` : ''}
                {(e.last_service_date ?? iv.lastServiceDate) ? ` · last ${fmtShort(e.last_service_date ?? iv.lastServiceDate)}` : ''}
              </Text>
              {daysLeft != null && (
                <Text style={{ fontSize: 11, fontWeight: '600', color, marginTop: 2 }}>
                  {daysLeft < 0 ? `${Math.abs(daysLeft)} days overdue` : daysLeft === 0 ? 'Due today' : `Due in ${daysLeft} days`}
                </Text>
              )}
            </View>
          );
        })
      }
    </InfoCard>
  );

  const historyCard = (
    <InfoCard key="history" title="Service History" onAdd={onLogService}>
      {(logs ?? []).length === 0
        ? <EmptyState msg="No service logged yet — tap to record a service." />
        : <>
          {displayLogs.map((l) => {
            const e = l as any;
            return (
              <View key={l.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary }}>{l.serviceName ?? e.service_name}</Text>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary }}>
                    {(e.cost != null && e.cost > 0) ? fmtMoney(e.cost) : 'Free'}
                  </Text>
                </View>
                <Text style={{ fontSize: 11, color: Colors.textSecondary }}>
                  {fmtDate(l.serviceDate ?? e.service_date)}
                  {(e.shop) ? ` · ${e.shop}` : ''}
                  {e.odometer ? ` · ${e.odometer.toLocaleString()} mi` : ''}
                </Text>
              </View>
            );
          })}
          {(logs ?? []).length > 5 && !showAll && (
            <TouchableOpacity onPress={() => setShowAll(true)} style={{ paddingTop: 8 }}>
              <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>Show all →</Text>
            </TouchableOpacity>
          )}
        </>
      }
    </InfoCard>
  );

  const notesCard = (
    <InfoCard key="notes" title="Service Notes">
      <EmptyState msg="No notes yet." />
    </InfoCard>
  );

  return (
    <>
      <ActionStrip>
        <ActBtn label="+ Log service" primary onPress={onLogService} />
        <ActBtn label="Edit intervals" onPress={onEditIntervals} />
      </ActionStrip>
      <CardGrid isWeb={isWeb}>{[upcomingCard, historyCard, notesCard]}</CardGrid>
    </>
  );
}

// ─── Section: REPAIRS ─────────────────────────────────────────────────────────

function RepairsSection({
  vehicleId, propertyId, isWeb, onLogRepair,
}: { vehicleId: string; propertyId: string; isWeb: boolean; onLogRepair: () => void }) {
  const { repairsByVehicle, fetchVehicleRepairs } = useVehicleStore();
  const repairs = repairsByVehicle[vehicleId];
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (repairs === undefined) fetchVehicleRepairs(vehicleId);
  }, [vehicleId]);

  if (repairs === undefined) return <ActivityIndicator color={Colors.primary} style={{ margin: 16 }} />;
  const yr = thisYear();
  const ytd = (repairs ?? []).filter((r) => {
    const e = r as any;
    const d = e.repair_date ?? r.repairDate;
    return d && new Date(d).getFullYear() === yr;
  }).reduce((s, r) => s + (parseFloat((r as any).cost ?? '0') || 0), 0);
  const allTime = (repairs ?? []).reduce((s, r) => s + (parseFloat((r as any).cost ?? '0') || 0), 0);
  const displayRepairs = showAll ? (repairs ?? []) : (repairs ?? []).slice(0, 5);

  const recentCard = (
    <InfoCard key="recent" title="Recent Repairs" onAdd={onLogRepair}>
      {(repairs ?? []).length === 0
        ? <EmptyState msg="No repairs logged." />
        : <>
          {displayRepairs.map((r) => {
            const e = r as any;
            const rType = e.repair_type ?? r.repairType ?? 'Repair';
            const typeBg = rType === 'Repair' ? Colors.dangerBg : rType === 'Service' ? Colors.warningBg : Colors.accentBlueBg;
            const typeClr = rType === 'Repair' ? Colors.danger : rType === 'Service' ? Colors.warning : Colors.accentBlue;
            return (
              <View key={r.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary, flex: 1 }} numberOfLines={1}>{r.description ?? e.description}</Text>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary, marginLeft: 8 }}>{fmtMoney(e.cost)}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
                  <View style={{ backgroundColor: typeBg, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: typeClr }}>{rType}</Text>
                  </View>
                  <Text style={{ fontSize: 11, color: Colors.textSecondary }}>
                    {fmtShort(e.repair_date ?? r.repairDate)}
                    {e.shop ? ` · ${e.shop}` : ''}
                  </Text>
                </View>
              </View>
            );
          })}
          {(repairs ?? []).length > 5 && !showAll && (
            <TouchableOpacity onPress={() => setShowAll(true)} style={{ paddingTop: 8 }}>
              <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>Show all →</Text>
            </TouchableOpacity>
          )}
        </>
      }
    </InfoCard>
  );

  const summaryCard = (
    <InfoCard key="summary" title="Cost Summary">
      <IR label="YTD Total" value={fmtMoney(ytd)} />
      <IR label="All-Time Total" value={fmtMoney(allTime)} />
      <IR label="Count YTD" value={`${(repairs ?? []).filter((r) => { const e = r as any; const d = e.repair_date ?? r.repairDate; return d && new Date(d).getFullYear() === yr; }).length} repairs`} />
    </InfoCard>
  );

  const photosCard = (
    <InfoCard key="photos" title="Photos" onAdd={onLogRepair}>
      <EmptyState msg="No photos attached." />
    </InfoCard>
  );

  return (
    <>
      <ActionStrip>
        <ActBtn label="+ Log repair" primary onPress={onLogRepair} />
      </ActionStrip>
      <CardGrid isWeb={isWeb}>{[recentCard, summaryCard, photosCard]}</CardGrid>
    </>
  );
}

// ─── Section: INSPECTION ──────────────────────────────────────────────────────

function InspectionSection({
  vehicleId, propertyId, isWeb, onEdit,
}: { vehicleId: string; propertyId: string; isWeb: boolean; onEdit: () => void }) {
  const { inspectionByVehicle, fetchInspection } = useVehicleStore();
  const insp = inspectionByVehicle[vehicleId];

  useEffect(() => {
    if (insp === undefined) fetchInspection(vehicleId);
  }, [vehicleId]);

  if (insp === undefined) return <ActivityIndicator color={Colors.primary} style={{ margin: 16 }} />;

  const e = insp as any;
  const cards = [
    <InfoCard key="details" title="Inspection Details">
      {!insp ? <EmptyState msg="No inspection recorded." /> : <>
        <IR label="Type" value={getVal(e, 'inspection_type', 'inspectionType') ?? '—'} />
        <IR label="Date" value={fmtDate(getVal(e, 'inspection_date', 'inspectionDate'))} />
        <IR label="Result" value={e?.result ?? '—'} />
        <IR label="Station" value={e?.station ?? '—'} />
        <IR label="Sticker Expiry" value={fmtDate(getVal(e, 'sticker_expiry', 'stickerExpiry'))} />
        <IR label="Fee" value={fmtMoney(e?.fee)} />
        {insp.notes ? <IR label="Notes" value={insp.notes} /> : null}
      </>}
    </InfoCard>,
    <InfoCard key="history" title="Inspection History" onAdd={onEdit}>
      <EmptyState msg="No prior inspections recorded." />
    </InfoCard>,
  ];

  return (
    <>
      <ActionStrip><ActBtn label="Edit" onPress={onEdit} /></ActionStrip>
      <CardGrid isWeb={isWeb}>{cards}</CardGrid>
    </>
  );
}

// ─── Section: FUEL ────────────────────────────────────────────────────────────

function FuelSection({
  vehicleId, propertyId, isWeb, onLogFuelup,
}: { vehicleId: string; propertyId: string; isWeb: boolean; onLogFuelup: () => void }) {
  const { fuelLogsByVehicle, fetchFuelLogs } = useVehicleStore();
  const logs = fuelLogsByVehicle[vehicleId];
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (logs === undefined) fetchFuelLogs(vehicleId);
  }, [vehicleId]);

  if (logs === undefined) return <ActivityIndicator color={Colors.primary} style={{ margin: 16 }} />;
  const sortedLogs = [...(logs ?? [])].sort((a, b) => {
    const ea = a as any; const eb = b as any;
    return new Date(eb.fill_date ?? b.fillDate).getTime() - new Date(ea.fill_date ?? a.fillDate).getTime();
  });

  const avgMpg = sortedLogs.length
    ? sortedLogs.reduce((s, l) => s + (parseFloat((l as any).mpg ?? '0') || 0), 0) / sortedLogs.filter((l) => (l as any).mpg).length || 0
    : 0;
  const ytdCost = ytdSum(sortedLogs, 'cost', 'fill_date');
  const ytdMiles = (() => {
    const yr = thisYear();
    const ytdLogs = sortedLogs.filter((l) => {
      const d = (l as any).fill_date ?? l.fillDate;
      return d && new Date(d).getFullYear() === yr;
    });
    if (ytdLogs.length < 2) return 0;
    return ((ytdLogs[0] as any).odometer ?? 0) - ((ytdLogs[ytdLogs.length - 1] as any).odometer ?? 0);
  })();
  const cpm = ytdMiles > 0 && ytdCost > 0 ? (ytdCost / ytdMiles).toFixed(3) : null;
  const lastLog = sortedLogs[0] as any;

  const displayLogs = showAll ? sortedLogs : sortedLogs.slice(0, 5);

  const statsCard = (
    <InfoCard key="stats" title="Fuel Stats">
      <IR label="Avg MPG" value={avgMpg > 0 ? `${avgMpg.toFixed(1)} mpg` : '—'} />
      <IR label="Cost Per Mile" value={cpm ? `$${cpm}/mi` : '—'} />
      <IR label="Miles YTD" value={ytdMiles > 0 ? `${ytdMiles.toLocaleString()} mi` : '—'} />
      <IR label="YTD Fuel Cost" value={ytdCost > 0 ? fmtMoney(ytdCost) : '—'} />
      <IR label="Last Fill-up" value={lastLog ? `${fmtShort(lastLog.fill_date ?? lastLog.fillDate)} · ${lastLog.gallons ? `${parseFloat(lastLog.gallons).toFixed(1)} gal` : '—'}` : '—'} />
    </InfoCard>
  );

  const historyCard = (
    <InfoCard key="history" title="Fill-up History" onAdd={onLogFuelup}>
      {sortedLogs.length === 0
        ? <EmptyState msg="No fill-ups logged yet." />
        : <>
          {displayLogs.map((l) => {
            const le = l as any;
            const mpgNum = parseFloat(le.mpg ?? '0');
            const mpgColor = avgMpg > 0
              ? (mpgNum >= avgMpg ? Colors.success : Colors.danger)
              : Colors.textPrimary;
            return (
              <View key={l.id ?? le.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 13, color: Colors.textPrimary }}>{fmtShort(le.fill_date ?? l.fillDate)}</Text>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: mpgColor }}>
                    {mpgNum > 0 ? `${mpgNum.toFixed(1)} mpg` : '—'}
                  </Text>
                </View>
                <Text style={{ fontSize: 11, color: Colors.textSecondary }}>
                  {le.gallons ? `${parseFloat(le.gallons).toFixed(1)} gal` : '—'}
                  {le.cost ? ` · ${fmtMoney(parseFloat(le.cost))}` : ''}
                  {le.odometer ? ` · ${parseInt(le.odometer).toLocaleString()} mi` : ''}
                </Text>
              </View>
            );
          })}
          {sortedLogs.length > 5 && !showAll && (
            <TouchableOpacity onPress={() => setShowAll(true)} style={{ paddingTop: 8 }}>
              <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>Show all →</Text>
            </TouchableOpacity>
          )}
        </>
      }
    </InfoCard>
  );

  const notesCard = (
    <InfoCard key="notes" title="Notes">
      <EmptyState msg="No notes yet." />
    </InfoCard>
  );

  return (
    <>
      <ActionStrip>
        <ActBtn label="+ Log fill-up" primary onPress={onLogFuelup} />
      </ActionStrip>
      <CardGrid isWeb={isWeb}>{[statsCard, historyCard, notesCard]}</CardGrid>
    </>
  );
}

// ─── Group Header ──────────────────────────────────────────────────────────────

function GroupHeader({ label, badge, cols, isWeb }: {
  label: string; badge?: string; cols?: string[]; isWeb: boolean;
}) {
  return (
    <View>
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 14, paddingVertical: 10,
        backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border,
      }}>
        <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Text>
        {badge && (
          <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary }}>{badge}</Text>
        )}
      </View>
      {isWeb && cols && (
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          paddingHorizontal: 14, paddingVertical: 6,
          backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border,
        }}>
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

// ─── Main Screen ──────────────────────────────────────────────────────────────

type ActiveModal =
  | 'addVehicle' | 'editVehicle'
  | 'insurance' | 'loan' | 'registration' | 'tax'
  | 'logService' | 'editIntervals' | 'logRepair'
  | 'inspection' | 'logFuelup' | 'emergency'
  | null;

export default function VehiclesScreen() {
  const { width } = useWindowDimensions();
  const isWeb = width >= 768;
  const {
    vehicles, fetchVehicles, deleteVehicle, loading: vehiclesLoading,
    insuranceByVehicle, loanByVehicle, registrationByVehicle, taxByVehicle,
    serviceLogsByVehicle, serviceIntervalsByVehicle, repairsByVehicle,
    inspectionByVehicle, fuelLogsByVehicle,
    emergencyContactsByVehicle, fetchEmergencyContacts,
  } = useVehicleStore();
  const { selectedPropertyId } = usePropertyStore();
  const { vendors, fetchVendors } = useVendorStore();

  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  useEffect(() => {
    if (selectedPropertyId) {
      fetchVehicles(selectedPropertyId);
      fetchVendors(selectedPropertyId);
    }
  }, [selectedPropertyId]);

  useEffect(() => {
    if (vehicles.length > 0 && !selectedVehicleId) {
      setSelectedVehicleId(vehicles[0].id);
    }
    if (selectedVehicleId && !vehicles.find((v) => v.id === selectedVehicleId)) {
      setSelectedVehicleId(vehicles[0]?.id ?? null);
    }
  }, [vehicles]);

  useEffect(() => {
    if (selectedVehicleId) {
      setExpandedSection(null);
      if (emergencyContactsByVehicle[selectedVehicleId] === undefined) {
        fetchEmergencyContacts(selectedVehicleId);
      }
    }
  }, [selectedVehicleId]);

  function toggleSection(id: string | null) {
    setExpandedSection((cur) => (cur === id ? null : id));
  }

  const vehicle = vehicles.find((v) => v.id === selectedVehicleId);
  const ve = vehicle as any;

  // ── Derived stats ────────────────────────────────────────────────────────
  const fuelLogs = fuelLogsByVehicle[selectedVehicleId ?? ''] ?? [];
  const svcLogs = serviceLogsByVehicle[selectedVehicleId ?? ''] ?? [];
  const vehicleRepairs = repairsByVehicle[selectedVehicleId ?? ''] ?? [];

  const avgMpg = (() => {
    const withMpg = fuelLogs.filter((l) => parseFloat((l as any).mpg ?? '0') > 0);
    if (!withMpg.length) return ve?.avg_mpg ?? null;
    return withMpg.reduce((s, l) => s + parseFloat((l as any).mpg), 0) / withMpg.length;
  })();

  const ytdCost = (() => {
    const svc = ytdSum(svcLogs, 'cost', 'service_date');
    const fuel = ytdSum(fuelLogs, 'cost', 'fill_date');
    const rep = vehicleRepairs.reduce((s, r) => {
      const e = r as any;
      const d = e.repair_date ?? r.repairDate;
      if (!d || new Date(d).getFullYear() !== thisYear()) return s;
      return s + (parseFloat(e.cost ?? '0') || 0);
    }, 0);
    const total = svc + fuel + rep;
    return total > 0 ? total : (ve?.ytd_cost ?? null);
  })();

  const warrantyDate: string | null = ve?.warranty_expiry ?? ve?.warrantyExpiry ?? null;
  const warrantyDays = getDays(warrantyDate);
  const warrantyActive = warrantyDays != null && warrantyDays > 0;

  // ── Alert bar items ──────────────────────────────────────────────────────
  const alerts: { label: string; overdue: boolean }[] = [];
  const intervals = serviceIntervalsByVehicle[selectedVehicleId ?? ''] ?? [];
  intervals.forEach((iv) => {
    const e = iv as any;
    const d = getDays(e.next_due_date ?? iv.nextDueDate);
    if (d != null && d < 0) alerts.push({ label: iv.name, overdue: true });
    else if (d != null && d <= 30) alerts.push({ label: iv.name, overdue: false });
  });
  const reg = registrationByVehicle[selectedVehicleId ?? ''];
  if (reg) {
    const e = reg as any;
    const rd = getDays(e.expiry_date ?? reg.expiryDate);
    if (rd != null && rd < 0) alerts.push({ label: 'Registration', overdue: true });
    else if (rd != null && rd <= 30) alerts.push({ label: 'Registration', overdue: false });
  }
  const hasOverdue = alerts.some((a) => a.overdue);
  const alertLabel = hasOverdue
    ? alerts.filter((a) => a.overdue).map((a) => a.label).join(' · ')
    : alerts.map((a) => a.label).join(' · ');

  // ── Monthly financial total ───────────────────────────────────────────────
  const ins = insuranceByVehicle[selectedVehicleId ?? ''];
  const loan = loanByVehicle[selectedVehicleId ?? ''];
  const insMonthly = parseFloat((ins as any)?.monthly_cost ?? ins?.monthlyCost ?? '0') || 0;
  const loanMonthly = parseFloat((loan as any)?.monthly_payment ?? loan?.monthlyPayment ?? '0') || 0;
  const monthlyTotal = insMonthly + loanMonthly;

  // ── Service YTD cost ──────────────────────────────────────────────────────
  const svcYtd = ytdSum(svcLogs, 'cost', 'service_date');
  const repairYtd = vehicleRepairs.reduce((s, r) => {
    const e = r as any; const d = e.repair_date ?? r.repairDate;
    if (!d || new Date(d).getFullYear() !== thisYear()) return s;
    return s + (parseFloat(e.cost ?? '0') || 0);
  }, 0);
  const svcGroupYtd = svcYtd + repairYtd;

  // ── Insurance status ──────────────────────────────────────────────────────
  const insRenewal = (ins as any)?.renewal_date ?? ins?.renewalDate ?? null;
  const insDays = getDays(insRenewal);
  const insBadge = !ins ? null :
    insDays == null ? <Bdg label="Active" type="success" /> :
    insDays < 0 ? <Bdg label="Expired" type="danger" /> :
    insDays <= 30 ? <Bdg label="Expiring soon" type="warning" /> :
    <Bdg label="Active" type="success" />;

  // ── Loan status ───────────────────────────────────────────────────────────
  const loanBalance = parseFloat((loan as any)?.remaining_balance ?? loan?.remainingBalance ?? '0') || 0;
  const loanBadge = !loan || loanBalance === 0
    ? <Bdg label="Paid off" type="success" />
    : <Bdg label="Active" type="info" />;

  // ── Registration status ───────────────────────────────────────────────────
  const regExpiry = (reg as any)?.expiry_date ?? reg?.expiryDate ?? null;
  const regDays = getDays(regExpiry);
  const regBadge = !reg ? null :
    regDays == null ? <Bdg label="Current" type="success" /> :
    regDays < 0 ? <Bdg label="Overdue" type="danger" /> :
    regDays <= 30 ? <Bdg label="Due soon" type="warning" /> :
    <Bdg label="Current" type="success" />;
  const regDetail = reg
    ? `Expires ${regExpiry ? fmtShort(regExpiry) : '—'}`
    : 'Not set';

  // ── Tax status ────────────────────────────────────────────────────────────
  const tax = taxByVehicle[selectedVehicleId ?? ''];
  const taxDueDate = (tax as any)?.due_date ?? tax?.dueDate ?? null;
  const taxDays = getDays(taxDueDate);
  const taxBadge = !tax ? null :
    taxDays == null ? <Bdg label="Pending" type="neutral" /> :
    taxDays < 0 ? <Bdg label="Overdue" type="danger" /> :
    taxDays <= 30 ? <Bdg label="Due soon" type="warning" /> :
    taxDays <= 90 ? <Bdg label={fmtShort(taxDueDate)} type="warning" /> :
    <Bdg label={fmtShort(taxDueDate)} type="neutral" />;

  // ── Service status ────────────────────────────────────────────────────────
  const svcIntervals = serviceIntervalsByVehicle[selectedVehicleId ?? ''] ?? [];
  const overdueSvc = svcIntervals.filter((iv) => { const e = iv as any; const d = getDays(e.next_due_date ?? iv.nextDueDate); return d != null && d < 0; });
  const dueSoonSvc = svcIntervals.filter((iv) => { const e = iv as any; const d = getDays(e.next_due_date ?? iv.nextDueDate); return d != null && d >= 0 && d <= 30; });
  const mostRecentSvc = svcLogs[0] as any;
  const svcBadge = overdueSvc.length > 0
    ? <Bdg label="Overdue" type="danger" />
    : dueSoonSvc.length > 0
    ? <Bdg label={`${dueSoonSvc.length} due`} type="warning" />
    : <Bdg label="Good" type="success" />;

  // ── Repairs status ────────────────────────────────────────────────────────
  const repairCount = vehicleRepairs.filter((r) => { const e = r as any; const d = e.repair_date ?? r.repairDate; return d && new Date(d).getFullYear() === thisYear(); }).length;
  const repairBadge = repairCount === 0 ? <Bdg label="None" type="success" /> : <Bdg label={`${repairCount} this year`} type="neutral" />;
  const mostRecentRepair = vehicleRepairs[0] as any;

  // ── Inspection status ─────────────────────────────────────────────────────
  const insp = inspectionByVehicle[selectedVehicleId ?? ''];
  const inspExpiry = (insp as any)?.sticker_expiry ?? insp?.stickerExpiry ?? null;
  const inspDays = getDays(inspExpiry);
  const inspBadge = !insp ? <Bdg label="—" /> :
    inspDays == null ? <Bdg label="Current" type="success" /> :
    inspDays < 0 ? <Bdg label="Overdue" type="danger" /> :
    inspDays <= 30 ? <Bdg label="Due soon" type="warning" /> :
    <Bdg label="Current" type="success" />;

  // ── Fuel stats for collapsed row ──────────────────────────────────────────
  const fuelYtd = ytdSum(fuelLogs, 'cost', 'fill_date');
  const lastFuel = fuelLogs[0] as any;
  const fuelBadge = avgMpg ? <Bdg label={`${Number(avgMpg).toFixed(0)} mpg avg`} type="success" /> : null;

  // ── Emergency contacts ────────────────────────────────────────────────────
  const emergencyContacts = emergencyContactsByVehicle[selectedVehicleId ?? ''] ?? [];
  const vehicleVendors = vendors.slice(0, 4);

  const propertyId = selectedPropertyId ?? '';

  // ─────────────────────────────────────────────────────────────────────────
  // LEFT CONTENT
  // ─────────────────────────────────────────────────────────────────────────

  const leftContent = (
    <>
      {/* ── Vehicle Switcher ─────────────────────────────────────────────── */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 8 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 8, flexDirection: 'row' }}>
          {vehicles.map((v) => {
            const ve2 = v as any;
            const sel = v.id === selectedVehicleId;
            return (
              <TouchableOpacity
                key={v.id}
                onPress={() => setSelectedVehicleId(v.id)}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: 6,
                  paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
                  backgroundColor: sel ? Colors.primaryLight : Colors.card,
                  borderWidth: 1, borderColor: sel ? Colors.primary : Colors.border,
                }}
              >
                <Text style={{ fontSize: 14 }}>{ve2.emoji ?? '🚗'}</Text>
                <Text style={{ fontSize: 13, fontWeight: sel ? '700' : '500', color: sel ? Colors.primary : Colors.textPrimary }}>
                  {v.make.split(' ')[0]} '{String(v.year).slice(2)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <TouchableOpacity onPress={() => setActiveModal('addVehicle')}>
          <Text style={{ fontSize: 13, color: Colors.success, fontWeight: '600' }}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* ── Loading / No vehicles state ──────────────────────────────────── */}
      {vehiclesLoading && !vehicle && (
        <View style={{ alignItems: 'center', paddingVertical: 48, backgroundColor: Colors.card, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, marginBottom: 12 }}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={{ fontSize: 14, color: Colors.textSecondary, marginTop: 12 }}>Loading vehicles…</Text>
        </View>
      )}
      {!vehiclesLoading && !vehicle && (
        <View style={{ alignItems: 'center', paddingVertical: 48, backgroundColor: Colors.card, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, marginBottom: 12 }}>
          <Ionicons name="car-outline" size={48} color={Colors.textMuted} />
          <Text style={{ fontSize: 16, fontWeight: '600', color: Colors.textSecondary, marginTop: 12 }}>No vehicles added yet</Text>
          <TouchableOpacity onPress={() => setActiveModal('addVehicle')} style={{ marginTop: 12 }}>
            <Text style={{ fontSize: 14, color: Colors.success, fontWeight: '600' }}>+ Add</Text>
          </TouchableOpacity>
        </View>
      )}

      {vehicle && (
        <>
          {/* ── Hero Card ──────────────────────────────────────────────────── */}
          <View style={{
            backgroundColor: Colors.card, borderRadius: 12, padding: 16, marginBottom: 12,
            borderWidth: 1, borderColor: Colors.border,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <View style={{
                  width: 56, height: 56, borderRadius: 12,
                  backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center',
                }}>
                  <Text style={{ fontSize: 28 }}>{ve?.emoji ?? '🚗'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>
                    '{String(vehicle.year).slice(2)} {vehicle.make} {vehicle.model}
                  </Text>
                  <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 2 }}>
                    {[ve?.state, ve?.license_plate ?? ve?.licensePlate, ve?.trim, ve?.assigned_driver ?? ve?.assignedDriver].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity
                  onPress={() => setActiveModal('editVehicle')}
                  style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: Colors.border }}
                >
                  <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    if (vehicle) deleteVehicle(vehicle.id);
                  }}
                  style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: Colors.border }}
                >
                  <Ionicons name="ellipsis-horizontal" size={14} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* ── 4 Stat Tiles ───────────────────────────────────────────── */}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
              {[
                { label: 'ODOMETER', value: ve?.odometer ? `${parseInt(ve.odometer).toLocaleString()}` : '—', sub: 'mi' },
                { label: 'YTD COST', value: ytdCost ? fmtMoney(ytdCost) : '—' },
                { label: 'AVG MPG', value: avgMpg ? `${Number(avgMpg).toFixed(0)}` : '—', sub: 'mpg' },
                {
                  label: 'WARRANTY',
                  value: warrantyActive ? '✓' : warrantyDate ? '✗' : '—',
                  color: warrantyActive ? Colors.success : warrantyDate ? Colors.danger : Colors.textMuted,
                },
              ].map((stat) => (
                <View key={stat.label} style={{
                  flex: 1, backgroundColor: Colors.background, borderRadius: 8, padding: 10,
                  alignItems: 'center', borderWidth: 1, borderColor: Colors.border,
                }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: stat.color ?? Colors.textPrimary }}>
                    {stat.value}
                    {stat.sub ? <Text style={{ fontSize: 11, fontWeight: '400' }}> {stat.sub}</Text> : null}
                  </Text>
                  <Text style={{ fontSize: 9, color: Colors.textMuted, marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.5 }}>{stat.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* ── Alert Bar ─────────────────────────────────────────────────── */}
          {alerts.length > 0 && (
            <View style={{
              flexDirection: 'row', alignItems: 'center', gap: 8,
              backgroundColor: hasOverdue ? Colors.dangerBg : Colors.warningBg,
              borderRadius: 8, padding: 12, marginBottom: 12,
              borderWidth: 1, borderColor: hasOverdue ? Colors.dangerLight : Colors.warningLight,
            }}>
              <Ionicons name={hasOverdue ? 'warning-outline' : 'time-outline'} size={14} color={hasOverdue ? Colors.danger : Colors.warning} />
              <Text style={{ fontSize: 12, color: hasOverdue ? Colors.danger : Colors.warning, fontWeight: '600', flex: 1 }} numberOfLines={1}>
                {hasOverdue ? '⚠' : '⏰'} {alerts.length} {hasOverdue ? 'overdue' : 'due soon'}: {alertLabel}
              </Text>
            </View>
          )}

          {/* ── FINANCIAL Group ───────────────────────────────────────────── */}
          <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, marginBottom: 12, overflow: 'hidden' }}>
            <GroupHeader
              label="Financial"
              badge={monthlyTotal > 0 ? `${fmtMoney(monthlyTotal)}/mo total` : undefined}
              cols={['Section', 'Details', 'Amount', 'Status']}
              isWeb={isWeb}
            />

            {/* Insurance Row */}
            <VRow
              id="fin-insurance"
              expandedId={expandedSection}
              onToggle={toggleSection}
              iconName="shield-checkmark-outline"
              iconBg={Colors.accentBlueBg}
              iconColor={Colors.accentBlue}
              title="Insurance"
              subtitle={ins ? `${(ins as any)?.provider ?? ins?.provider ?? '—'} · ${(ins as any)?.coverage_type ?? ins?.coverageType ?? '—'}` : 'Not added'}
              detail={(ins as any)?.policy_number ?? ins?.policyNumber ?? '—'}
              amount={ins ? `${fmtMoney((ins as any)?.monthly_cost ?? ins?.monthlyCost)}/mo` : undefined}
              badge={insBadge}
              isWeb={isWeb}
            >
              <InsuranceSection vehicleId={vehicle.id} propertyId={propertyId} isWeb={isWeb} onEdit={() => setActiveModal('insurance')} />
            </VRow>

            {/* Loan Row */}
            <VRow
              id="fin-loan"
              expandedId={expandedSection}
              onToggle={toggleSection}
              iconName="business-outline"
              iconBg={Colors.successBg}
              iconColor={Colors.success}
              title="Loan / Financing"
              subtitle={loan ? `${(loan as any)?.lender ?? '—'} · ${(loan as any)?.apr ?? loan?.apr ?? '—'}% APR` : 'No loan — owned outright'}
              detail={loan ? `Balance ${fmtMoney((loan as any)?.remaining_balance ?? loan?.remainingBalance)}` : '—'}
              amount={loan && loanBalance > 0 ? `${fmtMoney((loan as any)?.monthly_payment ?? loan?.monthlyPayment)}/mo` : undefined}
              badge={loanBadge}
              isWeb={isWeb}
            >
              <LoanSection vehicleId={vehicle.id} propertyId={propertyId} isWeb={isWeb} onEdit={() => setActiveModal('loan')} />
            </VRow>

            {/* Registration Row */}
            <VRow
              id="fin-registration"
              expandedId={expandedSection}
              onToggle={toggleSection}
              iconName="card-outline"
              iconBg={Colors.warningBg}
              iconColor={Colors.warning}
              title="Registration"
              subtitle={reg ? `${(reg as any)?.state ?? reg?.state ?? '—'} · ${(reg as any)?.plate_number ?? reg?.plateNumber ?? '—'}` : 'Not added'}
              detail={regDetail}
              amount={reg ? fmtMoney((reg as any)?.fee ?? reg?.fee) : undefined}
              badge={regBadge}
              isWeb={isWeb}
            >
              <RegistrationSection vehicleId={vehicle.id} propertyId={propertyId} isWeb={isWeb} onEdit={() => setActiveModal('registration')} />
            </VRow>

            {/* Tax Row */}
            <VRow
              id="fin-tax"
              expandedId={expandedSection}
              onToggle={toggleSection}
              iconName="receipt-outline"
              iconBg={Colors.accentBlueBg}
              iconColor={Colors.accentBlue}
              title="Vehicle Tax"
              subtitle={tax ? `${(tax as any)?.jurisdiction ?? '—'}` : 'Not added'}
              detail={tax ? `Due ${fmtDate((tax as any)?.due_date ?? tax?.dueDate)}` : '—'}
              amount={tax ? fmtMoney((tax as any)?.amount_due ?? tax?.amountDue) : undefined}
              badge={taxBadge}
              isWeb={isWeb}
            >
              <TaxSection vehicleId={vehicle.id} propertyId={propertyId} isWeb={isWeb} onEdit={() => setActiveModal('tax')} />
            </VRow>
          </View>

          {/* ── SERVICE & COMPLIANCE Group ─────────────────────────────────── */}
          <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, marginBottom: 12, overflow: 'hidden' }}>
            <GroupHeader
              label="Service & Compliance"
              badge={svcGroupYtd > 0 ? `${fmtMoney(svcGroupYtd)} YTD` : undefined}
              cols={['Section', 'Last Activity', 'Cost YTD', 'Status']}
              isWeb={isWeb}
            />

            {/* Service Row */}
            <VRow
              id="svc-service"
              expandedId={expandedSection}
              onToggle={toggleSection}
              iconName="construct-outline"
              iconBg={Colors.warningBg}
              iconColor={Colors.warning}
              title="Service / Maintenance"
              subtitle={mostRecentSvc
                ? `Last: ${mostRecentSvc.service_name ?? mostRecentSvc.serviceName} ${fmtShort(mostRecentSvc.service_date ?? mostRecentSvc.serviceDate)}`
                : 'No service logged'}
              detail={mostRecentSvc ? fmtDate(mostRecentSvc.service_date ?? mostRecentSvc.serviceDate) : '—'}
              amount={svcYtd > 0 ? fmtMoney(svcYtd) : undefined}
              badge={svcBadge}
              isWeb={isWeb}
            >
              <ServiceSection
                vehicleId={vehicle.id} propertyId={propertyId} isWeb={isWeb}
                onLogService={() => setActiveModal('logService')}
                onEditIntervals={() => setActiveModal('editIntervals')}
              />
            </VRow>

            {/* Repairs Row */}
            <VRow
              id="svc-repairs"
              expandedId={expandedSection}
              onToggle={toggleSection}
              iconName="hammer-outline"
              iconBg={Colors.dangerBg}
              iconColor={Colors.danger}
              title="Repairs"
              subtitle={mostRecentRepair
                ? `Last: ${mostRecentRepair.description} ${fmtShort(mostRecentRepair.repair_date ?? mostRecentRepair.repairDate)}`
                : 'No repairs logged'}
              detail={mostRecentRepair ? fmtDate(mostRecentRepair.repair_date ?? mostRecentRepair.repairDate) : '—'}
              amount={repairYtd > 0 ? fmtMoney(repairYtd) : undefined}
              badge={repairBadge}
              isWeb={isWeb}
            >
              <RepairsSection vehicleId={vehicle.id} propertyId={propertyId} isWeb={isWeb} onLogRepair={() => setActiveModal('logRepair')} />
            </VRow>

            {/* Inspection Row */}
            <VRow
              id="svc-inspection"
              expandedId={expandedSection}
              onToggle={toggleSection}
              iconName="clipboard-outline"
              iconBg={Colors.primaryLight}
              iconColor={Colors.primary}
              title="State Inspection"
              subtitle={insp
                ? `${(insp as any)?.inspection_type ?? insp?.inspectionType ?? '—'} · ${(insp as any)?.result ?? '—'}`
                : 'No inspection recorded'}
              detail={insp ? fmtDate((insp as any)?.inspection_date ?? insp?.inspectionDate) : '—'}
              amount={insp ? fmtMoney((insp as any)?.fee ?? insp?.fee) : undefined}
              badge={inspBadge}
              isWeb={isWeb}
            >
              <InspectionSection vehicleId={vehicle.id} propertyId={propertyId} isWeb={isWeb} onEdit={() => setActiveModal('inspection')} />
            </VRow>

            {/* Fuel Row */}
            <VRow
              id="svc-fuel"
              expandedId={expandedSection}
              onToggle={toggleSection}
              iconName="water-outline"
              iconBg={Colors.accentBlueBg}
              iconColor={Colors.accentBlue}
              title="Fuel / MPG"
              subtitle={avgMpg
                ? `${Number(avgMpg).toFixed(1)} mpg avg · ${fuelYtd > 0 ? fmtMoney(fuelYtd) : '$0'} YTD`
                : 'No fill-ups logged'}
              detail={lastFuel ? fmtDate(lastFuel.fill_date ?? lastFuel.fillDate) : '—'}
              amount={fuelYtd > 0 ? fmtMoney(fuelYtd) : undefined}
              badge={fuelBadge}
              isWeb={isWeb}
            >
              <FuelSection vehicleId={vehicle.id} propertyId={propertyId} isWeb={isWeb} onLogFuelup={() => setActiveModal('logFuelup')} />
            </VRow>
          </View>

          {/* ── Warranty Bar ──────────────────────────────────────────────── */}
          {warrantyDate && (
            <TouchableOpacity
              onPress={() => setActiveModal('editVehicle')}
              style={{
                flexDirection: 'row', alignItems: 'center', gap: 8,
                backgroundColor: warrantyActive ? Colors.successBg : Colors.dangerBg,
                borderRadius: 8, padding: 12, marginBottom: 12,
                borderWidth: 1, borderColor: warrantyActive ? Colors.successLight : Colors.dangerLight,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: warrantyActive ? Colors.success : Colors.danger }}>
                {warrantyActive ? '✓ Warranty active until' : '✗ Warranty expired'} {fmtDate(warrantyDate)}
              </Text>
              {ve?.warranty_mileage && (
                <Text style={{ fontSize: 12, color: warrantyActive ? Colors.success : Colors.danger }}>
                  · {parseInt(ve.warranty_mileage).toLocaleString()} mi
                </Text>
              )}
            </TouchableOpacity>
          )}
        </>
      )}

      {/* ── Add Vehicle Dashed Button ───────────────────────────────────────── */}
      <TouchableOpacity
        onPress={() => setActiveModal('addVehicle')}
        style={{
          borderWidth: 1, borderColor: Colors.success, borderStyle: 'dashed',
          borderRadius: 10, padding: 16, alignItems: 'center', marginBottom: 8,
        }}
      >
        <Text style={{ fontSize: 14, color: Colors.success, fontWeight: '600' }}>+ Add vehicle</Text>
      </TouchableOpacity>
    </>
  );

  // ─────────────────────────────────────────────────────────────────────────
  // RIGHT CONTENT
  // ─────────────────────────────────────────────────────────────────────────

  const rightContent = (
    <View>
      {/* ── Emergency / Roadside ──────────────────────────────────────────── */}
      <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden', marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>🚨 Emergency / Roadside</Text>
          <TouchableOpacity onPress={() => setActiveModal('emergency')}>
            <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>Edit</Text>
          </TouchableOpacity>
        </View>
        <View style={{ padding: 12 }}>
          {emergencyContacts.length === 0 ? (
            <Text style={{ fontSize: 12, color: Colors.textMuted, paddingVertical: 8 }}>Tap Edit to add emergency contacts</Text>
          ) : (
            emergencyContacts.map((c) => {
              const ce = c as any;
              return (
                <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary }}>{c.name}</Text>
                    <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{ce.phone ?? c.phone}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => (ce.phone ?? c.phone) && Linking.openURL(`tel:${ce.phone ?? c.phone}`)}
                    style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Ionicons name="call-outline" size={14} color={Colors.white} />
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>
      </View>

      {/* ── Vendor Directory ──────────────────────────────────────────────── */}
      <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary }}>🏪 Vendor directory</Text>
          <TouchableOpacity>
            <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>View all</Text>
          </TouchableOpacity>
        </View>
        <View style={{ padding: 12 }}>
          {vehicleVendors.length === 0 ? (
            <Text style={{ fontSize: 12, color: Colors.textMuted, paddingVertical: 8 }}>No vendors yet. Add vendors to see them here.</Text>
          ) : (
            vehicleVendors.map((v) => (
              <View key={v.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 8 }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.primary }}>{v.name.charAt(0)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textPrimary }}>{v.name}</Text>
                  <Text style={{ fontSize: 11, color: Colors.textSecondary }}>
                    {v.trade}{v.rating ? ` · ★ ${v.rating}` : ''}
                  </Text>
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

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <TwoColumnLayout leftContent={leftContent} rightContent={rightContent} />

      {/* ── Modals ─────────────────────────────────────────────────────────── */}
      <VehicleFormModal
        visible={activeModal === 'addVehicle' || activeModal === 'editVehicle'}
        vehicle={activeModal === 'editVehicle' ? vehicle : null}
        propertyId={propertyId}
        onClose={() => setActiveModal(null)}
      />

      {vehicle && (
        <>
          <InsuranceModal
            visible={activeModal === 'insurance'}
            vehicleId={vehicle.id}
            propertyId={propertyId}
            existing={ins}
            onClose={() => setActiveModal(null)}
          />
          <LoanModal
            visible={activeModal === 'loan'}
            vehicleId={vehicle.id}
            propertyId={propertyId}
            existing={loan}
            onClose={() => setActiveModal(null)}
          />
          <RegistrationModal
            visible={activeModal === 'registration'}
            vehicleId={vehicle.id}
            propertyId={propertyId}
            existing={reg}
            onClose={() => setActiveModal(null)}
          />
          <TaxModal
            visible={activeModal === 'tax'}
            vehicleId={vehicle.id}
            propertyId={propertyId}
            existing={tax}
            onClose={() => setActiveModal(null)}
          />
          <ServiceLogModal
            visible={activeModal === 'logService'}
            vehicleId={vehicle.id}
            propertyId={propertyId}
            onClose={() => setActiveModal(null)}
          />
          <ServiceIntervalsModal
            visible={activeModal === 'editIntervals'}
            vehicleId={vehicle.id}
            propertyId={propertyId}
            onClose={() => setActiveModal(null)}
          />
          <RepairModal
            visible={activeModal === 'logRepair'}
            vehicleId={vehicle.id}
            propertyId={propertyId}
            onClose={() => setActiveModal(null)}
          />
          <InspectionModal
            visible={activeModal === 'inspection'}
            vehicleId={vehicle.id}
            propertyId={propertyId}
            existing={insp}
            onClose={() => setActiveModal(null)}
          />
          <FuelLogModal
            visible={activeModal === 'logFuelup'}
            vehicleId={vehicle.id}
            propertyId={propertyId}
            prevOdometer={lastFuel ? parseInt(lastFuel.odometer ?? '0') : undefined}
            onClose={() => setActiveModal(null)}
          />
          <EmergencyContactsModal
            visible={activeModal === 'emergency'}
            vehicleId={vehicle.id}
            propertyId={propertyId}
            onClose={() => setActiveModal(null)}
          />
        </>
      )}
    </View>
  );
}
