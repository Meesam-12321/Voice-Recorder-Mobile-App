import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAudio } from '../contexts/AudioContext';

const RecordButton: React.FC = () => {
  const { theme } = useTheme();
  const { 
    isRecording, 
    isPaused, 
    startRecording, 
    pauseRecording, 
    resumeRecording, 
    stopRecording 
  } = useAudio();
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    if (isRecording && !isPaused) {
      // Start pulse animation
      const pulseAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      );
      pulseAnimation.start();
      
      return () => {
        pulseAnimation.stop();
      };
    } else {
      pulseAnim.setValue(1);
    }
  }, [isRecording, isPaused, pulseAnim]);

  const getButtonColor = () => {
    if (isRecording && !isPaused) return theme.error;
    if (isPaused) return '#FF9500';
    return theme.primary;
  };

  const getButtonIcon = () => {
    if (isPaused) return '▶️';
    if (isRecording) return '⏸️';
    return '🎤';
  };

  const getButtonText = () => {
    if (isPaused) return 'Resume';
    if (isRecording) return 'Pause';
    return 'Record';
  };

  const getStatusText = () => {
    if (isPaused) return 'Recording Paused';
    if (isRecording) return 'Recording in Progress';
    return 'Ready to Record';
  };

  const handleMainAction = () => {
    if (isPaused) {
      resumeRecording();
    } else if (isRecording) {
      pauseRecording();
    } else {
      startRecording();
    }
  };

  return (
    <View style={styles.container}>
      {/* Status Indicator */}
      {(isRecording || isPaused) && (
        <View style={styles.statusContainer}>
          <View style={[styles.recordingDot, { backgroundColor: isPaused ? '#FF9500' : theme.error }]} />
          <Text style={[styles.statusText, { color: theme.text }]}>
            {getStatusText()}
          </Text>
        </View>
      )}
      
      {/* Main Record Button */}
      <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
        <TouchableOpacity
          style={[
            styles.recordButton,
            {
              backgroundColor: getButtonColor(),
              shadowColor: theme.shadow,
            },
          ]}
          onPress={handleMainAction}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonIcon}>{getButtonIcon()}</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <Text style={[styles.buttonText, { color: theme.textSecondary }]}>
          {getButtonText()}
        </Text>
        
        {(isRecording || isPaused) && (
          <TouchableOpacity
            style={[styles.stopButton, { borderColor: theme.border }]}
            onPress={stopRecording}
            activeOpacity={0.7}
          >
            <Text style={styles.stopIcon}>⏹️</Text>
            <Text style={[styles.stopText, { color: theme.textSecondary }]}>
              Stop & Save
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
  },
  recordButton: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonIcon: {
    fontSize: 32,
  },
  actionButtons: {
    alignItems: 'center',
    minHeight: 80,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 15,
  },
  stopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 1.5,
  },
  stopIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  stopText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default RecordButton;