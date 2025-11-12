import React, {useState, useCallback} from 'react';
import {View, FlatList, StyleSheet, Text, TouchableOpacity} from 'react-native';
import {FAB, IconButton, Portal, Modal, TextInput, Button} from 'react-native-paper';
import {useFocusEffect} from '@react-navigation/native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {DatabaseService} from '../database/DatabaseService';
import type {Folder} from '../database/DatabaseService';
import {NOTE_COLORS, NoteColor} from '../types';

export const FoldersScreen = () => {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedColor, setSelectedColor] = useState<NoteColor>('blue');

  const dbService = DatabaseService.getInstance();

  useFocusEffect(
    useCallback(() => {
      loadFolders();
    }, []),
  );

  const loadFolders = async () => {
    try {
      const loadedFolders = await dbService.getFolders();
      setFolders(loadedFolders);
    } catch (error) {
      console.error('Failed to load folders:', error);
    }
  };

  const handleCreateFolder = async () => {
    if (newFolderName.trim()) {
      try {
        await dbService.createFolder(newFolderName.trim(), selectedColor);
        setNewFolderName('');
        setSelectedColor('blue');
        setShowCreateModal(false);
        loadFolders();
      } catch (error) {
        console.error('Failed to create folder:', error);
      }
    }
  };

  const handleDeleteFolder = async (folderId: string) => {
    try {
      await dbService.deleteFolder(folderId);
      loadFolders();
    } catch (error) {
      console.error('Failed to delete folder:', error);
    }
  };

  const renderFolderCard = ({item: folder}: {item: Folder}) => (
    <View
      style={[
        styles.folderCard,
        {borderLeftColor: NOTE_COLORS[folder.color], borderLeftWidth: 4},
      ]}>
      <View style={styles.folderInfo}>
            <MaterialCommunityIcons name="folder" size={32} color={NOTE_COLORS[folder.color]} />
        <View style={styles.folderDetails}>
          <Text style={styles.folderName}>{folder.name}</Text>
          <Text style={styles.folderCount}>{folder.noteCount} notes</Text>
        </View>
      </View>
      <IconButton
        icon="delete"
        size={20}
        iconColor="#EF4444"
        onPress={() => handleDeleteFolder(folder.id)}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Folders</Text>
        <Text style={styles.headerSubtitle}>
          Organize your notes into folders
        </Text>
      </View>

      {folders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="folder-outline" size={80} color="#D1D5DB" />
          <Text style={styles.emptyText}>No folders yet</Text>
          <Text style={styles.emptySubtext}>
            Create folders to organize your notes
          </Text>
        </View>
      ) : (
        <FlatList
          data={folders}
          renderItem={renderFolderCard}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContainer}
        />
      )}

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => setShowCreateModal(true)}
        color="#fff"
      />

      {/* Create Folder Modal */}
      <Portal>
        <Modal
          visible={showCreateModal}
          onDismiss={() => setShowCreateModal(false)}
          contentContainerStyle={styles.modalContainer}>
          <Text style={styles.modalTitle}>Create New Folder</Text>

          <TextInput
            label="Folder Name"
            value={newFolderName}
            onChangeText={setNewFolderName}
            style={styles.input}
            mode="outlined"
          />

          <Text style={styles.colorLabel}>Folder Color</Text>
          <View style={styles.colorGrid}>
            {(Object.keys(NOTE_COLORS) as NoteColor[]).map(colorKey => (
              <TouchableOpacity
                key={colorKey}
                style={[
                  styles.colorOption,
                  {backgroundColor: NOTE_COLORS[colorKey]},
                  selectedColor === colorKey && styles.colorOptionSelected,
                ]}
                onPress={() => setSelectedColor(colorKey)}
              />
            ))}
          </View>

          <View style={styles.modalButtons}>
            <Button mode="outlined" onPress={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button mode="contained" onPress={handleCreateFolder}>
              Create
            </Button>
          </View>
        </Modal>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  listContainer: {
    padding: 16,
  },
  folderCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  folderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  folderDetails: {
    flex: 1,
  },
  folderName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  folderCount: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#6B7280',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#3B82F6',
  },
  modalContainer: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#111827',
  },
  input: {
    marginBottom: 16,
  },
  colorLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: '#111827',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
});
