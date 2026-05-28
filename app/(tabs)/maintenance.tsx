import { View, Text } from 'react-native';
import { Colors } from '../../constants';

export default function MaintenanceTab() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
      <Text style={{ fontSize: 18, color: Colors.textSecondary }}>Maintenance - Coming Soon</Text>
    </View>
  );
}
