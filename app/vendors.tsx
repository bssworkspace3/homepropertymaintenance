import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  Linking, useWindowDimensions, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '../constants';
import { useVendorStore, usePropertyStore, useRepairStore } from '../stores';

const FILTER_CHIPS = [
  { label: 'All', value: '' },
  { label: 'Home', value: 'home' },
  { label: 'HVAC', value: 'HVAC Tech' },
  { label: 'Plumbing', value: 'Plumber' },
  { label: 'Electrical', value: 'Electrician' },
  { label: 'Lawn', value: 'Landscaper' },
  { label: 'Security', value: 'Security' },
  { label: 'Vehicles', value: 'vehicle' },
  { label: 'Other', value: 'Other' },
];

export default function VendorsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { vendors, fetchVendors, deleteVendor } = useVendorStore();
  const { selectedPropertyId } = usePropertyStore();
  const { repairs, fetchRepairs } = useRepairStore();

  const [activeFilter, setActiveFilter] = useState('');

  useEffect(() => {
    if (selectedPropertyId) {
      fetchVendors(selectedPropertyId);
      fetchRepairs(selectedPropertyId);
    }
  }, [selectedPropertyId]);

  const filteredVendors = vendors.filter(v => {
    return activeFilter === '' || v.trade === activeFilter || v.category === activeFilter;
  });

  const getRepairCount = (vendorId: string) =>
    (repairs as any[]).filter(r => r.vendor_id === vendorId).length;

  const handleCall = (phone?: string) => {
    if (phone) Linking.openURL(`tel:${phone}`);
  };

  const handleMessage = (phone?: string) => {
    if (phone) Linking.openURL(`sms:${phone}`);
  };

  const handleDelete = (vendor: any) => {
    Alert.alert(
      'Delete Vendor',
      `Are you sure you want to delete ${vendor.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteVendor(vendor.id),
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>

      {/* Screen Header */}
      <View style={{
        backgroundColor: Colors.headerBg,
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
      }}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary, flex: 1 }}>
          Vendor Directory
        </Text>
        <TouchableOpacity
          onPress={() => router.push('/vendor/add')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: Colors.primary,
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: 8,
          }}>
          <Ionicons name="add" size={16} color="white" />
          <Text style={{ color: 'white', fontSize: 13, fontWeight: '600' }}>
            + Add
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>

        {/* Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {FILTER_CHIPS.map((chip) => (
              <TouchableOpacity
                key={chip.value}
                onPress={() => setActiveFilter(chip.value)}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 7,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: activeFilter === chip.value ? Colors.primary : Colors.border,
                  backgroundColor: activeFilter === chip.value ? Colors.primaryLight : Colors.card,
                }}>
                <Text style={{
                  fontSize: 13,
                  color: activeFilter === chip.value ? Colors.primary : Colors.textSecondary,
                  fontWeight: activeFilter === chip.value ? '600' : '400',
                }}>
                  {chip.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Vendor Count */}
        <Text style={{
          fontSize: 13,
          color: Colors.textMuted,
          marginBottom: 12,
        }}>
          {filteredVendors.length} vendor{filteredVendors.length !== 1 ? 's' : ''} found
        </Text>

        {/* Vendor List */}
        {filteredVendors.length === 0 ? (
          <View style={{
            alignItems: 'center',
            paddingVertical: 48,
            gap: 12,
          }}>
            <Ionicons name="people-outline" size={48} color={Colors.textMuted} />
            <Text style={{ fontSize: 16, fontWeight: '600', color: Colors.textSecondary }}>
              No vendors found
            </Text>
            <Text style={{ fontSize: 14, color: Colors.textMuted, textAlign: 'center' }}>
              {'Add your first vendor using the button above'}
            </Text>
          </View>
        ) : (
          <View style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 12,
          }}>
            {filteredVendors.map((vendor) => {
              const repairCount = getRepairCount(vendor.id);
              return (
                <TouchableOpacity
                  key={vendor.id}
                  onPress={() => router.push(`/vendor/detail?id=${vendor.id}`)}
                  style={{
                    width: width >= 1024 ? '31%' : width >= 768 ? '47%' : '100%',
                    backgroundColor: Colors.card,
                    borderRadius: 12,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    shadowColor: '#000',
                    shadowOpacity: 0.05,
                    shadowRadius: 6,
                    elevation: 2,
                  }}>

                  {/* Vendor Card Top Row */}
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: 12,
                  }}>
                    {/* Avatar */}
                    <View style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: Colors.primaryLight,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <Text style={{
                        fontSize: 20,
                        fontWeight: '700',
                        color: Colors.primary,
                      }}>
                        {vendor.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>

                    {/* Name + Trade */}
                    <View style={{ flex: 1 }}>
                      <Text style={{
                        fontSize: 15,
                        fontWeight: '700',
                        color: Colors.textPrimary,
                      }}>
                        {vendor.name}
                      </Text>
                      <View style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        marginTop: 2,
                      }}>
                        <View style={{
                          backgroundColor: Colors.primaryLight,
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                          borderRadius: 10,
                        }}>
                          <Text style={{
                            fontSize: 11,
                            color: Colors.primary,
                            fontWeight: '600',
                          }}>
                            {vendor.trade}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* Star Rating */}
                  {vendor.rating && (
                    <View style={{
                      flexDirection: 'row',
                      gap: 2,
                      marginBottom: 8,
                    }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Ionicons
                          key={star}
                          name={star <= (vendor.rating ?? 0) ? 'star' : 'star-outline'}
                          size={14}
                          color={Colors.warning}
                        />
                      ))}
                    </View>
                  )}

                  {/* Phone */}
                  {vendor.phone && (
                    <Text style={{
                      fontSize: 13,
                      color: Colors.textSecondary,
                      marginBottom: 6,
                    }}>
                      📞 {vendor.phone}
                    </Text>
                  )}

                  {/* Notes preview */}
                  {vendor.notes && (
                    <Text
                      numberOfLines={2}
                      style={{
                        fontSize: 12,
                        color: Colors.textMuted,
                        marginBottom: 8,
                      }}>
                      {vendor.notes}
                    </Text>
                  )}

                  {/* Used X times */}
                  <Text style={{
                    fontSize: 12,
                    color: Colors.textMuted,
                    marginBottom: 12,
                  }}>
                    Used {repairCount} time{repairCount !== 1 ? 's' : ''}
                  </Text>

                  {/* Action Buttons */}
                  <View style={{
                    flexDirection: 'row',
                    gap: 8,
                    borderTopWidth: 1,
                    borderTopColor: Colors.border,
                    paddingTop: 12,
                  }}>
                    <TouchableOpacity
                      onPress={() => handleCall(vendor.phone)}
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 4,
                        backgroundColor: Colors.primaryLight,
                        paddingVertical: 8,
                        borderRadius: 8,
                      }}>
                      <Ionicons name="call-outline" size={14} color={Colors.primary} />
                      <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '600' }}>
                        Call
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleMessage(vendor.phone)}
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 4,
                        backgroundColor: Colors.background,
                        paddingVertical: 8,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: Colors.border,
                      }}>
                      <Ionicons name="chatbubble-outline" size={14} color={Colors.textSecondary} />
                      <Text style={{ fontSize: 12, color: Colors.textSecondary, fontWeight: '600' }}>
                        Message
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleDelete(vendor)}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 8,
                        backgroundColor: Colors.dangerBg,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 1,
                        borderColor: Colors.dangerLight,
                      }}>
                      <Ionicons name="trash-outline" size={14} color={Colors.danger} />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

    </View>
  );
}
