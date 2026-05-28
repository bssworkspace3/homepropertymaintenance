import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, useWindowDimensions, Alert, Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useVehicleStore, usePropertyStore, useVendorStore } from '../../stores';
import { supabase } from '../../lib/supabase';
import AddVendorModal from '../../components/vendors/AddVendorModal';
import { useRouter } from 'expo-router';

const VEHICLE_TRADES = ['Mechanic', 'Tire Shop', 'Auto Electrician', 'Detailer', 'Tow Service'];

export default function VehiclesScreen() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { vehicles, fetchVehicles, addVehicle, deleteVehicle } = useVehicleStore();
  const { selectedPropertyId } = usePropertyStore();
  const { vendors, fetchVendors } = useVendorStore();

  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [insuranceExpiry, setInsuranceExpiry] = useState('');
  const [registrationExpiry, setRegistrationExpiry] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState('');

  useEffect(() => {
    if (selectedPropertyId) {
      fetchVehicles(selectedPropertyId);
      fetchVendors(selectedPropertyId);
    }
  }, [selectedPropertyId]);

  const vehicleVendors = vendors.filter(v =>
    VEHICLE_TRADES.includes(v.trade) || v.category === 'vehicle'
  );

  const getDaysUntil = (dateStr?: string) => {
    if (!dateStr) return null;
    const diff = new Date(dateStr).getTime() - new Date().getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const getExpiryColor = (days: number | null) => {
    if (days === null) return Colors.textMuted;
    if (days < 0) return Colors.danger;
    if (days <= 30) return Colors.warning;
    return Colors.success;
  };

  const getExpiryLabel = (days: number | null, dateStr?: string) => {
    if (!dateStr) return 'Not set';
    if (days === null) return dateStr;
    if (days < 0) return `Expired ${Math.abs(days)} days ago`;
    if (days === 0) return 'Expires today';
    if (days <= 30) return `Expires in ${days} days`;
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const handleAddVehicle = async () => {
    if (!make.trim() || !model.trim()) { setAddError('Make and model are required'); return; }
    if (!selectedPropertyId) return;
    setAddLoading(true);
    setAddError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      await addVehicle({
        make: make.trim(),
        model: model.trim(),
        year: year ? parseInt(year) : new Date().getFullYear(),
        licensePlate: licensePlate.trim(),
        insuranceExpiry: insuranceExpiry.trim() || undefined,
        registrationExpiry: registrationExpiry.trim() || undefined,
        propertyId: selectedPropertyId,
      });
      setMake(''); setModel(''); setYear('');
      setLicensePlate(''); setInsuranceExpiry('');
      setRegistrationExpiry(''); setShowAddVehicle(false);
    } catch {
      setAddError('Failed to add vehicle');
    } finally {
      setAddLoading(false);
    }
  };

  const handleDeleteVehicle = (vehicle: any) => {
    Alert.alert(
      'Delete Vehicle',
      `Remove ${vehicle.year} ${vehicle.make} ${vehicle.model}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteVehicle(vehicle.id) },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>

        {/* Page Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 20,
        }}>
          <Text style={{ fontSize: 22, fontWeight: '700', color: Colors.textPrimary }}>
            My Vehicles
          </Text>
          <TouchableOpacity
            onPress={() => setShowAddVehicle(true)}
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
              Add Vehicle
            </Text>
          </TouchableOpacity>
        </View>

        {/* Vehicle Cards */}
        {vehicles.length === 0 ? (
          <View style={{
            alignItems: 'center',
            paddingVertical: 48,
            backgroundColor: Colors.card,
            borderRadius: 12,
            marginBottom: 20,
            gap: 12,
          }}>
            <Ionicons name="car-outline" size={48} color={Colors.textMuted} />
            <Text style={{ fontSize: 16, fontWeight: '600', color: Colors.textSecondary }}>
              No vehicles added yet
            </Text>
            <Text style={{ fontSize: 14, color: Colors.textMuted }}>
              Tap "Add Vehicle" to get started
            </Text>
          </View>
        ) : (
          <View style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 20,
          }}>
            {(vehicles as any[]).map((vehicle) => {
              const insuranceDays = getDaysUntil(vehicle.insurance_expiry);
              const registrationDays = getDaysUntil(vehicle.registration_expiry);
              return (
                <View
                  key={vehicle.id}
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

                  {/* Vehicle Header */}
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={{
                        width: 44,
                        height: 44,
                        borderRadius: 10,
                        backgroundColor: Colors.primaryLight,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <Ionicons name="car-outline" size={22} color={Colors.primary} />
                      </View>
                      <View>
                        <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textPrimary }}>
                          {vehicle.year} {vehicle.make}
                        </Text>
                        <Text style={{ fontSize: 14, color: Colors.textSecondary }}>
                          {vehicle.model}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity onPress={() => handleDeleteVehicle(vehicle)}>
                      <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                    </TouchableOpacity>
                  </View>

                  {/* License Plate */}
                  {vehicle.license_plate && (
                    <View style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      marginBottom: 12,
                      backgroundColor: Colors.background,
                      padding: 8,
                      borderRadius: 6,
                    }}>
                      <Ionicons name="card-outline" size={14} color={Colors.textSecondary} />
                      <Text style={{ fontSize: 13, color: Colors.textSecondary }}>
                        {vehicle.license_plate}
                      </Text>
                    </View>
                  )}

                  {/* Insurance Status */}
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: Colors.border,
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="shield-checkmark-outline" size={14} color={Colors.textSecondary} />
                      <Text style={{ fontSize: 13, color: Colors.textSecondary }}>Insurance</Text>
                    </View>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: getExpiryColor(insuranceDays),
                    }}>
                      {getExpiryLabel(insuranceDays, vehicle.insurance_expiry)}
                    </Text>
                  </View>

                  {/* Registration Status */}
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 8,
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="document-text-outline" size={14} color={Colors.textSecondary} />
                      <Text style={{ fontSize: 13, color: Colors.textSecondary }}>Registration</Text>
                    </View>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: getExpiryColor(registrationDays),
                    }}>
                      {getExpiryLabel(registrationDays, vehicle.registration_expiry)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Vendor Directory Card — Vehicle Trades Only */}
        <Text style={{
          fontSize: 18,
          fontWeight: '700',
          color: Colors.textPrimary,
          marginBottom: 12,
        }}>
          Vehicle Service Vendors
        </Text>
        <View style={{
          backgroundColor: Colors.card,
          borderRadius: 12,
          borderWidth: 2,
          borderColor: Colors.vendorCardBorder,
          padding: 16,
          marginBottom: 20,
          shadowColor: '#000',
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 2,
        }}>
          {/* Vendor Card Header */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="people-outline" size={20} color={Colors.vendorCardBorder} />
              <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.textPrimary }}>
                Vendor Directory
              </Text>
              <View style={{
                backgroundColor: '#F3F0FF',
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 10,
              }}>
                <Text style={{ fontSize: 11, color: Colors.vendorCardBorder, fontWeight: '600' }}>
                  Vehicles
                </Text>
              </View>
            </View>
            <Ionicons name="ellipsis-horizontal" size={20} color={Colors.textMuted} />
          </View>

          {/* Vehicle Vendor Rows */}
          {vehicleVendors.length === 0 ? (
            <View style={{ paddingVertical: 20, alignItems: 'center', gap: 8 }}>
              <Ionicons name="construct-outline" size={32} color={Colors.textMuted} />
              <Text style={{ fontSize: 14, color: Colors.textMuted, textAlign: 'center' }}>
                No vehicle service vendors yet
              </Text>
              <Text style={{ fontSize: 12, color: Colors.textMuted, textAlign: 'center' }}>
                Add mechanics, tire shops and other auto service vendors
              </Text>
            </View>
          ) : (
            vehicleVendors.slice(0, 3).map((vendor) => (
              <View key={vendor.id} style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border,
                gap: 10,
              }}>
                <View style={{
                  width: 40, height: 40, borderRadius: 20,
                  backgroundColor: Colors.primaryLight,
                  justifyContent: 'center', alignItems: 'center',
                }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.primary }}>
                    {vendor.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.textPrimary }}>
                    {vendor.name}
                  </Text>
                  <Text style={{ fontSize: 12, color: Colors.textSecondary }}>{vendor.trade}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => vendor.phone && Linking.openURL(`tel:${vendor.phone}`)}
                  style={{
                    width: 32, height: 32, borderRadius: 16,
                    backgroundColor: Colors.primary,
                    justifyContent: 'center', alignItems: 'center',
                    marginRight: 6,
                  }}>
                  <Ionicons name="call-outline" size={14} color="white" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => vendor.phone && Linking.openURL(`sms:${vendor.phone}`)}
                  style={{
                    width: 32, height: 32, borderRadius: 16,
                    backgroundColor: Colors.textPrimary,
                    justifyContent: 'center', alignItems: 'center',
                  }}>
                  <Ionicons name="chatbubble-outline" size={14} color="white" />
                </TouchableOpacity>
              </View>
            ))
          )}

          {/* Add Vehicle Vendor + View All */}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <TouchableOpacity
              onPress={() => setShowAddVendor(true)}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                paddingVertical: 8,
                borderWidth: 1,
                borderColor: Colors.vendorCardBorder,
                borderRadius: 8,
                borderStyle: 'dashed',
              }}>
              <Ionicons name="add" size={14} color={Colors.vendorCardBorder} />
              <Text style={{ fontSize: 13, color: Colors.vendorCardBorder, fontWeight: '600' }}>
                Add Vendor
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/vendors')}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '600' }}>
                View All →
              </Text>
            </TouchableOpacity>
          </View>
        </View>

      </ScrollView>

      {/* Add Vehicle Bottom Sheet */}
      {showAddVehicle && (
        <View style={{
          position: 'absolute',
          bottom: 0, left: 0, right: 0,
          backgroundColor: Colors.card,
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          padding: 24,
          maxHeight: '85%',
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 20,
          elevation: 10,
        }}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 20,
            }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.textPrimary }}>
                Add Vehicle
              </Text>
              <TouchableOpacity onPress={() => setShowAddVehicle(false)}>
                <Ionicons name="close" size={24} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {addError ? (
              <Text style={{ color: Colors.danger, marginBottom: 12, fontSize: 13 }}>
                {addError}
              </Text>
            ) : null}

            {[
              { label: 'Make *', value: make, setter: setMake, placeholder: 'e.g. Toyota' },
              { label: 'Model *', value: model, setter: setModel, placeholder: 'e.g. Camry' },
              { label: 'Year', value: year, setter: setYear, placeholder: '2022', keyboard: 'numeric' },
              { label: 'License Plate', value: licensePlate, setter: setLicensePlate, placeholder: 'ABC-1234' },
              { label: 'Insurance Expiry (YYYY-MM-DD)', value: insuranceExpiry, setter: setInsuranceExpiry, placeholder: '2026-12-31' },
              { label: 'Registration Expiry (YYYY-MM-DD)', value: registrationExpiry, setter: setRegistrationExpiry, placeholder: '2026-10-31' },
            ].map((field) => (
              <View key={field.label}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 6 }}>
                  {field.label}
                </Text>
                <TextInput
                  value={field.value}
                  onChangeText={field.setter}
                  placeholder={field.placeholder}
                  placeholderTextColor={Colors.textMuted}
                  keyboardType={(field.keyboard as any) ?? 'default'}
                  style={{
                    borderWidth: 1,
                    borderColor: Colors.border,
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    fontSize: 14,
                    color: Colors.textPrimary,
                    backgroundColor: Colors.background,
                    marginBottom: 14,
                  }}
                />
              </View>
            ))}

            <TouchableOpacity
              onPress={handleAddVehicle}
              disabled={addLoading}
              style={{
                backgroundColor: Colors.primary,
                paddingVertical: 14,
                borderRadius: 10,
                alignItems: 'center',
                marginBottom: 12,
                opacity: addLoading ? 0.7 : 1,
              }}>
              <Text style={{ color: 'white', fontSize: 15, fontWeight: '700' }}>
                {addLoading ? 'Saving...' : 'Save Vehicle'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowAddVehicle(false)}
              style={{ alignItems: 'center' }}>
              <Text style={{ color: Colors.textSecondary, fontSize: 14 }}>Cancel</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      {/* Add Vendor Modal — pre-filtered to vehicle trades */}
      <AddVendorModal
        visible={showAddVendor}
        onClose={() => setShowAddVendor(false)}
      />
    </View>
  );
}
