import React, { useState } from 'react';
import { Alert, StyleSheet, View, TextInput, Text, ActivityIndicator, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Modal } from 'react-native';
import { supabase } from '@/utils/supabase';
import { router, Stack, Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

export default function SignupScreen() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);

  async function sendOTP() {
    if (!name.trim()) {
      Alert.alert('Validation', 'Please enter your name.');
      return;
    }
    if (!email.trim()) {
      Alert.alert('Validation', 'Please enter your email.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email,
      options: {
        data: { full_name: name.trim() },
      },
    });

    if (error) {
      Alert.alert('Error', error.message);
      setLoading(false);
    } else {
      setSuccessModalVisible(true);
      setOtpSent(true);
      setLoading(false);
    }
  }

  async function verifyOTP() {
    setLoading(true);
    const {
      data: { session },
      error,
    } = await supabase.auth.verifyOtp({
      email: email,
      token: code,
      type: 'email',
    });

    if (error) {
      Alert.alert('Error', error.message);
      setLoading(false);
    } else if (session) {
      router.replace('/(tabs)');
    } else {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.topBar}>
          <Text style={styles.appName}>eatme</Text>
        </View>

        <View style={styles.headerContainer}>
          <Text style={styles.titleText}>{otpSent ? 'Enter Code' : 'Sign Up'}</Text>
          <Text style={styles.subtitleText}>
            {otpSent ? 'Check your email for the 8-digit code.' : 'Create an account to get started.'}
          </Text>
        </View>

        <View style={styles.formContainer}>
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Name</Text>
            <TextInput
              style={[styles.input, otpSent && styles.inputDisabled]}
              onChangeText={(text) => setName(text)}
              value={name}
              placeholder="Your Name"
              placeholderTextColor="#a98467"
              autoCapitalize="words"
              editable={!otpSent}
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Email Address</Text>
            <TextInput
              style={[styles.input, otpSent && styles.inputDisabled]}
              onChangeText={(text) => setEmail(text)}
              value={email}
              placeholder="name@example.com"
              placeholderTextColor="#a98467"
              autoCapitalize={'none'}
              keyboardType="email-address"
              editable={!otpSent}
            />
          </View>

          {otpSent && (
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>One-Time Password</Text>
              <TextInput
                style={styles.input}
                onChangeText={(text) => setCode(text)}
                value={code}
                placeholder="12345678"
                placeholderTextColor="#a98467"
                autoCapitalize={'none'}
                keyboardType="number-pad"
              />
            </View>
          )}
          
          {loading ? (
            <ActivityIndicator size="large" color="#adc178" style={styles.loader} />
          ) : (
            <TouchableOpacity 
              style={styles.primaryButton} 
              onPress={() => (otpSent ? verifyOTP() : sendOTP())}
              activeOpacity={0.8}
            >
              <MaterialIcons name={otpSent ? "check" : "mail"} size={20} color="#283618" style={{ marginRight: 8 }} />
              <Text style={styles.primaryButtonText}>{otpSent ? 'Verify OTP' : 'Send OTP'}</Text>
            </TouchableOpacity>
          )}
        </View>

        {!otpSent && (
          <View style={styles.footerContainer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity>
                <Text style={styles.footerLink}>Log In</Text>
              </TouchableOpacity>
            </Link>
          </View>
        )}
      </ScrollView>

      <Modal
        animationType="fade"
        transparent={true}
        visible={successModalVisible}
        onRequestClose={() => setSuccessModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <MaterialIcons name="check-circle-outline" size={48} color="#283618" style={{ marginBottom: 16 }} />
            <Text style={styles.modalTitle}>Success</Text>
            <Text style={styles.modalMessage}>Please check your inbox for the OTP!</Text>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setSuccessModalVisible(false)}>
              <Text style={styles.modalButtonText}>Okay</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0ead2',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  topBar: {
    alignItems: 'center',
    marginBottom: 60,
  },
  appName: {
    fontSize: 36,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: '#283618',
    letterSpacing: -1,
  },
  headerContainer: {
    marginBottom: 40,
  },
  titleText: {
    fontSize: 36,
    fontWeight: '800',
    color: '#283618',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitleText: {
    fontSize: 16,
    color: '#606c38',
    lineHeight: 24,
  },
  formContainer: {
    gap: 20,
  },
  inputWrapper: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#283618',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginLeft: 4,
  },
  input: {
    height: 60,
    backgroundColor: '#e6e0c8',
    borderRadius: 16,
    paddingHorizontal: 20,
    fontSize: 16,
    color: '#283618',
  },
  inputDisabled: {
    opacity: 0.6,
  },
  loader: {
    marginTop: 24,
  },
  primaryButton: {
    backgroundColor: '#adc178',
    height: 60,
    borderRadius: 30,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    shadowColor: '#a98467',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryButtonText: {
    color: '#283618',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  footerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
  },
  footerText: {
    color: '#606c38',
    fontSize: 15,
  },
  footerLink: {
    color: '#283618',
    fontSize: 15,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(40, 54, 24, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#f0ead2',
    borderRadius: 24,
    padding: 32,
    width: '100%',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: '#283618',
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 16,
    color: '#606c38',
    textAlign: 'center',
    marginBottom: 24,
  },
  modalButton: {
    backgroundColor: '#283618',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 100,
    width: '100%',
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#f0ead2',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
