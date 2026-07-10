import { Tabs, usePathname, useRouter } from 'expo-router';
import { View, Text, TouchableOpacity, useWindowDimensions, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants';
import { useEffect, useState } from 'react';
import { Header, PropertySwitcherModal, SearchModal } from '../../components';
import HomePhotosModal from '../../components/dashboard/HomePhotosModal';
import ReminderBellModal from '../../components/reminders/ReminderBellModal';
import { usePropertyStore, useReminderStore } from '../../stores';

const TABS = [
  { name: 'index', href: '/', title: 'HomeMaintenance', icon: 'home-outline' },
  { name: 'finance', href: '/finance', title: 'HomeFinance', icon: 'cash-outline' },
  { name: 'vehicles', href: '/vehicles', title: 'Vehicles', icon: 'car-outline' },
] as const;

function WebTabBar() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <View style={{
      flexDirection: 'row',
      backgroundColor: Colors.headerBg,
      borderBottomWidth: 1,
      borderBottomColor: Colors.border,
      paddingHorizontal: 16,
      alignItems: 'center',
    }}>
      {TABS.map((tab) => {
        const isFocused = tab.name === 'index'
          ? pathname === '/' || pathname === '' || pathname === '/(tabs)'
          : pathname === tab.href;
        return (
          <TouchableOpacity
            key={tab.name}
            onPress={() => router.push(tab.href)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 20,
              paddingVertical: 14,
              borderBottomWidth: 3,
              borderBottomColor: isFocused ? Colors.primary : 'transparent',
              marginBottom: -1,
            }}>
            <Ionicons
              name={tab.icon as any}
              size={18}
              color={isFocused ? Colors.primary : Colors.textSecondary}
            />
            <Text style={{
              fontSize: 14,
              fontWeight: isFocused ? '700' : '500',
              color: isFocused ? Colors.primary : Colors.textSecondary,
            }}>
              {tab.title}
            </Text>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginLeft: 'auto',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 6,
      }}>
        <Ionicons name="add" size={16} color={Colors.textSecondary} />
        <Text style={{ fontSize: 13, color: Colors.textSecondary }}>Add Tab</Text>
      </TouchableOpacity>
    </View>
  );
}

function MobileBottomBar({ state, descriptors, navigation }: any) {
  const iconMap: Record<string, string> = {
    index: 'home-outline',
    finance: 'cash-outline',
    vehicles: 'car-outline',
  };

  return (
    <View style={{
      flexDirection: 'row',
      backgroundColor: Colors.headerBg,
      borderTopWidth: 1,
      borderTopColor: Colors.border,
      paddingBottom: 20,
      paddingTop: 8,
    }}>
      {state.routes.map((route: any, index: number) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        return (
          <TouchableOpacity
            key={route.key}
            onPress={() => navigation.navigate(route.name)}
            style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <Ionicons
              name={(iconMap[route.name] ?? 'home-outline') as any}
              size={22}
              color={isFocused ? Colors.primary : Colors.textMuted}
            />
            <Text style={{
              fontSize: 11,
              color: isFocused ? Colors.primary : Colors.textMuted,
              fontWeight: isFocused ? '600' : '400',
            }}>
              {options.title}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web' || width >= 768;
  const [showPropertySwitcher, setShowPropertySwitcher] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showPhotos, setShowPhotos] = useState(false);
  const [showReminders, setShowReminders] = useState(false);
  const { properties, selectedPropertyId, fetchProperties, loadSelectedFromStorage, selectProperty } = usePropertyStore();
  const { reminders } = useReminderStore();

  useEffect(() => {
    async function init() {
      await fetchProperties();
      await loadSelectedFromStorage();
    }
    init();
  }, []);

  useEffect(() => {
    if (properties.length > 0 && !selectedPropertyId) selectProperty(properties[0].id);
  }, [properties]);
  const selectedProperty = properties.find(p => p.id === selectedPropertyId);

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <Header
        propertyName={selectedProperty?.name ?? 'Select Property'}
        propertyAddress={selectedProperty?.address ?? ''}
        onPropertySwitcherPress={() => setShowPropertySwitcher(true)}
        onSearchPress={() => setShowSearch(true)}
        onPhotosPress={() => setShowPhotos(true)}
        onBellPress={() => setShowReminders(true)}
        reminderCount={reminders.length}
      />

      {isWeb && <WebTabBar />}

      <Tabs
        tabBar={isWeb ? () => null : (props) => <MobileBottomBar {...props} />}
        screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" options={{ title: 'HomeMaintenance' }} />
        <Tabs.Screen name="finance" options={{ title: 'HomeFinance' }} />
        <Tabs.Screen name="vehicles" options={{ title: 'Vehicles' }} />
        <Tabs.Screen name="maintenance" options={{ href: null }} />
      </Tabs>

      <PropertySwitcherModal
        visible={showPropertySwitcher}
        onClose={() => setShowPropertySwitcher(false)}
      />

      <SearchModal
        visible={showSearch}
        onClose={() => setShowSearch(false)}
      />

      <HomePhotosModal
        visible={showPhotos}
        onClose={() => setShowPhotos(false)}
        propertyId={selectedPropertyId}
      />

      <ReminderBellModal
        visible={showReminders}
        onClose={() => setShowReminders(false)}
      />
    </View>
  );
}
