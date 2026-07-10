import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Linking, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useVendorStore } from '../../stores';
import ScreenHeader from '../../components/common/ScreenHeader';
import ConfirmDeleteModal from '../../components/finance/ConfirmDeleteModal';

const TRADE_OPTIONS = [
  'Plumber', 'Electrician', 'HVAC Tech', 'Carpenter',
  'Painter', 'Landscaper', 'Roofer', 'General Contractor',
  'Mechanic', 'Tire Shop', 'Auto Electrician', 'Detailer',
  'Cleaner', 'Pest Control', 'Security', 'Other',
];

export default function VendorDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vendors, updateVendor, deleteVendor } = useVendorStore();
  const vendor = vendors.find(v => v.id === id);

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [name, setName] = useState('');
  const [trade, setTrade] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [category, setCategory] = useState<'home' | 'vehicle'>('home');
  const [rating, setRating] = useState(5);

  useEffect(() => {
    if (vendor) {
      setName(vendor.name); setTrade(vendor.trade);
      setPhone(vendor.phone ?? ''); setEmail(vendor.email ?? '');
      setNotes(vendor.notes ?? ''); setCategory(vendor.category);
      setRating(vendor.rating ?? 5);
    }
  }, [id]);

  const handleSave = async () => {
    if (!vendor || !name.trim()) return;
    setLoading(true);
    try {
      await updateVendor(vendor.id, { name: name.trim(), trade, phone: phone.trim(), email: email.trim(), notes: notes.trim(), category, rating });
      setEditing(false);
    } finally { setLoading(false); }
  };

  const doDelete = async () => {
    if (!vendor) return;
    setShowConfirmDelete(false);
    try {
      await deleteVendor(vendor.id);
      router.back();
    } catch (err: any) {
      Alert.alert('Error', err?.message ?? 'Failed to delete vendor');
    }
  };

  if (!vendor) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <ScreenHeader title="Vendor Details" onBack={() => router.back()} breadcrumbs={['Vendors']} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: Colors.textMuted }}>Vendor not found</Text></View>
      </View>
    );
  }

  const v = vendor;

  return (
    <>
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <ScreenHeader
          title={editing ? 'Edit Vendor' : v.name}
          onBack={() => { if (editing) { setEditing(false); } else { router.back(); } }}
          breadcrumbs={['Vendors']}
          rightElement={
            editing ? (
              <TouchableOpacity onPress={handleSave} disabled={loading} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primary, opacity: loading ? 0.7 : 1, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                {loading && <ActivityIndicator size="small" color="white" />}
                <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>{loading ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => setEditing(true)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="pencil-outline" size={14} color={Colors.textSecondary} />
                <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary }}>Edit</Text>
              </TouchableOpacity>
            )
          }
        />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
          {editing ? (
            <>
              <Text style={lbl}>Name *</Text>
              <TextInput value={name} onChangeText={setName} style={inp} placeholderTextColor={Colors.textMuted} />

              <Text style={lbl}>Trade</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                <View style={{ flexDirection: 'row', gap: 7 }}>
                  {TRADE_OPTIONS.map(t => (
                    <TouchableOpacity key={t} onPress={() => setTrade(t)} style={{ paddingHorizontal: 11, paddingVertical: 5, borderRadius: 20, borderWidth: 1, borderColor: trade === t ? Colors.primary : Colors.border, backgroundColor: trade === t ? Colors.primaryLight : Colors.card }}>
                      <Text style={{ fontSize: 11, color: trade === t ? Colors.primary : Colors.textSecondary, fontWeight: trade === t ? '600' : '400' }}>{t}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              <Text style={lbl}>Category</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                {(['home', 'vehicle'] as const).map(c => (
                  <TouchableOpacity key={c} onPress={() => setCategory(c)} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: category === c ? Colors.primary : Colors.border, backgroundColor: category === c ? Colors.primaryLight : Colors.card }}>
                    <Text style={{ fontSize: 12, color: category === c ? Colors.primary : Colors.textSecondary, fontWeight: category === c ? '600' : '400' }}>{c === 'home' ? 'Home' : 'Vehicle'}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={lbl}>Phone</Text>
              <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" style={inp} placeholderTextColor={Colors.textMuted} />

              <Text style={lbl}>Email</Text>
              <TextInput value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" style={inp} placeholderTextColor={Colors.textMuted} />

              <Text style={lbl}>Rating</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                {[1, 2, 3, 4, 5].map(s => (
                  <TouchableOpacity key={s} onPress={() => setRating(s)}>
                    <Ionicons name={s <= rating ? 'star' : 'star-outline'} size={24} color={s <= rating ? Colors.warning : Colors.textMuted} />
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={lbl}>Notes</Text>
              <TextInput value={notes} onChangeText={setNotes} multiline style={[inp, { height: 70, textAlignVertical: 'top' }]} placeholderTextColor={Colors.textMuted} />
            </>
          ) : (
            <>
              {/* Avatar + trade + category badge */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 20, fontWeight: '800', color: Colors.primary }}>{v.name.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>{v.name}</Text>
                  <Text style={{ fontSize: 13, color: Colors.textSecondary, marginTop: 2 }}>{v.trade}</Text>
                </View>
                <View style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, backgroundColor: v.category === 'vehicle' ? Colors.accentBlueBg : Colors.primaryLight }}>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: v.category === 'vehicle' ? Colors.accentBlue2 : Colors.primary }}>{v.category === 'vehicle' ? 'Vehicle' : 'Home'}</Text>
                </View>
              </View>

              {/* Stars */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 16 }}>
                {[1, 2, 3, 4, 5].map(s => (<Ionicons key={s} name={s <= (v.rating ?? 0) ? 'star' : 'star-outline'} size={17} color={s <= (v.rating ?? 0) ? Colors.warning : Colors.textMuted} />))}
              </View>

              {v.phone ? (
                <TouchableOpacity onPress={() => Linking.openURL(`tel:${v.phone}`)} style={contactRow}>
                  <View style={[contactIcon, { backgroundColor: Colors.successGreenBg }]}><Ionicons name="call-outline" size={15} color={Colors.successGreen} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={contactLabel}>Phone</Text>
                    <Text style={contactValue}>{v.phone}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={13} color={Colors.textMuted} />
                </TouchableOpacity>
              ) : null}

              {v.email ? (
                <TouchableOpacity onPress={() => Linking.openURL(`mailto:${v.email}`)} style={contactRow}>
                  <View style={[contactIcon, { backgroundColor: Colors.accentBlueBg }]}><Ionicons name="mail-outline" size={15} color={Colors.accent} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={contactLabel}>Email</Text>
                    <Text style={contactValue}>{v.email}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={13} color={Colors.textMuted} />
                </TouchableOpacity>
              ) : null}

              {v.notes ? (
                <View style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.border }}>
                  <Text style={contactLabel}>Notes</Text>
                  <Text style={{ fontSize: 13, color: Colors.textPrimary, lineHeight: 19, marginTop: 2 }}>{v.notes}</Text>
                </View>
              ) : null}

              {!v.phone && !v.email && !v.notes && (
                <Text style={{ fontSize: 12, color: Colors.textMuted, textAlign: 'center', paddingVertical: 18 }}>No contact details — tap Edit to add</Text>
              )}

              <View style={{ marginTop: 24 }}>
                <TouchableOpacity onPress={() => setShowConfirmDelete(true)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: Colors.dangerLight }}>
                  <Ionicons name="trash-outline" size={13} color={Colors.danger} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.danger }}>Delete Vendor</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </View>

      <ConfirmDeleteModal visible={showConfirmDelete} message={`Are you sure you want to delete "${v.name}"?`} onConfirm={doDelete} onCancel={() => setShowConfirmDelete(false)} />
    </>
  );
}

const lbl = { fontSize: 12, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 5, marginTop: 2 };
const inp = { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, color: Colors.textPrimary, backgroundColor: Colors.background, marginBottom: 12 };
const contactRow: any = { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border };
const contactIcon: any = { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' };
const contactLabel = { fontSize: 10, color: Colors.textMuted };
const contactValue = { fontSize: 13, fontWeight: '600' as const, color: Colors.textPrimary };
