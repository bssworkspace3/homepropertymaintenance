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

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleReset() {
    if (!email) {
      setError('Please enter your email address.');
      return;
    }
    setError('');
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      setSuccess(true);
    }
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
          {/* Header */}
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
              <Ionicons name="lock-closed-outline" size={32} color={Colors.primary} />
            </View>
            <Text style={{ fontSize: 24, fontWeight: '700', color: Colors.textPrimary }}>Reset Password</Text>
            <Text style={{ fontSize: 14, color: Colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
              Enter your email and we'll send you a reset link
            </Text>
          </View>

          {/* Success */}
          {success && (
            <View style={{
              backgroundColor: '#F0FDF4',
              borderRadius: 8,
              padding: 12,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: '#BBF7D0',
            }}>
              <Text style={{ color: Colors.success, fontSize: 14 }}>
                Password reset link sent — check your email.
              </Text>
            </View>
          )}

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
              marginBottom: 24,
            }}
            placeholder="you@example.com"
            placeholderTextColor={Colors.textMuted}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            editable={!success}
          />

          {/* Send Button */}
          {!success && (
            <TouchableOpacity
              onPress={handleReset}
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
                : <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>Send Reset Link</Text>
              }
            </TouchableOpacity>
          )}

          {/* Back to Login */}
          <TouchableOpacity
            onPress={() => router.replace('/(auth)/login')}
            style={{ alignItems: 'center' }}
          >
            <Text style={{ color: Colors.accent, fontSize: 14 }}>← Back to Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
