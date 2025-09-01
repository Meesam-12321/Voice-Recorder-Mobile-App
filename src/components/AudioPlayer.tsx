import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import Slider from '@react-native-community/slider';
import { useTheme } from '../contexts/ThemeContext';
import { useAudio } from '../contexts/AudioContext';

const AudioPlayer: React.FC = () => {
  const { theme } = useTheme();
  const {
    currentPlayingRecording,
    isPlaying,
    isPaused,
    playbackPosition,
    playbackDuration,
    playRecording,
    pausePlayback,
    resumePlayback,
    seekTo,
    stopPlayback,
    formatDuration,
    getRemainingTime,
  } = useAudio();

  const [isDragging, setIsDragging] = useState(false);
  const [dragPosition, setDragPosition] = useState(0);
  const [pulseAnim] = useState(new Animated.Value(1));

  // Pulse animation for play button
  useEffect(() => {
    if (isPlaying) {
      const pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulseLoop.start();
      return () => pulseLoop.stop();
    } else {
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isPlaying, pulseAnim]);

  if (!currentPlayingRecording) return null;

  const getProgress = () => {
    if (playbackDuration <= 0) return 0;
    if (isDragging) return dragPosition;
    return playbackPosition / playbackDuration;
  };

  const handleSliderChange = (val: number) => {
    setIsDragging(true);
    setDragPosition(val);
  };

  const handleSliderComplete = (val: number) => {
    setIsDragging(false);
    const newPosition = val * playbackDuration;
    seekTo(newPosition);
  };

  const getCurrentTime = () => {
    if (isDragging) {
      return dragPosition * playbackDuration;
    }
    return playbackPosition;
  };

  const handleSkipBackward = () => {
    const newPosition = Math.max(0, playbackPosition - 10000);
    seekTo(newPosition);
  };

  const handleSkipForward = () => {
    const newPosition = Math.min(playbackDuration, playbackPosition + 10000);
    seekTo(newPosition);
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      pausePlayback();
    } else if (isPaused) {
      resumePlayback();
    } else {
      playRecording(currentPlayingRecording);
    }
  };

  const remainingTime = getRemainingTime();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.recordingInfo}>
          <Text style={[styles.recordingTitle, { color: theme.text }]} numberOfLines={1}>
            {currentPlayingRecording.displayName}
          </Text>
          <Text style={[styles.recordingDate, { color: theme.textSecondary }]}>
            {new Date(currentPlayingRecording.createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </Text>
        </View>
        <TouchableOpacity 
          style={[styles.closeButton, { backgroundColor: theme.border + '30' }]} 
          onPress={stopPlayback}
        >
          <Text style={[styles.closeIcon, { color: theme.textSecondary }]}>✕</Text>
        </TouchableOpacity>
      </View>

      {/* Waveform/Progress Visualization */}
      <View style={styles.waveformContainer}>
        <View style={[styles.waveformBackground, { backgroundColor: theme.border }]}>
          <View 
            style={[
              styles.waveformProgress, 
              { 
                backgroundColor: theme.primary,
                width: `${Math.max(0, Math.min(100, getProgress() * 100))}%`
              }
            ]} 
          />
        </View>
      </View>

      {/* Progress Slider */}
      <View style={styles.progressContainer}>
        <Slider
          style={styles.slider}
          value={getProgress()}
          onValueChange={handleSliderChange}
          onSlidingComplete={handleSliderComplete}
          minimumValue={0}
          maximumValue={1}
          minimumTrackTintColor={theme.primary}
          maximumTrackTintColor={theme.border}
          thumbTintColor={theme.primary}
        />
        
        {/* Time Display */}
        <View style={styles.timeContainer}>
          <Text style={[styles.timeText, { color: theme.textSecondary }]}>
            {formatDuration(getCurrentTime())}
          </Text>
          <View style={styles.durationContainer}>
            <Text style={[styles.totalTimeText, { color: theme.textSecondary }]}>
              {formatDuration(playbackDuration)}
            </Text>
            <Text style={[styles.remainingTimeText, { color: theme.primary }]}>
              -{formatDuration(remainingTime)}
            </Text>
          </View>
        </View>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        {/* Skip Backward */}
        <TouchableOpacity 
          style={[styles.controlButton, { backgroundColor: theme.border + '20' }]}
          onPress={handleSkipBackward}
          disabled={playbackPosition <= 0}
        >
          <Text style={[styles.skipText, { 
            color: playbackPosition <= 0 ? theme.textSecondary + '50' : theme.text 
          }]}>
            ⏪ 10s
          </Text>
        </TouchableOpacity>

        {/* Play/Pause Button */}
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <TouchableOpacity
            style={[
              styles.playButton, 
              { 
                backgroundColor: theme.primary,
                shadowColor: theme.primary,
                shadowOpacity: isPlaying ? 0.4 : 0.2,
                shadowRadius: isPlaying ? 12 : 6,
                shadowOffset: { width: 0, height: 4 },
                elevation: isPlaying ? 10 : 6,
              }
            ]}
            onPress={handlePlayPause}
          >
            <Text style={styles.playIcon}>
              {isPlaying ? '⏸️' : '▶️'}
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Skip Forward */}
        <TouchableOpacity 
          style={[styles.controlButton, { backgroundColor: theme.border + '20' }]}
          onPress={handleSkipForward}
          disabled={playbackPosition >= playbackDuration}
        >
          <Text style={[styles.skipText, { 
            color: playbackPosition >= playbackDuration ? theme.textSecondary + '50' : theme.text 
          }]}>
            10s ⏩
          </Text>
        </TouchableOpacity>
      </View>

      {/* Status Indicator */}
      <View style={styles.statusContainer}>
        <View style={[styles.statusDot, { 
          backgroundColor: isPlaying ? '#4CAF50' : isPaused ? '#FF9800' : theme.primary 
        }]} />
        <Text style={[styles.statusText, { color: theme.textSecondary }]}>
          {isPlaying ? 'Playing' : isPaused ? 'Paused' : 'Ready'}
        </Text>
        {playbackDuration > 0 && (
          <Text style={[styles.progressText, { color: theme.textSecondary }]}>
            {Math.round((playbackPosition / playbackDuration) * 100)}%
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 24,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  recordingInfo: {
    flex: 1,
    marginRight: 16,
  },
  recordingTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
    lineHeight: 22,
  },
  recordingDate: {
    fontSize: 13,
    opacity: 0.8,
    fontWeight: '500',
  },
  closeButton: {
    padding: 10,
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeIcon: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  waveformContainer: {
    marginBottom: 16,
    height: 6,
  },
  waveformBackground: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  waveformProgress: {
    height: '100%',
    borderRadius: 3,
  },
  progressContainer: {
    marginBottom: 24,
  },
  slider: {
    width: '100%',
    height: 28,
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingHorizontal: 4,
  },
  timeText: {
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
  durationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  totalTimeText: {
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    opacity: 0.7,
    fontWeight: '500',
  },
  remainingTimeText: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  controlButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    marginHorizontal: 12,
    minWidth: 60,
    alignItems: 'center',
  },
  skipText: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  playButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 24,
  },
  playIcon: {
    fontSize: 26,
    marginLeft: 2, // Slight adjustment for visual centering
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  progressText: {
    fontSize: 11,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
    opacity: 0.7,
  },
});

export default AudioPlayer;