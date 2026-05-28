import { useState, useEffect } from 'react';
import { View, Image, TouchableOpacity, Modal, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';

type Props = {
  photos: string[];
  initialIndex?: number;
  onClose: () => void;
};

export default function PhotoViewerModal({ photos, initialIndex = 0, onClose }: Props) {
  const [index, setIndex] = useState(initialIndex);

  useEffect(() => { setIndex(initialIndex); }, [initialIndex]);

  if (!photos.length) return null;

  const canPrev = index > 0;
  const canNext = index < photos.length - 1;

  return (
    <Modal visible animationType="fade" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', alignItems: 'center' }}>

        {/* Close */}
        <TouchableOpacity onPress={onClose} style={{ position: 'absolute', top: 48, right: 20, zIndex: 10 }}>
          <Ionicons name="close-circle" size={34} color={Colors.white} />
        </TouchableOpacity>

        {/* Counter */}
        {photos.length > 1 && (
          <Text style={{ position: 'absolute', top: 56, alignSelf: 'center', color: Colors.white, fontSize: 13, fontWeight: '600', zIndex: 10 }}>
            {index + 1} / {photos.length}
          </Text>
        )}

        {/* Photo — tap closes */}
        <TouchableOpacity onPress={onClose} activeOpacity={1} style={{ width: '92%', height: '75%' }}>
          <Image source={{ uri: photos[index] }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
        </TouchableOpacity>

        {/* Prev arrow */}
        {canPrev && (
          <TouchableOpacity
            onPress={() => setIndex(i => i - 1)}
            style={{ position: 'absolute', left: 16, padding: 14, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 28 }}>
            <Ionicons name="chevron-back" size={28} color={Colors.white} />
          </TouchableOpacity>
        )}

        {/* Next arrow */}
        {canNext && (
          <TouchableOpacity
            onPress={() => setIndex(i => i + 1)}
            style={{ position: 'absolute', right: 16, padding: 14, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 28 }}>
            <Ionicons name="chevron-forward" size={28} color={Colors.white} />
          </TouchableOpacity>
        )}
      </View>
    </Modal>
  );
}
