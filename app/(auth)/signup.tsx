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

export default function SignupScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSignUp() {
    setError('');
    if (!fullName || !email || !password || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      setSuccess(true);
    }
  }

  if (success) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', padding: 24 }}>
        <View style={{
          backgroundColor: Colors.card,
          borderRadius: 16,
          padding: 28,
          alignItems: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
          elevation: 4,
        }}>
          <Ionicons name="mail-outline" size={48} color={Colors.primary} style={{ marginBottom: 16 }} />
          <Text style={{ fontSize: 20, fontWeight: '700', color: Colors.textPrimary, marginBottom: 8, textAlign: 'center' }}>
            Check your email
          </Text>
          <Text style={{ fontSize: 14, color: Colors.textSecondary, textAlign: 'center', marginBottom: 24 }}>
            Check your email to confirm your account before signing in.
          </Text>
          <TouchableOpacity
            onPress={() => router.replace('/(auth)/login')}
            style={{ backgroundColor: Colors.primary, borderRadius: 10, padding: 14, width: '100%', alignItems: 'center' }}
          >
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>Back to Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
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
            <Text style={{ fontSize: 14, color: Colors.textSecondary, marginTop: 4 }}>Create your account</Text>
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

          {/* Full Name */}
          <Text style={{ fontSize: 14, fontWeight: '500', color: Colors.textPrimary, marginBottom: 6 }}>Full Name</Text>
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
            placeholder="Jane Smith"
            placeholderTextColor={Colors.textMuted}
            value={fullName}
            onChangeText={setFullName}
            autoComplete="name"
          />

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
              marginBottom: 16,
            }}
            placeholder="••••••••"
            placeholderTextColor={Colors.textMuted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          {/* Confirm Password */}
          <Text style={{ fontSize: 14, fontWeight: '500', color: Colors.textPrimary, marginBottom: 6 }}>Confirm Password</Text>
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
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
          />

          {/* Create Account Button */}
          <TouchableOpacity
            onPress={handleSignUp}
            disabled={loading}
            style={{
              backgroundColor: loading ? Colors.textMuted : Colors.primary,
              borderRadius: 10,
              padding: 14,
              alignItems: 'center',
            }}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>Create Account</Text>
            }
          </TouchableOpacity>
        </View>

        {/* Sign In Link */}
        <TouchableOpacity
          onPress={() => router.push('/(auth)/login')}
          style={{ alignItems: 'center', marginTop: 24 }}
        >
          <Text style={{ color: Colors.textSecondary, fontSize: 14 }}>
            Already have an account?{' '}
            <Text style={{ color: Colors.primary, fontWeight: '600' }}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
