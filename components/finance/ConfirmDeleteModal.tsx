import { View, Text, TouchableOpacity, Modal } from 'react-native';
import { Colors } from '../../constants';

type Props = {
  visible: boolean;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmDeleteModal({ visible, message, onConfirm, onCancel }: Props) {
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <View style={{ backgroundColor: Colors.card, borderRadius: 16, width: '100%', maxWidth: 360, padding: 24, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 20, elevation: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: 10 }}>Confirm Delete</Text>
          <Text style={{ fontSize: 14, color: Colors.textSecondary, lineHeight: 20, marginBottom: 24 }}>{message}</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity onPress={onCancel} style={{ flex: 1, paddingVertical: 11, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.textSecondary }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onConfirm} style={{ flex: 1, paddingVertical: 11, borderRadius: 8, backgroundColor: Colors.danger, alignItems: 'center' }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.white }}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
