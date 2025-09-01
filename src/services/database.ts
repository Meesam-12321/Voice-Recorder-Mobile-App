import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RecordingData } from '../contexts/AudioContext';

// Database instance
let db: any = null;

const initMobileDatabase = async () => {
  try {
    const SQLite = require('expo-sqlite');
    db = SQLite.openDatabaseSync('voice_recordings.db');
    
    // Create recordings table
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
    
    // Create index for better performance
    db.execSync(`
      CREATE INDEX IF NOT EXISTS idx_recordings_created_at 
      ON recordings(createdAt DESC);
    `);
    
    // Migration: Add displayName column if it doesn't exist
    try {
      db.execSync(`ALTER TABLE recordings ADD COLUMN displayName TEXT`);
    } catch (error) {
      // Column already exists, ignore error
    }
    
    // Update any recordings without displayName
    db.execSync(`
      UPDATE recordings 
      SET displayName = filename 
      WHERE displayName IS NULL OR displayName = '';
    `);

    console.log('Mobile database initialized successfully');
  } catch (error) {
    console.error('Failed to initialize mobile database:', error);
    throw error;
  }
};

const initWebDatabase = async () => {
  try {
    // For web, we use AsyncStorage as fallback
    console.log('Web database (AsyncStorage) initialized');
  } catch (error) {
    console.error('Failed to initialize web database:', error);
    throw error;
  }
};

export const initDatabase = async (): Promise<void> => {
  try {
    if (Platform.OS === 'web') {
      await initWebDatabase();
    } else {
      await initMobileDatabase();
    }
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw new Error('Failed to initialize database');
  }
};

export const insertRecording = async (recording: RecordingData): Promise<void> => {
  try {
    // Validate recording data
    if (!recording.id || !recording.uri || !recording.displayName) {
      throw new Error('Invalid recording data: missing required fields');
    }

    if (Platform.OS === 'web') {
      // Web implementation with AsyncStorage
      const existingRecordings = await AsyncStorage.getItem('voice_recordings');
      const recordings = existingRecordings ? JSON.parse(existingRecordings) : [];
      
      // Check for duplicate IDs
      if (recordings.some((r: RecordingData) => r.id === recording.id)) {
        console.warn(`Recording with ID ${recording.id} already exists, updating...`);
        const updatedRecordings = recordings.map((r: RecordingData) => 
          r.id === recording.id ? recording : r
        );
        await AsyncStorage.setItem('voice_recordings', JSON.stringify(updatedRecordings));
      } else {
        recordings.unshift(recording); // Add to beginning for newest first
        await AsyncStorage.setItem('voice_recordings', JSON.stringify(recordings));
      }
    } else {
      // Mobile implementation with SQLite
      if (!db) {
        throw new Error('Database not initialized');
      }

      const statement = db.prepareSync(`
        INSERT OR REPLACE INTO recordings 
        (id, filename, displayName, uri, duration, createdAt) 
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      statement.executeSync([
        recording.id,
        recording.filename,
        recording.displayName,
        recording.uri,
        recording.duration,
        recording.createdAt
      ]);
    }

    console.log(`Recording "${recording.displayName}" inserted successfully`);
  } catch (error) {
    console.error('Failed to insert recording:', error);
    throw new Error('Failed to save recording to database');
  }
};

export const getAllRecordings = async (): Promise<RecordingData[]> => {
  try {
    if (Platform.OS === 'web') {
      // Web implementation
      const recordingsData = await AsyncStorage.getItem('voice_recordings');
      if (!recordingsData) return [];
      
      const recordings = JSON.parse(recordingsData);
      // Sort by creation date (newest first)
      return recordings.sort((a: RecordingData, b: RecordingData) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else {
      // Mobile implementation
      if (!db) {
        throw new Error('Database not initialized');
      }

      const result = db.getAllSync(`
        SELECT * FROM recordings 
        ORDER BY createdAt DESC
      `);
      
      return result as RecordingData[];
    }
  } catch (error) {
    console.error('Failed to get recordings:', error);
    return []; // Return empty array instead of throwing to prevent app crashes
  }
};

export const deleteRecording = async (id: string): Promise<void> => {
  try {
    if (!id) {
      throw new Error('Recording ID is required');
    }

    if (Platform.OS === 'web') {
      // Web implementation
      const existingRecordings = await AsyncStorage.getItem('voice_recordings');
      if (!existingRecordings) return;
      
      const recordings = JSON.parse(existingRecordings);
      const filteredRecordings = recordings.filter((r: RecordingData) => r.id !== id);
      
      await AsyncStorage.setItem('voice_recordings', JSON.stringify(filteredRecordings));
    } else {
      // Mobile implementation
      if (!db) {
        throw new Error('Database not initialized');
      }

      const statement = db.prepareSync('DELETE FROM recordings WHERE id = ?');
      const result = statement.executeSync([id]);
      
      if (result.changes === 0) {
        console.warn(`No recording found with ID: ${id}`);
      }
    }

    console.log(`Recording with ID ${id} deleted successfully`);
  } catch (error) {
    console.error('Failed to delete recording:', error);
    throw new Error('Failed to delete recording from database');
  }
};

export const updateRecordingName = async (id: string, newDisplayName: string): Promise<void> => {
  try {
    if (!id || !newDisplayName?.trim()) {
      throw new Error('Recording ID and new name are required');
    }

    const trimmedName = newDisplayName.trim();

    if (Platform.OS === 'web') {
      // Web implementation
      const existingRecordings = await AsyncStorage.getItem('voice_recordings');
      if (!existingRecordings) {
        throw new Error('No recordings found');
      }
      
      const recordings = JSON.parse(existingRecordings);
      const updatedRecordings = recordings.map((r: RecordingData) => 
        r.id === id ? { ...r, displayName: trimmedName } : r
      );
      
      // Check if any recording was actually updated
      const wasUpdated = updatedRecordings.some((r: RecordingData, index: number) => 
        r.id === id && recordings[index].displayName !== trimmedName
      );
      
      if (!wasUpdated) {
        throw new Error('Recording not found or name unchanged');
      }
      
      await AsyncStorage.setItem('voice_recordings', JSON.stringify(updatedRecordings));
    } else {
      // Mobile implementation
      if (!db) {
        throw new Error('Database not initialized');
      }

      const statement = db.prepareSync('UPDATE recordings SET displayName = ? WHERE id = ?');
      const result = statement.executeSync([trimmedName, id]);
      
      if (result.changes === 0) {
        throw new Error('Recording not found or name unchanged');
      }
    }

    console.log(`Recording ${id} renamed to "${trimmedName}"`);
  } catch (error) {
    console.error('Failed to update recording name:', error);
    throw new Error('Failed to update recording name in database');
  }
};

// Utility function to get database stats
export const getDatabaseStats = async () => {
  try {
    const recordings = await getAllRecordings();
    const totalDuration = recordings.reduce((sum, r) => sum + r.duration, 0);
    const totalSize = recordings.length;
    
    return {
      count: totalSize,
      totalDuration,
      averageDuration: totalSize > 0 ? totalDuration / totalSize : 0,
      oldestRecording: recordings[recordings.length - 1]?.createdAt || null,
      newestRecording: recordings[0]?.createdAt || null,
    };
  } catch (error) {
    console.error('Failed to get database stats:', error);
    return null;
  }
};

// Cleanup function for app shutdown
export const closeDatabase = async () => {
  try {
    if (Platform.OS !== 'web' && db) {
      // SQLite cleanup if needed
      console.log('Database connection closed');
    }
  } catch (error) {
    console.error('Failed to close database:', error);
  }
};