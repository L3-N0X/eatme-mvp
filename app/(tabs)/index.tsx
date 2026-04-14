import { HelloWave } from '@/components/hello-wave';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Link } from 'expo-router';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const { user } = useAuth();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.appBar}>
        <Text style={styles.appName}>eatme</Text>
        <Link href="/settings" asChild>
          <TouchableOpacity activeOpacity={0.8} style={styles.menuButton}>
            <MaterialIcons name="menu" size={28} color="#283618" />
          </TouchableOpacity>
        </Link>
      </View>

      <View style={styles.content}>
        <ThemedView style={styles.titleContainer}>
          <ThemedText type="title" style={styles.welcomeText}>
            Hallo, {user?.user_metadata?.full_name || 'User'}!
          </ThemedText>
          <HelloWave />
        </ThemedView>

        <Link href="/(tabs)/groceries" asChild>
          <TouchableOpacity activeOpacity={0.8} style={styles.cardContainer}>
            <View style={styles.cardHeader}>
              <MaterialIcons name="kitchen" size={24} color="#f0ead2" />
              <ThemedText type="subtitle" style={styles.cardTitle}>
                My Fridge
              </ThemedText>
            </View>
            <ThemedText style={styles.cardText}>
              View and manage all the groceries you currently have in your fridge.
            </ThemedText>
          </TouchableOpacity>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0ead2',
  },
  appBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: '#283618',
    letterSpacing: -1,
  },
  menuButton: {
    padding: 8,
    marginRight: -8,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  titleContainer: {
    marginBottom: 32,
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  welcomeText: {
    fontSize: 26,
    color: '#283618',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  cardContainer: {
    backgroundColor: '#283618',
    padding: 20,
    borderRadius: 24,
    gap: 8,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    color: '#f0ead2',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  cardText: {
    color: '#dde5b6',
    lineHeight: 22,
  },
});
