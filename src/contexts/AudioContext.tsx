import React, { createContext, useContext, useState, useEffect } from 'react';
import { Platform, Alert } from 'react-native';
import { Audio } from 'expo-av';
import { Recording } from 'expo-av/build/Audio';
import * as FileSystem from 'expo-file-system';
import {
  insertRecording,
  getAllRecordings,
  deleteRecording,
  updateRecordingName,
} from '../services/database';

export interface RecordingData {
  id: string;
  filename: string;
  displayName: string;
  uri: string;
  duration: number;
  createdAt: string;
}

interface AudioContextType {
  recordings: RecordingData[];
  isRecording: boolean;
  isPaused: boolean;
  isPlaying: boolean;
  currentPlayingId: string | null;
  currentPlayingRecording: RecordingData | null;
  playbackPosition: number;
  playbackDuration: number;
  recordingDuration: number;
  startRecording: () => Promise<void>;
  pauseRecording: () => Promise<void>;
  resumeRecording: () => Promise<void>;
  stopRecording: () => Promise<void>;
  playRecording: (recording: RecordingData) => Promise<void>;
  pausePlayback: () => Promise<void>;
  resumePlayback: () => Promise<void>;
  stopPlayback: () => Promise<void>;
  seekTo: (position: number) => Promise<void>;
  deleteRecordingById: (id: string) => Promise<void>;
  renameRecording: (id: string, newName: string) => Promise<void>;
  refreshRecordings: () => Promise<void>;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [recordings, setRecordings] = useState<RecordingData[]>([]);
  const [recording, setRecording] = useState<Recording | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPlayingId, setCurrentPlayingId] = useState<string | null>(null);
  const [currentPlayingRecording, setCurrentPlayingRecording] = useState<RecordingData | null>(null);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordingTimer, setRecordingTimer] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    initAudio();
    loadRecordings();
    return () => {
      cleanupAudio();
    };
  }, []);

  const initAudio = async () => {
    try {
      if (Platform.OS !== 'web') {
        await Audio.requestPermissionsAsync();
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });
      }
    } catch (error) {
      console.error('Failed to initialize audio:', error);
    }
  };

  const cleanupAudio = async () => {
    if (recordingTimer) clearInterval(recordingTimer);
    if (recording) await recording.stopAndUnloadAsync();
    if (sound) await sound.unloadAsync();
  };

  const loadRecordings = async () => {
    try {
      const savedRecordings = await getAllRecordings();
      setRecordings(savedRecordings);
    } catch (error) {
      console.error('Failed to load recordings:', error);
    }
  };

  const generateFileName = () => {
    const now = new Date();
    return `Recording ${now.toLocaleDateString()} at ${now.toLocaleTimeString()}`;
  };

  const startTimer = () => {
    const timer = setInterval(() => {
      setRecordingDuration((prev) => prev + 1);
    }, 1000);
    setRecordingTimer(timer);
  };

  const stopTimer = () => {
    if (recordingTimer) {
      clearInterval(recordingTimer);
      setRecordingTimer(null);
    }
  };

  /** Recording Methods */
  const startRecording = async () => {
    try {
      if (Platform.OS === 'web') {
        Alert.alert('Recording Not Available', 'Use the mobile app for recording.');
        return;
      }
      if (sound) {
        await sound.unloadAsync();
        setSound(null);
        setIsPlaying(false);
      }
      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(newRecording);
      setIsRecording(true);
      setIsPaused(false);
      setRecordingDuration(0);
      startTimer();
    } catch (error) {
      console.error('Failed to start recording:', error);
    }
  };

  const pauseRecording = async () => {
    if (recording && isRecording) {
      try {
        await recording.pauseAsync();
        setIsPaused(true);
        stopTimer();
      } catch (e) {
        console.error('Pause recording error:', e);
      }
    }
  };

  const resumeRecording = async () => {
    if (recording && isPaused) {
      try {
        await recording.startAsync();
        setIsPaused(false);
        startTimer();
      } catch (e) {
        console.error('Resume recording error:', e);
      }
    }
  };

  const stopRecording = async () => {
    if (!recording) return;
    try {
      setIsRecording(false);
      setIsPaused(false);
      stopTimer();
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      if (uri) {
        const displayName = generateFileName();
        const filename = `${Date.now()}.m4a`;
        const newUri = `${FileSystem.documentDirectory}${filename}`;
        await FileSystem.moveAsync({ from: uri, to: newUri });

        const status = await recording.getStatusAsync();
        const duration = status.durationMillis || 0;

        const rec: RecordingData = {
          id: Date.now().toString(),
          filename,
          displayName,
          uri: newUri,
          duration,
          createdAt: new Date().toISOString(),
        };
        await insertRecording(rec);
        await loadRecordings();
      }
      setRecording(null);
      setRecordingDuration(0);
    } catch (e) {
      console.error('Stop recording error:', e);
    }
  };

  /** Playback Methods */
  const playRecording = async (recordingData: RecordingData) => {
    try {
      if (sound) {
        await sound.unloadAsync();
      }
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: recordingData.uri },
        { shouldPlay: true, progressUpdateIntervalMillis: 250 }
      );
      setSound(newSound);
      setIsPlaying(true);
      setIsPaused(false);
      setCurrentPlayingId(recordingData.id);
      setCurrentPlayingRecording(recordingData);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (!status.isLoaded) return;
        setPlaybackPosition(status.positionMillis || 0);
        if (status.durationMillis) setPlaybackDuration(status.durationMillis);
        if (status.didJustFinish) {
          setIsPlaying(false);
          setCurrentPlayingId(null);
          setCurrentPlayingRecording(null);
          setPlaybackPosition(0);
        }
      });
    } catch (error) {
      console.error('Play recording error:', error);
    }
  };

  const pausePlayback = async () => {
    if (sound) {
      await sound.pauseAsync();
      setIsPlaying(false);
      setIsPaused(true);
    }
  };

  const resumePlayback = async () => {
    if (sound) {
      await sound.playAsync();
      setIsPlaying(true);
      setIsPaused(false);
    }
  };

  const stopPlayback = async () => {
    if (sound) {
      await sound.stopAsync();
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentPlayingId(null);
      setCurrentPlayingRecording(null);
      setPlaybackPosition(0);
    }
  };

  const seekTo = async (position: number) => {
    if (sound) {
      await sound.setPositionAsync(position);
      setPlaybackPosition(position);
    }
  };

  /** File Management */
  const deleteRecordingById = async (id: string) => {
    try {
      const rec = recordings.find((r) => r.id === id);
      if (rec) {
        await FileSystem.deleteAsync(rec.uri, { idempotent: true });
        await deleteRecording(id);
        await loadRecordings();
        if (currentPlayingId === id) await stopPlayback();
      }
    } catch (e) {
      console.error('Delete recording error:', e);
    }
  };

  const renameRecording = async (id: string, newName: string) => {
    try {
      await updateRecordingName(id, newName);
      await loadRecordings();
      if (currentPlayingRecording?.id === id) {
        setCurrentPlayingRecording({ ...currentPlayingRecording, displayName: newName });
      }
    } catch (e) {
      console.error('Rename error:', e);
    }
  };

  return (
    <AudioContext.Provider
      value={{
        recordings,
        isRecording,
        isPaused,
        isPlaying,
        currentPlayingId,
        currentPlayingRecording,
        playbackPosition,
        playbackDuration,
        recordingDuration,
        startRecording,
        pauseRecording,
        resumeRecording,
        stopRecording,
        playRecording,
        pausePlayback,
        resumePlayback,
        stopPlayback,
        seekTo,
        deleteRecordingById,
        renameRecording,
        refreshRecordings: loadRecordings,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const ctx = useContext(AudioContext);
  if (!ctx) throw new Error('useAudio must be used within AudioProvider');
  return ctx;
};
