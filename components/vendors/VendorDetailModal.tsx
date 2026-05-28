import { useState } from 'react';
import {
  View, Text, TouchableOpacity, Modal, ScrollView,
  TextInput, ActivityIndicator, Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useVendorStore } from '../../stores';
import type { Vendor } from '../../lib/types';

type Props = { visible: boolean; vendor: Vendor | null; onClose: () => void };

const TRADE_OPTIONS = [
  'Plumber', 'Electrician', 'HVAC Tech', 'Carpenter',
  'Painter', 'Landscaper', 'Roofer', 'General Contractor',
  'Mechanic', 'Tire Shop', 'Auto Electrician', 'Detailer',
  'Cleaner', 'Pest Control', 'Security', 'Other',
];

export default function VendorDetailModal({ visible, vendor, onClose }: Props) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [trade, setTrade] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [category, setCategory] = useState<'home' | 'vehicle'>('home');
  const [rating, setRating] = useState(5);

  const { updateVendor, deleteVendor } = useVendorStore();

  const startEdit = () => {
    if (!vendor) return;
    setName(vendor.name);
    setTrade(vendor.trade);
    setPhone(vendor.phone ?? '');
    setEmail(vendor.email ?? '');
    setNotes(vendor.notes ?? '');
    setCategory(vendor.category);
    setRating(vendor.rating ?? 5);
    setEditing(true);
  };

  const handleSave = async () => {
    if (!vendor || !name.trim()) return;
    setLoading(true);
    try {
      await updateVendor(vendor.id, {
        name: name.trim(), trade,
        phone: phone.trim(), email: email.trim(),
        notes: notes.trim(), category, rating,
      });
      setEditing(false);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!vendor) return;
    setLoading(true);
    try {
      await deleteVendor(vendor.id);
      handleClose();
    } finally {
      setLoading(false);
      setConfirmDelete(false);
    }
  };

  const handleClose = () => {
    setEditing(false);
    setConfirmDelete(false);
    onClose();
  };

  if (!vendor) return null;

  const v = vendor;

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={handleClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{
          backgroundColor: Colors.card, borderRadius: 16,
          width: '95%', maxWidth: 460, maxHeight: '88%',
          overflow: 'hidden',
          shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20, elevation: 10,
        }}>
          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.headerBg, gap: 10 }}>
            <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: Colors.primary }}>{v.name.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.textPrimary }} numberOfLines={1}>{editing ? 'Edit Vendor' : v.name}</Text>
              <Text style={{ fontSize: 11, color: Colors.textSecondary }}>{v.trade}</Text>
            </View>
            {!editing && (
              <TouchableOpacity onPress={startEdit} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="pencil-outline" size={13} color={Colors.textSecondary} />
                <Text style={{ fontSize: 11, color: Colors.textSecondary, fontWeight: '600' }}>Edit</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleClose} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={17} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 18 }}>
            {editing ? (
              <>
                <Text style={label}>Name *</Text>
                <TextInput value={name} onChangeText={setName} style={input} placeholderTextColor={Colors.textMuted} />

                <Text style={label}>Trade</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                  <View style={{ flexDirection: 'row', gap: 7 }}>
                    {TRADE_OPTIONS.map((t) => (
                      <TouchableOpacity key={t} onPress={() => setTrade(t)} style={{ paddingHorizontal: 11, paddingVertical: 5, borderRadius: 20, borderWidth: 1, borderColor: trade === t ? Colors.primary : Colors.border, backgroundColor: trade === t ? Colors.primaryLight : Colors.card }}>
                        <Text style={{ fontSize: 11, color: trade === t ? Colors.primary : Colors.textSecondary, fontWeight: trade === t ? '600' : '400' }}>{t}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>

                <Text style={label}>Category</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                  {(['home', 'vehicle'] as const).map((c) => (
                    <TouchableOpacity key={c} onPress={() => setCategory(c)} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: category === c ? Colors.primary : Colors.border, backgroundColor: category === c ? Colors.primaryLight : Colors.card }}>
                      <Text style={{ fontSize: 12, color: category === c ? Colors.primary : Colors.textSecondary, fontWeight: category === c ? '600' : '400' }}>{c === 'home' ? 'Home' : 'Vehicle'}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={label}>Phone</Text>
                <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" style={input} placeholderTextColor={Colors.textMuted} />

                <Text style={label}>Email</Text>
                <TextInput value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" style={input} placeholderTextColor={Colors.textMuted} />

                <Text style={label}>Rating</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <TouchableOpacity key={s} onPress={() => setRating(s)}>
                      <Ionicons name={s <= rating ? 'star' : 'star-outline'} size={24} color={s <= rating ? Colors.warning : Colors.textMuted} />
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={label}>Notes</Text>
                <TextInput value={notes} onChangeText={setNotes} multiline style={[input, { height: 70, textAlignVertical: 'top' }]} placeholderTextColor={Colors.textMuted} />

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                  <TouchableOpacity onPress={() => setEditing(false)} style={{ flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary }}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleSave} disabled={loading} style={{ flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: Colors.primary, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6, opacity: loading ? 0.7 : 1 }}>
                    {loading && <ActivityIndicator size="small" color="white" />}
                    <Text style={{ fontSize: 13, fontWeight: '600', color: 'white' }}>{loading ? 'Saving...' : 'Save'}</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                {/* Stars */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 14 }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Ionicons key={s} name={s <= (v.rating ?? 0) ? 'star' : 'star-outline'} size={17} color={s <= (v.rating ?? 0) ? Colors.warning : Colors.textMuted} />
                  ))}
                  <View style={{ marginLeft: 8, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, backgroundColor: v.category === 'vehicle' ? '#DBEAFE' : Colors.primaryLight }}>
                    <Text style={{ fontSize: 10, fontWeight: '600', color: v.category === 'vehicle' ? '#1D4ED8' : Colors.primary }}>
                      {v.category === 'vehicle' ? 'Vehicle' : 'Home'}
                    </Text>
                  </View>
                </View>

                {/* Contact rows */}
                {v.phone ? (
                  <TouchableOpacity onPress={() => Linking.openURL(`tel:${v.phone}`)} style={contactRow}>
                    <View style={[contactIcon, { backgroundColor: '#DCFCE7' }]}>
                      <Ionicons name="call-outline" size={15} color="#16A34A" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={contactLabel}>Phone</Text>
                      <Text style={contactValue}>{v.phone}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={13} color={Colors.textMuted} />
                  </TouchableOpacity>
                ) : null}

                {v.email ? (
                  <TouchableOpacity onPress={() => Linking.openURL(`mailto:${v.email}`)} style={contactRow}>
                    <View style={[contactIcon, { backgroundColor: '#DBEAFE' }]}>
                      <Ionicons name="mail-outline" size={15} color="#2563EB" />
                    </View>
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
                  <Text style={{ fontSize: 12, color: Colors.textMuted, textAlign: 'center', paddingVertical: 18 }}>
                    No contact details — tap Edit to add
                  </Text>
                )}

                {/* Delete */}
                <View style={{ marginTop: 20 }}>
                  {confirmDelete ? (
                    <View style={{ backgroundColor: '#FEF2F2', borderRadius: 10, padding: 12, gap: 10 }}>
                      <Text style={{ fontSize: 13, color: '#B91C1C', fontWeight: '600', textAlign: 'center' }}>Delete this vendor?</Text>
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <TouchableOpacity onPress={() => setConfirmDelete(false)} style={{ flex: 1, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' }}>
                          <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary }}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleDelete} disabled={loading} style={{ flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: '#EF4444', alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
                          {loading && <ActivityIndicator size="small" color="white" />}
                          <Text style={{ fontSize: 12, fontWeight: '700', color: 'white' }}>Delete</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity onPress={() => setConfirmDelete(true)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#FCA5A5' }}>
                      <Ionicons name="trash-outline" size={13} color="#EF4444" />
                      <Text style={{ fontSize: 12, fontWeight: '600', color: '#EF4444' }}>Delete Vendor</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const label = { fontSize: 12, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 5, marginTop: 2 };
const input = { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, color: Colors.textPrimary, backgroundColor: Colors.background, marginBottom: 12 };
const contactRow: any = { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border };
const contactIcon: any = { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' };
const contactLabel = { fontSize: 10, color: Colors.textMuted };
const contactValue = { fontSize: 13, fontWeight: '600' as const, color: Colors.textPrimary };
