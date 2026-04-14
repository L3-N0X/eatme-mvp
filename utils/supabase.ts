import { AppState } from 'react-native';
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as SQLite from 'expo-sqlite';

// Open a database synchronously
const db = SQLite.openDatabaseSync('supabase-auth.db');

// Initialize the table if it doesn't exist
db.execSync(`
  CREATE TABLE IF NOT EXISTS session_store (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT
  );
`);

const ExpoSQLiteStorage = {
  getItem: (key: string): string | null => {
    try {
      const result = db.getFirstSync<{ value: string }>(
        'SELECT value FROM session_store WHERE key = ?',
        [key]
      );
      return result ? result.value : null;
    } catch (e) {
      console.error('Error reading session from sqlite:', e);
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      db.runSync(
        'INSERT OR REPLACE INTO session_store (key, value) VALUES (?, ?)',
        key,
        value
      );
    } catch (e) {
      console.error('Error writing session to sqlite:', e);
    }
  },
  removeItem: (key: string): void => {
    try {
      db.runSync('DELETE FROM session_store WHERE key = ?', key);
    } catch (e) {
      console.error('Error removing session from sqlite:', e);
    }
  },
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSQLiteStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
