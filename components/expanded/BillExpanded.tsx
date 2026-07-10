import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Image, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants';
import { useBillStore } from '../../stores';

const STATUS_CONFIG: Record<string, { bg: string; color: string }> = {
  Paid: { bg: Colors.successBg, color: Colors.success },
  Late: { bg: Colors.warningBg, color: Colors.warning },
  Missed: { bg: Colors.dangerBg, color: Colors.danger },
};

interface Props {
  bill: any;
  onLogPayment: () => void;
  onToggle: () => void;
}

export default function BillExpanded({ bill, onLogPayment, onToggle }: Props) {
  const { fetchPaymentsForBill, paymentsByBillId, paymentsLoadingByBillId } = useBillStore();
  const [showAll, setShowAll] = useState(false);
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  const nextDue = bill.next_due_date ?? bill.nextDueDate;
  const payments = paymentsByBillId[bill.id] ?? [];
  const isLoading = paymentsLoadingByBillId[bill.id] ?? false;
  const displayPayments = showAll ? payments : payments.slice(0, 5);

  useEffect(() => {
    fetchPaymentsForBill(bill.id);
  }, [bill.id]);

  const fmtDate = (d?: string) =>
    d ? new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : '—';

  const infoFields = [
    { label: 'Vendor', value: bill.vendor_name ?? bill.vendorName },
    { label: 'Frequency', value: bill.frequency ?? 'Monthly' },
    { label: 'Amount', value: `$${Number(bill.amount ?? 0).toFixed(2)}` },
    { label: 'Next Due', value: nextDue ? fmtDate(nextDue) : null },
    { label: 'Payment Method', value: bill.payment_method ?? bill.paymentMethod },
  ].filter(f => f.value);

  return (
    <View>
      {/* Action strip */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', gap: 8,
        paddingHorizontal: 14, paddingVertical: 10,
        borderBottomWidth: 1, borderBottomColor: Colors.border, flexWrap: 'wrap',
        backgroundColor: Colors.card,
      }}>
        <TouchableOpacity
          onPress={onLogPayment}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: Colors.primary }}
        >
          <Ionicons name="add" size={14} color={Colors.white} />
          <Text style={{ fontSize: 12, color: Colors.white, fontWeight: '700' }}>+ Log payment</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push(`/bill/edit?id=${bill.id}` as any)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card }}
        >
          <Ionicons name="create-outline" size={14} color={Colors.textSecondary} />
          <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onToggle}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 8, marginLeft: 'auto' as any }}
        >
          <Ionicons name="chevron-up" size={13} color={Colors.textSecondary} />
          <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>Minimize</Text>
        </TouchableOpacity>
      </View>

      <View style={{ padding: 14, gap: 12 }}>
        {/* Info card */}
        <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, padding: 14 }}>
          <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.textMuted, letterSpacing: 0.5, marginBottom: 10 }}>
            BILL DETAILS
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
            {infoFields.map(f => (
              <View key={f.label} style={{ minWidth: 100 }}>
                <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.textMuted, letterSpacing: 0.4, marginBottom: 2 }}>
                  {f.label.toUpperCase()}
                </Text>
                <Text style={{ fontSize: 13, color: Colors.textPrimary }}>{f.value}</Text>
              </View>
            ))}
          </View>
          {(bill.notes ?? '').length > 0 && (
            <Text style={{ fontSize: 12, color: Colors.textSecondary, fontStyle: 'italic', marginTop: 10 }}>
              {bill.notes}
            </Text>
          )}
        </View>

        {/* Payment history */}
        <View style={{ backgroundColor: Colors.card, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' }}>
          <View style={{
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            paddingHorizontal: 14, paddingVertical: 10,
            borderBottomWidth: 1, borderBottomColor: Colors.border,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.textMuted, letterSpacing: 0.5 }}>
                PAYMENT HISTORY
              </Text>
              {!isLoading && (
                <View style={{ backgroundColor: Colors.background, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, borderWidth: 1, borderColor: Colors.border }}>
                  <Text style={{ fontSize: 10, color: Colors.textSecondary, fontWeight: '600' }}>
                    {payments.length} payment{payments.length !== 1 ? 's' : ''}
                  </Text>
                </View>
              )}
            </View>
            <TouchableOpacity onPress={onLogPayment}>
              <Text style={{ fontSize: 11, fontWeight: '600', color: Colors.success }}>+ Add</Text>
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: 16 }} />
          ) : payments.length === 0 ? (
            <TouchableOpacity onPress={onLogPayment} style={{ paddingHorizontal: 14, paddingVertical: 16, alignItems: 'center' }}>
              <Text style={{ fontSize: 13, color: Colors.textSecondary }}>
                No payments logged yet — tap to record a payment.
              </Text>
            </TouchableOpacity>
          ) : (
            <View>
              {displayPayments.map((p: any, i: number) => {
                const paidDate = p.paid_date ?? p.paidDate;
                const amountPaid = p.amount_paid ?? p.amountPaid ?? 0;
                const status = p.status ?? 'Paid';
                const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.Paid;
                const receiptUri = p.receipt_photo_url ?? p.receiptPhotoUrl;
                return (
                  <View
                    key={p.id}
                    style={{
                      flexDirection: 'row', alignItems: 'center',
                      paddingHorizontal: 14, paddingVertical: 10,
                      borderTopWidth: i === 0 ? 0 : 1, borderTopColor: Colors.border, gap: 8,
                    }}
                  >
                    <Text style={{ flex: 1, fontSize: 12, color: Colors.textSecondary }}>
                      {paidDate ? fmtDate(paidDate) : '—'}
                    </Text>
                    <Text style={{ width: 72, fontSize: 13, fontWeight: '700', color: Colors.textPrimary }}>
                      ${Number(amountPaid).toFixed(2)}
                    </Text>
                    <View style={{ backgroundColor: cfg.bg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: cfg.color }}>{status}</Text>
                    </View>
                    {receiptUri ? (
                      <Image
                        source={{ uri: receiptUri }}
                        style={{ width: 30, height: 30, borderRadius: 4, backgroundColor: Colors.border }}
                        resizeMode="cover"
                      />
                    ) : <View style={{ width: 30 }} />}
                  </View>
                );
              })}
              {payments.length > 5 && (
                <TouchableOpacity
                  onPress={() => setShowAll(v => !v)}
                  style={{ paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.border }}
                >
                  <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>
                    {showAll ? 'Show less ←' : `Show all → (${payments.length - 5} more)`}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
