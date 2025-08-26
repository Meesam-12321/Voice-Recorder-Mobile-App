import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { useTheme } from '../contexts/ThemeContext';
import { RecordingData } from '../contexts/AudioContext';

interface AudioPlayerProps {
  recording: RecordingData;
  isPlaying: boolean;
  currentPosition: number;
  duration: number;
  onPlay: () => void;
  onPause: () => void;
  onSeek: (position: number) => void;
  onClose: () => void;
}

const { width } = Dimensions.get('window');

const AudioPlayer: React.FC<AudioPlayerProps> = ({
  recording,
  isPlaying,
  currentPosition,
  duration,
  onPlay,
  onPause,
  onSeek,
  onClose,
}) => {
  const { theme } = useTheme();
  const [isDragging, setIsDragging] = useState(false);
  const [dragPosition, setDragPosition] = useState(0);

  const formatTime = (milliseconds: number) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getProgress = () => {
    if (duration === 0) return 0;
    return isDragging ? dragPosition : (currentPosition / duration);
  };

  const handleSliderChange = (value: number) => {
    setIsDragging(true);
    setDragPosition(value);
  };

  const handleSliderComplete = (value: number) => {
    setIsDragging(false);
    const seekPosition = value * duration;
    onSeek(seekPosition);
  };

  const getCurrentTime = () => {
    return isDragging ? dragPosition * duration : currentPosition;
  };

  return (
    <View style={[audioPlayerStyles.container, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {/* Header */}
      <View style={audioPlayerStyles.header}>
        <View style={audioPlayerStyles.recordingInfo}>
          <Text style={[audioPlayerStyles.recordingTitle, { color: theme.text }]} numberOfLines={1}>
            {recording.displayName}
          </Text>
          <Text style={[audioPlayerStyles.recordingDate, { color: theme.textSecondary }]}>
            {new Date(recording.createdAt).toLocaleDateString()}
          </Text>
        </View>
        <TouchableOpacity
          style={audioPlayerStyles.closeButton}
          onPress={onClose}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={[audioPlayerStyles.closeIcon, { color: theme.textSecondary }]}>✕</Text>
        </TouchableOpacity>
      </View>

      {/* Progress Bar */}
      <View style={audioPlayerStyles.progressContainer}>
        <Slider
          style={audioPlayerStyles.slider}
          value={getProgress()}
          onValueChange={handleSliderChange}
          onSlidingComplete={handleSliderComplete}
          minimumValue={0}
          maximumValue={1}
          minimumTrackTintColor={theme.primary}
          maximumTrackTintColor={theme.border}
          thumbTintColor={theme.primary}
        />
        <View style={audioPlayerStyles.timeContainer}>
          <Text style={[audioPlayerStyles.timeText, { color: theme.textSecondary }]}>
            {formatTime(getCurrentTime())}
          </Text>
          <Text style={[audioPlayerStyles.timeText, { color: theme.textSecondary }]}>
            {formatTime(duration)}
          </Text>
        </View>
      </View>

      {/* Controls */}
      <View style={audioPlayerStyles.controls}>
        <TouchableOpacity
          style={audioPlayerStyles.skipButton}
          onPress={() => onSeek(Math.max(0, currentPosition - 10000))}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={audioPlayerStyles.skipText}>⏪ 10s</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[audioPlayerStyles.playButton, { backgroundColor: theme.primary }]}
          onPress={isPlaying ? onPause : onPlay}
          activeOpacity={0.8}
        >
          <Text style={audioPlayerStyles.playIcon}>
            {isPlaying ? '⏸️' : '▶️'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={audioPlayerStyles.skipButton}
          onPress={() => onSeek(Math.min(duration, currentPosition + 10000))}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={audioPlayerStyles.skipText}>10s ⏩</Text>
        </TouchableOpacity>
      </View>

      {/* Playback Speed */}
      <View style={audioPlayerStyles.speedContainer}>
        <Text style={[audioPlayerStyles.speedLabel, { color: theme.textSecondary }]}>
          1.0x
        </Text>
      </View>
    </View>
  );
};

const audioPlayerStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  recordingInfo: {
    flex: 1,
    marginRight: 16,
  },
  recordingTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  recordingDate: {
    fontSize: 12,
  },
  closeButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
  },
  closeIcon: {
    fontSize: 16,
    fontWeight: '600',
  },
  progressContainer: {
    marginBottom: 20,
  },
  slider: {
    width: '100%',
    height: 20,
  },
  thumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  track: {
    height: 4,
    borderRadius: 2,
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  timeText: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  skipButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  skipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  playButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 32,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  playIcon: {
    fontSize: 20,
  },
  speedContainer: {
    alignItems: 'center',
  },
  speedLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
});

export default AudioPlayer;