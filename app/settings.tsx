import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { supabase } from '@/utils/supabase';
import { Stack, router } from 'expo-router';

export default function SettingsScreen() {
  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace('/(auth)/login');
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Settings', headerShadowVisible: false, headerStyle: { backgroundColor: '#f0ead2' }, headerTintColor: '#283618' }} />
      
      <View style={styles.content}>
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut} activeOpacity={0.8}>
          <Text style={styles.signOutButtonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0ead2',
  },
  content: {
    padding: 24,
  },
  signOutButton: {
    backgroundColor: '#6c584c',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 24,
    alignItems: 'center',
  },
  signOutButtonText: {
    color: '#f0ead2',
    fontWeight: '700',
    fontSize: 16,
  },
});
