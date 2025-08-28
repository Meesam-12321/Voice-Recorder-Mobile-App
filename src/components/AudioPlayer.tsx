import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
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
  } = useAudio();

  const [isDragging, setIsDragging] = useState(false);
  const [dragPosition, setDragPosition] = useState(0);

  if (!currentPlayingRecording) return null;

  const formatTime = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const getProgress = () =>
    playbackDuration > 0
      ? isDragging
        ? dragPosition
        : playbackPosition / playbackDuration
      : 0;

  const handleSliderChange = (val: number) => {
    setIsDragging(true);
    setDragPosition(val);
  };

  const handleSliderComplete = (val: number) => {
    setIsDragging(false);
    seekTo(val * playbackDuration);
  };

  const currentTime = isDragging
    ? dragPosition * playbackDuration
    : playbackPosition;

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
            {new Date(currentPlayingRecording.createdAt).toLocaleDateString()}
          </Text>
        </View>
        <TouchableOpacity style={styles.closeButton} onPress={stopPlayback}>
          <Text style={[styles.closeIcon, { color: theme.textSecondary }]}>✕</Text>
        </TouchableOpacity>
      </View>

      {/* Progress */}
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
        <View style={styles.timeContainer}>
          <Text style={[styles.timeText, { color: theme.textSecondary }]}>
            {formatTime(currentTime)}
          </Text>
          <Text style={[styles.timeText, { color: theme.textSecondary }]}>
            {formatTime(playbackDuration)}
          </Text>
        </View>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity onPress={() => seekTo(Math.max(0, playbackPosition - 10000))}>
          <Text style={styles.skipText}>⏪ 10s</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.playButton, { backgroundColor: theme.primary }]}
          onPress={
            isPlaying
              ? pausePlayback
              : isPaused
              ? resumePlayback
              : () => playRecording(currentPlayingRecording)
          }
        >
          <Text style={styles.playIcon}>{isPlaying ? '⏸️' : '▶️'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => seekTo(Math.min(playbackDuration, playbackPosition + 10000))}>
          <Text style={styles.skipText}>10s ⏩</Text>
        </TouchableOpacity>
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
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  recordingInfo: { flex: 1, marginRight: 16 },
  recordingTitle: { fontSize: 16, fontWeight: '600' },
  recordingDate: { fontSize: 12 },
  closeButton: { padding: 8 },
  closeIcon: { fontSize: 16 },
  progressContainer: { marginBottom: 20 },
  slider: { width: '100%', height: 20 },
  timeContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  timeText: { fontSize: 12, fontVariant: ['tabular-nums'] },
  controls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  skipText: { fontSize: 12, fontWeight: '500', marginHorizontal: 16 },
  playButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 32,
  },
  playIcon: { fontSize: 20 },
});

export default AudioPlayer;
