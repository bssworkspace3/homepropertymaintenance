import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../constants';
import ApplianceModal from '../components/tasks/ApplianceModal';

export default function AppliancesScreen() {
  const router = useRouter();
  const { categoryId } = useLocalSearchParams<{ categoryId?: string }>();

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <ApplianceModal
        visible={true}
        categoryId={categoryId ?? null}
        onClose={() => router.back()}
        screenMode
      />
    </View>
  );
}
