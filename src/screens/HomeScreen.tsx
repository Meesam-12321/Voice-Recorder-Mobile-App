import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAudio } from '../contexts/AudioContext';
import RecordButton from '../components/RecordButton';
import RecordingsList from '../components/RecordingsList';
import ThemeToggle from '../components/ThemeToggle';
import AudioPlayer from '../components/AudioPlayer';

const { width } = Dimensions.get('window');

interface HomeScreenProps {
  onToggleTheme: () => void;
  isDarkMode: boolean;
}

const HomeScreen: React.FC<HomeScreenProps> = ({ onToggleTheme, isDarkMode }) => {
  const { theme } = useTheme();
  const { 
    recordings, 
    isRecording, 
    isPaused, 
    currentPlayingRecording,
    isPlaying,
    recordingDuration,
    formatDuration,
    pauseRecording,
    resumeRecording,
    stopRecording,
    cancelRecording,
  } = useAudio();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getRecordingStats = () => {
    if (recordings.length === 0) return 'Start by creating your first recording';
    
    const totalDuration = recordings.reduce((sum, r) => sum + r.duration, 0);
    const totalMinutes = Math.round(totalDuration / 60000);
    const recentCount = recordings.filter(r => {
      const recordingDate = new Date(r.createdAt);
      const today = new Date();
      return recordingDate.toDateString() === today.toDateString();
    }).length;
    
    if (recentCount > 0) {
      return `${recentCount} recording${recentCount > 1 ? 's' : ''} today • ${totalMinutes} min total`;
    }
    
    return `${recordings.length} recording${recordings.length > 1 ? 's' : ''} • ${totalMinutes} min total`;
  };

  const getStatusMessage = () => {
    if (isRecording && isPaused) return 'Recording paused - Resume, Save or Cancel';
    if (isRecording) return 'Recording in progress...';
    if (recordings.length === 0) return 'Ready to record your first audio';
    return 'Ready to record';
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.greeting, { color: theme.textSecondary }]}>
            {getGreeting()}
          </Text>
          <Text style={[styles.title, { color: theme.text }]}>
            Voice Recorder
          </Text>
        </View>
        <ThemeToggle onToggle={onToggleTheme} isDarkMode={isDarkMode} />
      </View>

      {/* Stats Card */}
      <View style={[styles.statsCard, { 
        backgroundColor: theme.surface, 
        borderColor: theme.border,
        shadowColor: theme.text,
      }]}>
        <View style={styles.statsContent}>
          <Text style={[styles.statsTitle, { color: theme.text }]}>
            {getRecordingStats()}
          </Text>
          <Text style={[styles.statusMessage, { 
            color: isRecording ? theme.primary : theme.textSecondary 
          }]}>
            {getStatusMessage()}
          </Text>
        </View>
        {recordings.length > 0 && (
          <View style={styles.statsIcon}>
            <Text style={styles.statsEmoji}>
              {isRecording ? '🎙️' : '📱'}
            </Text>
          </View>
        )}
      </View>

      {/* Main Content */}
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: currentPlayingRecording ? 220 : 20 }
        ]}
      >
        {/* Recording Section */}
        <View style={[styles.recordingSection, { 
          backgroundColor: theme.surface,
          shadowColor: theme.text,
        }]}>
          <RecordButton />
          
          {!isRecording && recordings.length === 0 && (
            <View style={styles.welcomeMessage}>
              <Text style={[styles.welcomeText, { color: theme.textSecondary }]}>
                Tap the microphone to start your first recording
              </Text>
            </View>
          )}
          
          {/* Recording Duration Display */}
          {isRecording && (
            <View style={styles.recordingInfo}>
              {/* Recording Status Indicator */}
              <View style={styles.recordingStatusIndicator}>
                <View style={[styles.recordingDot, { backgroundColor: isPaused ? '#FF9800' : '#F44336' }]} />
                <Text style={[styles.recordingStatusLabel, { color: theme.text }]}>
                  {isPaused ? 'PAUSED' : 'LIVE RECORDING'}
                </Text>
              </View>
              
              {/* Correct Timer - Only One */}
              <Text style={[styles.recordingDurationText, { color: theme.primary }]}>
                {formatDuration(recordingDuration)}
              </Text>
              <Text style={[styles.recordingStatusText, { color: theme.textSecondary }]}>
                {isPaused ? 'Recording Paused' : 'Recording...'}
              </Text>
              
              {/* Recording Controls */}
              <View style={styles.recordingControls}>
                {isPaused ? (
                  // Paused state controls
                  <>
                    <TouchableOpacity 
                      style={[styles.recordingControlButton, { backgroundColor: theme.primary + '20' }]}
                      onPress={resumeRecording}
                    >
                      <Text style={[styles.controlButtonText, { color: theme.primary }]}>
                        Resume
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.recordingControlButton, { backgroundColor: '#4CAF50' + '20' }]}
                      onPress={stopRecording}
                    >
                      <Text style={[styles.controlButtonText, { color: '#4CAF50' }]}>
                        Save
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.recordingControlButton, { backgroundColor: '#F44336' + '20' }]}
                      onPress={cancelRecording}
                    >
                      <Text style={[styles.controlButtonText, { color: '#F44336' }]}>
                        Cancel
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  // Active recording controls
                  <>
                    <TouchableOpacity 
                      style={[styles.recordingControlButton, { backgroundColor: theme.textSecondary + '20' }]}
                      onPress={pauseRecording}
                    >
                      <Text style={[styles.controlButtonText, { color: theme.textSecondary }]}>
                        Pause
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.recordingControlButton, { backgroundColor: '#4CAF50' + '20' }]}
                      onPress={stopRecording}
                    >
                      <Text style={[styles.controlButtonText, { color: '#4CAF50' }]}>
                        Save
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.recordingControlButton, { backgroundColor: '#F44336' + '20' }]}
                      onPress={cancelRecording}
                    >
                      <Text style={[styles.controlButtonText, { color: '#F44336' }]}>
                        Cancel
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          )}
        </View>

        {/* Recordings List Section */}
        <View style={styles.listSection}>
          <RecordingsList />
        </View>
      </ScrollView>

      {/* Audio Player - No props needed, gets everything from context */}
      <AudioPlayer />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  headerLeft: {
    flex: 1,
  },
  greeting: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  statsCard: {
    marginHorizontal: 20,
    marginBottom: 24,
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  statsContent: {
    flex: 1,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    lineHeight: 20,
  },
  statusMessage: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 18,
  },
  statsIcon: {
    marginLeft: 16,
  },
  statsEmoji: {
    fontSize: 24,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  recordingSection: {
    marginHorizontal: 20,
    marginBottom: 24,
    borderRadius: 24,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  welcomeMessage: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  welcomeText: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
  },
  recordingInfo: {
    marginTop: 20,
    alignItems: 'center',
    gap: 12,
  },
  recordingStatusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  recordingStatusLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  recordingDurationText: {
    fontSize: 28,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  recordingStatusText: {
    fontSize: 14,
    fontWeight: '500',
  },
  recordingControls: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  recordingControlButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    minWidth: 80,
    alignItems: 'center',
  },
  controlButtonText: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  listSection: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 20,
    minHeight: 200,
  },
});

export default HomeScreen;