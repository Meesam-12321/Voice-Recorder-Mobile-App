import React, { createContext, useContext, useState, useEffect } from 'react';
import { Platform, Alert } from 'react-native';
import { Audio } from 'expo-av';
import { Recording } from 'expo-av/build/Audio';
import * as FileSystem from 'expo-file-system';
import { insertRecording, getAllRecordings, deleteRecording, updateRecordingName } from '../services/database';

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
    if (recordingTimer) {
      clearInterval(recordingTimer);
    }
    if (recording) {
      await recording.stopAndUnloadAsync();
    }
    if (sound) {
      await sound.unloadAsync();
    }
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
    const date = now.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric'
    });
    const time = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
    return `Recording ${date} at ${time}`;
  };

  const startTimer = () => {
    const timer = setInterval(() => {
      setRecordingDuration(prev => prev + 1);
    }, 1000);
    setRecordingTimer(timer);
  };

  const stopTimer = () => {
    if (recordingTimer) {
      clearInterval(recordingTimer);
      setRecordingTimer(null);
    }
  };

  const startRecording = async () => {
    try {
      if (Platform.OS === 'web') {
        Alert.alert(
          'Recording Not Available',
          'Audio recording is not supported in web browsers. Please use the mobile app for recording functionality.',
          [{ text: 'OK' }]
        );
        return;
      }

      if (sound) {
        await sound.unloadAsync();
        setSound(null);
        setIsPlaying(false);
        setCurrentPlayingId(null);
        setCurrentPlayingRecording(null);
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
      Alert.alert('Error', 'Failed to start recording. Please check microphone permissions.');
    }
  };

  const pauseRecording = async () => {
    if (!recording || !isRecording) return;

    try {
      await recording.pauseAsync();
      setIsPaused(true);
      stopTimer();
    } catch (error) {
      console.error('Failed to pause recording:', error);
    }
  };

  const resumeRecording = async () => {
    try {
      if (isPaused && recording) {
        await recording.startAsync();
        setIsPaused(false);
        startTimer();
      }
    } catch (error) {
      console.error('Failed to resume recording:', error);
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
        const documentDirectory = FileSystem.documentDirectory;
        const newUri = `${documentDirectory}${filename}`;
        
        await FileSystem.moveAsync({
          from: uri,
          to: newUri,
        });

        const status = await recording.getStatusAsync();
        const duration = status.canRecord === false ? (status.durationMillis || 0) : 0;

        const recordingData: RecordingData = {
          id: Date.now().toString(),
          filename,
          displayName,
          uri: newUri,
          duration,
          createdAt: new Date().toISOString(),
        };

        await insertRecording(recordingData);
        await loadRecordings();
      }
      
      setRecording(null);
      setRecordingDuration(0);
    } catch (error) {
      console.error('Failed to stop recording:', error);
    }
  };

  const playRecording = async (recordingData: RecordingData) => {
    try {
      if (sound) {
        await sound.unloadAsync();
      }

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: recordingData.uri },
        { shouldPlay: true, progressUpdateIntervalMillis: 100 }
      );
      
      setSound(newSound);
      setIsPlaying(true);
      setCurrentPlayingId(recordingData.id);
      setCurrentPlayingRecording(recordingData);
      setPlaybackDuration(recordingData.duration);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded) {
          setPlaybackPosition(status.positionMillis || 0);
          if (status.didJustFinish) {
            setIsPlaying(false);
            setCurrentPlayingId(null);
            setCurrentPlayingRecording(null);
            setPlaybackPosition(0);
          }
        }
      });
    } catch (error) {
      console.error('Failed to play recording:', error);
    }
  };

  const pausePlayback = async () => {
    if (sound) {
      await sound.pauseAsync();
      setIsPlaying(false);
    }
  };

  const resumePlayback = async () => {
    if (sound) {
      await sound.playAsync();
      setIsPlaying(true);
    }
  };

  const stopPlayback = async () => {
    if (sound) {
      await sound.stopAsync();
      setIsPlaying(false);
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

  const deleteRecordingById = async (id: string) => {
    try {
      const recording = recordings.find(r => r.id === id);
      if (recording) {
        await FileSystem.deleteAsync(recording.uri, { idempotent: true });
        await deleteRecording(id);
        await loadRecordings();

        if (currentPlayingId === id) {
          await stopPlayback();
        }
      }
    } catch (error) {
      console.error('Failed to delete recording:', error);
    }
  };

  const renameRecording = async (id: string, newName: string) => {
    try {
      await updateRecordingName(id, newName);
      await loadRecordings();
      
      // Update current playing recording if it's the one being renamed
      if (currentPlayingRecording && currentPlayingRecording.id === id) {
        setCurrentPlayingRecording({ ...currentPlayingRecording, displayName: newName });
      }
    } catch (error) {
      console.error('Failed to rename recording:', error);
    }
  };

  const refreshRecordings = async () => {
    await loadRecordings();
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
        refreshRecordings,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
};