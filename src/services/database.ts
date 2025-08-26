import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RecordingData } from '../contexts/AudioContext';

// For web, we'll use AsyncStorage as a fallback
// For mobile, we'll use SQLite
let db: any = null;

const initMobileDatabase = async () => {
  const SQLite = require('expo-sqlite');
  db = SQLite.openDatabaseSync('recordings.db');
  
  db.execSync(`
    CREATE TABLE IF NOT EXISTS recordings (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      displayName TEXT NOT NULL,
      uri TEXT NOT NULL,
      duration INTEGER NOT NULL,
      createdAt TEXT NOT NULL
    );
  `);
  
  // Migrate existing recordings to add displayName column
  try {
    db.execSync(`ALTER TABLE recordings ADD COLUMN displayName TEXT`);
  } catch (error) {
    // Column already exists, ignore error
  }
  
  // Update any recordings without displayName
  db.execSync(`
    UPDATE recordings 
    SET displayName = filename 
    WHERE displayName IS NULL OR displayName = ''
  `);
};

const initWebDatabase = async () => {
  // For web, we just need to ensure AsyncStorage is available
  // We'll store recordings as JSON in AsyncStorage
};

export const initDatabase = (): Promise<void> => {
  return new Promise(async (resolve, reject) => {
    try {
      if (Platform.OS === 'web') {
        await initWebDatabase();
      } else {
        await initMobileDatabase();
      }
      resolve();
    } catch (error) {
      reject(error);
    }
  });
};

export const insertRecording = (recording: RecordingData): Promise<void> => {
  return new Promise(async (resolve, reject) => {
    try {
      if (Platform.OS === 'web') {
        // Web fallback using AsyncStorage
        const existingRecordings = await AsyncStorage.getItem('recordings');
        const recordings = existingRecordings ? JSON.parse(existingRecordings) : [];
        recordings.unshift(recording); // Add to beginning for newest first
        await AsyncStorage.setItem('recordings', JSON.stringify(recordings));
      } else {
        // Mobile using SQLite
        const statement = db.prepareSync(
          'INSERT INTO recordings (id, filename, displayName, uri, duration, createdAt) VALUES (?, ?, ?, ?, ?, ?)'
        );
        statement.executeSync([recording.id, recording.filename, recording.displayName, recording.uri, recording.duration, recording.createdAt]);
      }
      resolve();
    } catch (error) {
      reject(error);
    }
  });
};

export const getAllRecordings = (): Promise<RecordingData[]> => {
  return new Promise(async (resolve, reject) => {
    try {
      if (Platform.OS === 'web') {
        // Web fallback using AsyncStorage
        const recordingsData = await AsyncStorage.getItem('recordings');
        const recordings = recordingsData ? JSON.parse(recordingsData) : [];
        resolve(recordings);
      } else {
        // Mobile using SQLite
        const result = db.getAllSync('SELECT * FROM recordings ORDER BY createdAt DESC');
        resolve(result as RecordingData[]);
      }
    } catch (error) {
      reject(error);
    }
  });
};

export const deleteRecording = (id: string): Promise<void> => {
  return new Promise(async (resolve, reject) => {
    try {
      if (Platform.OS === 'web') {
        // Web fallback using AsyncStorage
        const existingRecordings = await AsyncStorage.getItem('recordings');
        const recordings = existingRecordings ? JSON.parse(existingRecordings) : [];
        const filteredRecordings = recordings.filter((r: RecordingData) => r.id !== id);
        await AsyncStorage.setItem('recordings', JSON.stringify(filteredRecordings));
      } else {
        // Mobile using SQLite
        const statement = db.prepareSync('DELETE FROM recordings WHERE id = ?');
        statement.executeSync([id]);
      }
      resolve();
    } catch (error) {
      reject(error);
    }
  });
};

export const updateRecordingName = (id: string, newDisplayName: string): Promise<void> => {
  return new Promise(async (resolve, reject) => {
    try {
      if (Platform.OS === 'web') {
        // Web fallback using AsyncStorage
        const existingRecordings = await AsyncStorage.getItem('recordings');
        const recordings = existingRecordings ? JSON.parse(existingRecordings) : [];
        const updatedRecordings = recordings.map((r: RecordingData) => 
          r.id === id ? { ...r, displayName: newDisplayName } : r
        );
        await AsyncStorage.setItem('recordings', JSON.stringify(updatedRecordings));
      } else {
        // Mobile using SQLite
        const statement = db.prepareSync('UPDATE recordings SET displayName = ? WHERE id = ?');
        statement.executeSync([newDisplayName, id]);
      }
      resolve();
    } catch (error) {
      reject(error);
    }
  });
};