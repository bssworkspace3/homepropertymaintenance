import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useVendorStore, usePropertyStore } from '../../stores';
import { supabase } from '../../lib/supabase';

type Props = { visible: boolean; onClose: () => void; };

const TRADE_OPTIONS = [
  'Plumber', 'Electrician', 'HVAC Tech', 'Carpenter',
  'Painter', 'Landscaper', 'Roofer', 'General Contractor',
  'Mechanic', 'Tire Shop', 'Auto Electrician', 'Detailer',
  'Cleaner', 'Pest Control', 'Security', 'Other',
];

const CATEGORY_OPTIONS = [
  { value: 'home', label: 'Home' },
  { value: 'vehicle', label: 'Vehicle' },
];

export default function AddVendorModal({ visible, onClose }: Props) {
  const [name, setName] = useState('');
  const [trade, setTrade] = useState('Plumber');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [category, setCategory] = useState('home');
  const [rating, setRating] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { addVendor } = useVendorStore();
  const { selectedPropertyId } = usePropertyStore();

  const handleSave = async () => {
    if (!name.trim()) { setError('Name is required'); return; }
    if (!selectedPropertyId) { setError('No property selected'); return; }

    setLoading(true);
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      await addVendor({
        name: name.trim(),
        trade,
        phone: phone.trim(),
        email: email.trim(),
        notes: notes.trim(),
        category: category as any,
        rating,
        propertyId: selectedPropertyId,
      });
      resetAndClose();
    } catch {
      setError('Failed to save vendor');
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    setName(''); setTrade('Plumber'); setPhone('');
    setEmail(''); setNotes(''); setCategory('home');
    setRating(5); setError(''); onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={resetAndClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{
          backgroundColor: Colors.card,
          borderRadius: 16,
          width: '95%',
          maxWidth: 560,
          maxHeight: '85%',
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 20,
          elevation: 10,
          overflow: 'hidden',
        }}>
          <View style={{
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            paddingHorizontal: 20, paddingVertical: 16,
            borderBottomWidth: 1, borderBottomColor: Colors.border,
            backgroundColor: Colors.headerBg,
          }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>
              Add Vendor
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TouchableOpacity
                onPress={handleSave}
                disabled={loading}
                style={{ paddingHorizontal: 16, paddingVertical: 7, borderRadius: 8, backgroundColor: Colors.primary, opacity: loading ? 0.7 : 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {loading && <ActivityIndicator size="small" color="white" />}
                <Text style={{ fontSize: 13, color: 'white', fontWeight: '700' }}>{loading ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={resetAndClose}
                style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={18} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>

            {error ? <Text style={{ color: Colors.danger, marginBottom: 12, fontSize: 13 }}>{error}</Text> : null}

            <Text style={labelStyle}>Name *</Text>
            <TextInput value={name} onChangeText={setName} placeholder="e.g. John's Plumbing" placeholderTextColor={Colors.textMuted} style={inputStyle} />

            <Text style={labelStyle}>Trade</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {TRADE_OPTIONS.map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setTrade(t)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                      borderRadius: 20,
                      borderWidth: 1,
                      borderColor: trade === t ? Colors.primary : Colors.border,
                      backgroundColor: trade === t ? Colors.primaryLight : Colors.card,
                    }}>
                    <Text style={{
                      fontSize: 13,
                      color: trade === t ? Colors.primary : Colors.textSecondary,
                      fontWeight: trade === t ? '600' : '400',
                    }}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <Text style={labelStyle}>Category</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              {CATEGORY_OPTIONS.map((c) => (
                <TouchableOpacity
                  key={c.value}
                  onPress={() => setCategory(c.value)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: category === c.value ? Colors.primary : Colors.border,
                    backgroundColor: category === c.value ? Colors.primaryLight : Colors.card,
                  }}>
                  <Text style={{
                    fontSize: 13,
                    color: category === c.value ? Colors.primary : Colors.textSecondary,
                    fontWeight: category === c.value ? '600' : '400',
                  }}>
                    {c.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={labelStyle}>Phone</Text>
            <TextInput value={phone} onChangeText={setPhone} placeholder="5551234567" placeholderTextColor={Colors.textMuted} style={inputStyle} keyboardType="phone-pad" />

            <Text style={labelStyle}>Email</Text>
            <TextInput value={email} onChangeText={setEmail} placeholder="vendor@email.com" placeholderTextColor={Colors.textMuted} style={inputStyle} keyboardType="email-address" autoCapitalize="none" />

            <Text style={labelStyle}>Rating</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setRating(star)}>
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={28}
                    color={star <= rating ? Colors.warning : Colors.textMuted}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={labelStyle}>Notes</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Any additional notes..."
              placeholderTextColor={Colors.textMuted}
              style={[inputStyle, { height: 80, textAlignVertical: 'top' }]}
              multiline
            />

          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const labelStyle = { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 6, marginTop: 4 };
const inputStyle = { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.background, marginBottom: 14 };
