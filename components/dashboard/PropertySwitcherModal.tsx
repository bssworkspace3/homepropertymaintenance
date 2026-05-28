import { useState } from 'react';
import {
  View, Text, TouchableOpacity, Modal,
  ScrollView, ActivityIndicator, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { usePropertyStore } from '../../stores';
import AddPropertyModal from './AddPropertyModal';
import EditPropertyModal from './EditPropertyModal';

type Props = {
  visible: boolean;
  onClose: () => void;
};

const PROPERTY_TYPE_ICONS: Record<string, string> = {
  primary: 'home-outline',
  rental: 'key-outline',
  vacation: 'sunny-outline',
  commercial: 'business-outline',
  other: 'ellipsis-horizontal-outline',
};

const PROPERTY_TYPE_LABELS: Record<string, string> = {
  primary: 'Primary Residence',
  rental: 'Rental Property',
  vacation: 'Vacation Home',
  commercial: 'Commercial',
  other: 'Other',
};

export default function PropertySwitcherModal({ visible, onClose }: Props) {
  const {
    properties,
    selectedPropertyId,
    selectProperty,
    loading,
  } = usePropertyStore();

  const [showAddProperty, setShowAddProperty] = useState(false);
  const [editPropertyId, setEditPropertyId] = useState<string | null>(null);
  const [showEditProperty, setShowEditProperty] = useState(false);

  const handleSelect = async (id: string) => {
    await selectProperty(id);
    onClose();
  };

  return (
    <>
      <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
        <View style={{
          flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
          justifyContent: 'center', alignItems: 'center', padding: 16,
        }}>
          <View style={{
            backgroundColor: Colors.card, borderRadius: 16,
            width: '95%', maxWidth: 480, maxHeight: '80%',
            shadowColor: '#000', shadowOpacity: 0.25,
            shadowRadius: 20, elevation: 10, overflow: 'hidden',
          }}>
            {/* Header */}
            <View style={{
              flexDirection: 'row', alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 20, paddingVertical: 16,
              borderBottomWidth: 1, borderBottomColor: Colors.border,
              backgroundColor: Colors.headerBg,
            }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>
                My Properties
              </Text>
              <TouchableOpacity
                onPress={onClose}
                style={{
                  width: 32, height: 32, borderRadius: 16,
                  backgroundColor: Colors.background,
                  alignItems: 'center', justifyContent: 'center',
                  borderWidth: 1, borderColor: Colors.border,
                }}>
                <Ionicons name="close" size={16} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
              {loading ? (
                <ActivityIndicator size="large" color={Colors.primary} style={{ marginVertical: 32 }} />
              ) : (
                <>
                  {properties.map((property: any) => {
                    const isSelected = selectedPropertyId === property.id;
                    const typeIcon = PROPERTY_TYPE_ICONS[property.type ?? 'primary'] ?? 'home-outline';
                    const typeLabel = PROPERTY_TYPE_LABELS[property.type ?? 'primary'] ?? 'Property';

                    return (
                      <TouchableOpacity
                        key={property.id}
                        onPress={() => handleSelect(property.id)}
                        style={{
                          flexDirection: 'row', alignItems: 'center',
                          padding: 14, borderRadius: 12, marginBottom: 8,
                          borderWidth: 2,
                          borderColor: isSelected ? Colors.primary : Colors.border,
                          backgroundColor: isSelected ? Colors.primaryLight : Colors.card,
                          gap: 12,
                        }}>
                        {/* Property photo or icon */}
                        <View style={{
                          width: 52, height: 52, borderRadius: 10,
                          backgroundColor: isSelected ? Colors.primary + '20' : Colors.background,
                          alignItems: 'center', justifyContent: 'center',
                          overflow: 'hidden',
                        }}>
                          {property.photo_url ? (
                            <Image
                              source={{ uri: property.photo_url }}
                              style={{ width: 52, height: 52 }}
                              resizeMode="cover"
                            />
                          ) : (
                            <Ionicons
                              name={typeIcon as any}
                              size={24}
                              color={isSelected ? Colors.primary : Colors.textSecondary}
                            />
                          )}
                        </View>

                        {/* Property info */}
                        <View style={{ flex: 1 }}>
                          <Text style={{
                            fontSize: 15, fontWeight: '700',
                            color: isSelected ? Colors.primary : Colors.textPrimary,
                            marginBottom: 2,
                          }}>
                            {property.name}
                          </Text>
                          <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                            {property.address}
                            {property.city ? `, ${property.city}` : ''}
                            {property.state ? ` ${property.state}` : ''}
                          </Text>
                          <View style={{
                            flexDirection: 'row', alignItems: 'center',
                            gap: 4, marginTop: 4,
                          }}>
                            <Ionicons name={typeIcon as any} size={11} color={Colors.textMuted} />
                            <Text style={{ fontSize: 11, color: Colors.textMuted }}>
                              {typeLabel}
                            </Text>
                          </View>
                        </View>

                        {/* Edit pencil + radio */}
                        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
                          <TouchableOpacity
                            onPress={() => {
                              setEditPropertyId(property.id);
                              setShowEditProperty(true);
                            }}
                            style={{
                              width: 32, height: 32, borderRadius: 8,
                              backgroundColor: Colors.background,
                              alignItems: 'center', justifyContent: 'center',
                              borderWidth: 1, borderColor: Colors.border,
                            }}>
                            <Ionicons name="pencil-outline" size={15} color={Colors.textSecondary} />
                          </TouchableOpacity>

                          {isSelected ? (
                            <View style={{
                              width: 24, height: 24, borderRadius: 12,
                              backgroundColor: Colors.primary,
                              alignItems: 'center', justifyContent: 'center',
                            }}>
                              <Ionicons name="checkmark" size={14} color="white" />
                            </View>
                          ) : (
                            <View style={{
                              width: 24, height: 24, borderRadius: 12,
                              borderWidth: 2, borderColor: Colors.border,
                            }} />
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}

                  {/* Add New Property button */}
                  <TouchableOpacity
                    onPress={() => setShowAddProperty(true)}
                    style={{
                      flexDirection: 'row', alignItems: 'center',
                      justifyContent: 'center', gap: 8,
                      padding: 14, borderRadius: 12,
                      borderWidth: 1.5, borderColor: Colors.primary,
                      borderStyle: 'dashed', marginTop: 4,
                    }}>
                    <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
                    <Text style={{
                      fontSize: 14, color: Colors.primary, fontWeight: '600',
                    }}>
                      Add New Property
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Property Modal */}
      <AddPropertyModal
        visible={showAddProperty}
        onClose={() => setShowAddProperty(false)}
        onSaved={() => {
          setShowAddProperty(false);
        }}
      />

      <EditPropertyModal
        visible={showEditProperty}
        propertyId={editPropertyId}
        onClose={() => {
          setShowEditProperty(false);
          setEditPropertyId(null);
        }}
        onDeleted={() => {
          setShowEditProperty(false);
          setEditPropertyId(null);
        }}
      />
    </>
  );
}
