import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  StyleSheet,
  TextInput,
  Modal,
  Animated,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAudio, RecordingData } from '../contexts/AudioContext';

interface RenameModalProps {
  visible: boolean;
  currentName: string;
  onSave: (newName: string) => void;
  onCancel: () => void;
  theme: any;
}

const RenameModal: React.FC<RenameModalProps> = ({ 
  visible, 
  currentName, 
  onSave, 
  onCancel, 
  theme 
}) => {
  const [newName, setNewName] = useState(currentName);

  const handleSave = () => {
    if (newName.trim()) {
      onSave(newName.trim());
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
          <Text style={[styles.modalTitle, { color: theme.text }]}>
            Rename Recording
          </Text>
          
          <TextInput
            style={[
              styles.modalInput,
              { 
                backgroundColor: theme.background,
                color: theme.text,
                borderColor: theme.border,
              }
            ]}
            value={newName}
            onChangeText={setNewName}
            placeholder="Enter new name"
            placeholderTextColor={theme.textSecondary}
            autoFocus
            selectTextOnFocus
          />
          
          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.border }]}
              onPress={onCancel}
            >
              <Text style={[styles.modalButtonText, { color: theme.textSecondary }]}>
                Cancel
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.primary }]}
              onPress={handleSave}
            >
              <Text style={[styles.modalButtonText, { color: '#ffffff' }]}>
                Save
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const RecordingItem: React.FC<{ 
  item: RecordingData; 
  onPlay: () => void; 
  onDelete: () => void;
  onRename: () => void;
  isPlaying: boolean;
  index: number;
}> = ({ item, onPlay, onDelete, onRename, isPlaying, index }) => {
  const { theme } = useTheme();
  const [scaleAnim] = useState(new Animated.Value(1));

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return 'Today, ' + date.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else if (diffInHours < 48) {
      return 'Yesterday, ' + date.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    }
    
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDuration = (milliseconds: number) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleLongPress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true })
    ]).start();

    Alert.alert(
      item.displayName,
      'What would you like to do?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Rename', onPress: onRename },
        { text: 'Delete', style: 'destructive', onPress: onDelete },
      ]
    );
  };

  const getRecordingIcon = () => {
    if (isPlaying) return '🎵';
    if (index === 0) return '✨';
    return '🎙️';
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[
          styles.item,
          {
            backgroundColor: isPlaying ? theme.primary + '15' : theme.surface,
            borderColor: isPlaying ? theme.primary : theme.border,
            borderLeftWidth: isPlaying ? 4 : 0,
          },
        ]}
        onPress={onPlay}
        onLongPress={handleLongPress}
        activeOpacity={0.7}
      >
        <View style={styles.itemIcon}>
          <Text style={styles.iconEmoji}>{getRecordingIcon()}</Text>
        </View>
        
        <View style={styles.itemContent}>
          <Text style={[styles.displayName, { color: theme.text }]} numberOfLines={2}>
            {item.displayName}
          </Text>
          <View style={styles.itemMeta}>
            <Text style={[styles.date, { color: theme.textSecondary }]}>
              {formatDate(item.createdAt)}
            </Text>
            <View style={styles.durationBadge}>
              <Text style={[styles.duration, { color: theme.textSecondary }]}>
                {formatDuration(item.duration)}
              </Text>
            </View>
          </View>
        </View>
        
        {isPlaying && (
          <View style={styles.playingIndicator}>
            <View style={styles.waveContainer}>
              <View style={[styles.wave, { backgroundColor: theme.primary }]} />
              <View style={[styles.wave, { backgroundColor: theme.primary }]} />
              <View style={[styles.wave, { backgroundColor: theme.primary }]} />
            </View>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const RecordingsList: React.FC = () => {
  const { theme } = useTheme();
  const {
    recordings,
    playRecording,
    stopPlayback,
    deleteRecordingById,
    renameRecording,
    isPlaying,
    currentPlayingId,
  } = useAudio();
  
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [selectedRecording, setSelectedRecording] = useState<RecordingData | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  const handlePlay = async (recording: RecordingData) => {
    if (currentPlayingId === recording.id && isPlaying) {
      await stopPlayback();
    } else {
      await playRecording(recording);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteRecordingById(id);
  };

  const handleRename = (recording: RecordingData) => {
    setSelectedRecording(recording);
    setRenameModalVisible(true);
  };

  const handleRenameSave = async (newName: string) => {
    if (selectedRecording) {
      await renameRecording(selectedRecording.id, newName);
    }
    setRenameModalVisible(false);
    setSelectedRecording(null);
  };

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyEmoji}>🎤</Text>
      <Text style={[styles.emptyStateText, { color: theme.text }]}>
        No recordings yet
      </Text>
      <Text style={[styles.emptyStateSubtext, { color: theme.textSecondary }]}>
        Tap the record button above to create your first recording
      </Text>
    </View>
  );

  const renderItem = ({ item, index }: { item: RecordingData; index: number }) => (
    <RecordingItem
      item={item}
      index={index}
      onPlay={() => handlePlay(item)}
      onDelete={() => handleDelete(item.id)}
      onRename={() => handleRename(item)}
      isPlaying={currentPlayingId === item.id && isPlaying}
    />
  );

  const getStorageInfo = () => {
    const totalDuration = recordings.reduce((sum, r) => sum + r.duration, 0);
    const totalMinutes = Math.round(totalDuration / 60000);
    return `${recordings.length} recordings • ${totalMinutes} min total`;
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.header}
        onPress={toggleExpanded}
        activeOpacity={0.7}
      >
        <View style={styles.headerContent}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            My Recordings
          </Text>
          <Text style={[styles.storageInfo, { color: theme.textSecondary }]}>
            {getStorageInfo()}
          </Text>
        </View>
        <Text style={[styles.expandIcon, { color: theme.textSecondary }]}>
          {isExpanded ? '▼' : '▶'}
        </Text>
      </TouchableOpacity>

      {isExpanded && (
        <>
          {recordings.length === 0 ? (
            renderEmptyState()
          ) : (
            <FlatList
              data={recordings}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              contentContainerStyle={styles.listContainer}
              showsVerticalScrollIndicator={false}
              scrollEnabled={recordings.length > 3}
            />
          )}
        </>
      )}

      <RenameModal
        visible={renameModalVisible}
        currentName={selectedRecording?.displayName || ''}
        onSave={handleRenameSave}
        onCancel={() => {
          setRenameModalVisible(false);
          setSelectedRecording(null);
        }}
        theme={theme}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  headerContent: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 2,
  },
  storageInfo: {
    fontSize: 13,
    fontWeight: '500',
  },
  expandIcon: {
    fontSize: 16,
    marginLeft: 10,
  },
  listContainer: {
    paddingBottom: 20,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    minHeight: 80,
  },
  itemIcon: {
    marginRight: 12,
  },
  iconEmoji: {
    fontSize: 24,
  },
  itemContent: {
    flex: 1,
  },
  displayName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
    lineHeight: 20,
  },
  itemMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  date: {
    fontSize: 13,
    flex: 1,
  },
  durationBadge: {
    backgroundColor: 'rgba(0,0,0,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  duration: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  playingIndicator: {
    marginLeft: 12,
  },
  waveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  wave: {
    width: 3,
    height: 12,
    borderRadius: 1.5,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    borderRadius: 20,
    padding: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default RecordingsList;