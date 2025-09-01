import React, { createContext, useContext, useState, useEffect } from 'react';
import { Platform, Alert } from 'react-native';
import {
  useAudioRecorder,
  useAudioRecorderState,
  useAudioPlayer,
  useAudioPlayerStatus,
  RecordingPresets,
  setAudioModeAsync,
  AudioModule,
} from 'expo-audio';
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
  cancelRecording: () => Promise<void>;
  playRecording: (recording: RecordingData) => Promise<void>;
  pausePlayback: () => Promise<void>;
  resumePlayback: () => Promise<void>;
  stopPlayback: () => Promise<void>;
  seekTo: (position: number) => Promise<void>;
  deleteRecordingById: (id: string) => Promise<void>;
  renameRecording: (id: string, newName: string) => Promise<void>;
  refreshRecordings: () => Promise<void>;
  formatDuration: (ms: number) => string;
  getRemainingTime: () => number;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // State management
  const [recordings, setRecordings] = useState<RecordingData[]>([]);
  const [currentPlayingId, setCurrentPlayingId] = useState<string | null>(null);
  const [currentPlayingRecording, setCurrentPlayingRecording] = useState<RecordingData | null>(null);
  const [isRecordingActive, setIsRecordingActive] = useState(false);
  const [recordingStartTime, setRecordingStartTime] = useState<number>(0);

  // Audio recorder setup
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);

  // Audio player setup
  const audioPlayer = useAudioPlayer();
  const playerStatus = useAudioPlayerStatus(audioPlayer);

  // Derived states
  const isRecording = recorderState.isRecording;
  const isPaused = !recorderState.isRecording && isRecordingActive && recorderState.canRecord;
  const isPlaying = playerStatus.playing;
  const playbackPosition = playerStatus.currentTime * 1000; // Convert to milliseconds
  const playbackDuration = playerStatus.duration * 1000; // Convert to milliseconds
  const recordingDuration = recorderState.durationMillis;

  useEffect(() => {
    initAudio();
    loadRecordings();
  }, []);

  // Handle playback status changes
  useEffect(() => {
    if (playerStatus.playing === false && currentPlayingRecording) {
      // Check if audio finished
      const progress = playerStatus.currentTime / playerStatus.duration;
      if (progress >= 0.99) {
        // Audio finished
        setCurrentPlayingId(null);
        setCurrentPlayingRecording(null);
      }
    }
  }, [playerStatus.playing, playerStatus.currentTime, playerStatus.duration, currentPlayingRecording]);

  const initAudio = async () => {
    try {
      if (Platform.OS !== 'web') {
        // Request permissions
        const permissionStatus = await AudioModule.requestRecordingPermissionsAsync();
        if (!permissionStatus.granted) {
          Alert.alert('Permission Required', 'Microphone permission is required to record audio.');
          return;
        }

        // Set audio mode
        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });
      }
    } catch (error) {
      console.error('Failed to initialize audio:', error);
      Alert.alert('Audio Error', 'Failed to initialize audio system.');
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
    return `Recording ${now.toLocaleDateString()} at ${now.toLocaleTimeString()}`;
  };

  const formatDuration = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getRemainingTime = () => {
    return Math.max(0, playbackDuration - playbackPosition);
  };

  /** Recording Methods */
  const startRecording = async () => {
    try {
      if (Platform.OS === 'web') {
        Alert.alert('Recording Not Available', 'Recording is not supported on web. Please use the mobile app.');
        return;
      }

      // Stop any current playback
      if (currentPlayingRecording) {
        audioPlayer.pause();
        setCurrentPlayingId(null);
        setCurrentPlayingRecording(null);
      }

      // Prepare and start recording
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setIsRecordingActive(true);
      setRecordingStartTime(Date.now());
    } catch (error) {
      console.error('Failed to start recording:', error);
      Alert.alert('Recording Error', 'Failed to start recording. Please try again.');
      setIsRecordingActive(false);
    }
  };

  const pauseRecording = async () => {
    try {
      if (recorderState.isRecording) {
        audioRecorder.pause();
      }
    } catch (error) {
      console.error('Failed to pause recording:', error);
    }
  };

  const resumeRecording = async () => {
    try {
      if (!recorderState.isRecording && isRecordingActive) {
        audioRecorder.record();
      }
    } catch (error) {
      console.error('Failed to resume recording:', error);
    }
  };

  const stopRecording = async () => {
    try {
      if (!isRecordingActive) return;

      await audioRecorder.stop();
      setIsRecordingActive(false);

      const uri = audioRecorder.uri;
      if (uri) {
        const displayName = generateFileName();
        const filename = `${Date.now()}.m4a`;
        const newUri = `${FileSystem.documentDirectory}${filename}`;
        
        // Move file to permanent location
        await FileSystem.moveAsync({ from: uri, to: newUri });

        const duration = recorderState.durationMillis;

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
        
        Alert.alert('Recording Saved', `"${displayName}" has been saved successfully.`);
      }
    } catch (error) {
      console.error('Failed to stop recording:', error);
      Alert.alert('Save Error', 'Failed to save recording. Please try again.');
      setIsRecordingActive(false);
    }
  };

  const cancelRecording = async () => {
    try {
      if (!isRecordingActive) return;

      await audioRecorder.stop();
      setIsRecordingActive(false);

      // Delete the temporary file
      const uri = audioRecorder.uri;
      if (uri) {
        try {
          await FileSystem.deleteAsync(uri, { idempotent: true });
        } catch (deleteError) {
          console.warn('Could not delete temporary recording file:', deleteError);
        }
      }

      Alert.alert('Recording Cancelled', 'The recording has been discarded.');
    } catch (error) {
      console.error('Failed to cancel recording:', error);
      setIsRecordingActive(false);
    }
  };

  /** Playback Methods */
  const playRecording = async (recording: RecordingData) => {
    try {
      // Stop any current recording
      if (isRecordingActive) {
        Alert.alert('Stop Recording', 'Please stop the current recording before playing audio.');
        return;
      }

      // Set up new playback
      audioPlayer.replace({ uri: recording.uri });
      audioPlayer.play();
      setCurrentPlayingId(recording.id);
      setCurrentPlayingRecording(recording);
    } catch (error) {
      console.error('Failed to play recording:', error);
      Alert.alert('Playback Error', 'Failed to play recording. Please try again.');
    }
  };

  const pausePlayback = async () => {
    try {
      audioPlayer.pause();
    } catch (error) {
      console.error('Failed to pause playback:', error);
    }
  };

  const resumePlayback = async () => {
    try {
      audioPlayer.play();
    } catch (error) {
      console.error('Failed to resume playback:', error);
    }
  };

  const stopPlayback = async () => {
    try {
      audioPlayer.pause();
      audioPlayer.seekTo(0);
      setCurrentPlayingId(null);
      setCurrentPlayingRecording(null);
    } catch (error) {
      console.error('Failed to stop playback:', error);
    }
  };

  const seekTo = async (position: number) => {
    try {
      // Convert milliseconds to seconds
      const positionInSeconds = position / 1000;
      await audioPlayer.seekTo(positionInSeconds);
    } catch (error) {
      console.error('Failed to seek:', error);
    }
  };

  /** File Management */
  const deleteRecordingById = async (id: string) => {
    try {
      const recording = recordings.find((r) => r.id === id);
      if (!recording) return;

      // Stop playback if this recording is playing
      if (currentPlayingId === id) {
        await stopPlayback();
      }

      // Delete file and database entry
      await FileSystem.deleteAsync(recording.uri, { idempotent: true });
      await deleteRecording(id);
      await loadRecordings();

      Alert.alert('Recording Deleted', `"${recording.displayName}" has been deleted.`);
    } catch (error) {
      console.error('Failed to delete recording:', error);
      Alert.alert('Delete Error', 'Failed to delete recording. Please try again.');
    }
  };

  const renameRecording = async (id: string, newName: string) => {
    try {
      await updateRecordingName(id, newName.trim());
      await loadRecordings();

      // Update current playing recording if it's the one being renamed
      if (currentPlayingRecording?.id === id) {
        setCurrentPlayingRecording({ 
          ...currentPlayingRecording, 
          displayName: newName.trim() 
        });
      }

      Alert.alert('Recording Renamed', `Recording renamed to "${newName.trim()}"`);
    } catch (error) {
      console.error('Failed to rename recording:', error);
      Alert.alert('Rename Error', 'Failed to rename recording. Please try again.');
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
        cancelRecording,
        playRecording,
        pausePlayback,
        resumePlayback,
        stopPlayback,
        seekTo,
        deleteRecordingById,
        renameRecording,
        refreshRecordings: loadRecordings,
        formatDuration,
        getRemainingTime,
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