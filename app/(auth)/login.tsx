import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { Colors } from '../../constants';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');


  async function handleSignIn() {
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setError('');
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) setError(error.message);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Card */}
        <View style={{
          backgroundColor: Colors.card,
          borderRadius: 16,
          padding: 28,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
          elevation: 4,
        }}>
          {/* Logo + Title */}
          <View style={{ alignItems: 'center', marginBottom: 28 }}>
            <View style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              backgroundColor: Colors.primaryLight,
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: 12,
            }}>
              <Ionicons name="home" size={32} color={Colors.primary} />
            </View>
            <Text style={{ fontSize: 24, fontWeight: '700', color: Colors.textPrimary }}>Home and Property Maintenance</Text>
            <Text style={{ fontSize: 14, color: Colors.textSecondary, marginTop: 4 }}>Sign in to your account</Text>
          </View>

          {/* Error */}
          {!!error && (
            <View style={{
              backgroundColor: '#FEF2F2',
              borderRadius: 8,
              padding: 12,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: '#FECACA',
            }}>
              <Text style={{ color: Colors.danger, fontSize: 14 }}>{error}</Text>
            </View>
          )}

          {/* Email */}
          <Text style={{ fontSize: 14, fontWeight: '500', color: Colors.textPrimary, marginBottom: 6 }}>Email</Text>
          <TextInput
            style={{
              borderWidth: 1,
              borderColor: Colors.border,
              borderRadius: 10,
              padding: 12,
              fontSize: 16,
              color: Colors.textPrimary,
              backgroundColor: Colors.background,
              marginBottom: 16,
            }}
            placeholder="you@example.com"
            placeholderTextColor={Colors.textMuted}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />

          {/* Password */}
          <Text style={{ fontSize: 14, fontWeight: '500', color: Colors.textPrimary, marginBottom: 6 }}>Password</Text>
          <TextInput
            style={{
              borderWidth: 1,
              borderColor: Colors.border,
              borderRadius: 10,
              padding: 12,
              fontSize: 16,
              color: Colors.textPrimary,
              backgroundColor: Colors.background,
              marginBottom: 24,
            }}
            placeholder="••••••••"
            placeholderTextColor={Colors.textMuted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
          />

          {/* Sign In Button */}
          <TouchableOpacity
            onPress={handleSignIn}
            disabled={loading}
            style={{
              backgroundColor: loading ? Colors.textMuted : Colors.primary,
              borderRadius: 10,
              padding: 14,
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>Sign In</Text>
            }
          </TouchableOpacity>

          {/* Forgot Password */}
          <TouchableOpacity
            onPress={() => router.push('/(auth)/forgot-password')}
            style={{ alignItems: 'center', marginBottom: 8 }}
          >
            <Text style={{ color: Colors.accent, fontSize: 14 }}>Forgot Password?</Text>
          </TouchableOpacity>
        </View>

        {/* Sign Up Link */}
        <TouchableOpacity
          onPress={() => router.push('/(auth)/signup')}
          style={{ alignItems: 'center', marginTop: 24 }}
        >
          <Text style={{ color: Colors.textSecondary, fontSize: 14 }}>
            Don't have an account?{' '}
            <Text style={{ color: Colors.primary, fontWeight: '600' }}>Sign Up</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
