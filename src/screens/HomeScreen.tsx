import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Text,
  RefreshControl,
} from 'react-native';
import {FAB, Searchbar, Chip, IconButton} from 'react-native-paper';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {DatabaseService} from '../database/DatabaseService';
import type {Note} from '../database/DatabaseService';
import {NOTE_COLORS, PRIORITY_COLORS, PriorityLevel} from '../types';

const normalizeTags = (tags: unknown): string[] => {
  if (!tags) {
    return [];
  }

  if (Array.isArray(tags)) {
    return tags
      .map(tag => (typeof tag === 'string' ? tag.trim() : ''))
      .filter(Boolean);
  }

  if (typeof tags === 'string') {
    try {
      const parsed = JSON.parse(tags);
      if (Array.isArray(parsed)) {
        return parsed
          .map(tag => (typeof tag === 'string' ? tag.trim() : ''))
          .filter(Boolean);
      }
    } catch {
      // Fall through to comma-separated parsing
    }

    return tags
      .split(',')
      .map(tag => tag.trim())
      .filter(Boolean);
  }

  return [];
};

export const HomeScreen = () => {
  const navigation = useNavigation<any>();
  const [notes, setNotes] = useState<Note[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'favorite' | 'archived'>('all');

  const dbService = DatabaseService.getInstance();

  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, [filter]),
  );

  const loadNotes = async () => {
    try {
      const filters: any = {};
      if (filter === 'favorite') {
        filters.isFavorite = true;
      } else if (filter === 'archived') {
        filters.isArchived = true;
      } else {
        filters.isArchived = false;
      }

      const loadedNotes = await dbService.getNotes(filters);
      setNotes(loadedNotes);
    } catch (error) {
      console.error('Failed to load notes:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotes();
    setRefreshing(false);
  };

  const handleCreateNote = () => {
    navigation.navigate('NoteEditor' as never, {mode: 'create'} as never);
  };

  const handleNotePress = (note: Note) => {
    navigation.navigate('NoteEditor' as never, {mode: 'edit', noteId: note.id} as never);
  };

  const handleToggleFavorite = async (noteId: string) => {
    await dbService.toggleFavorite(noteId);
    loadNotes();
  };

  const getPriorityIcon = (priority: PriorityLevel) => {
    const icons = {
      urgent: 'alert-circle',
      high: 'arrow-up-circle',
      medium: 'minus-circle',
      low: 'arrow-down-circle',
    };
    return icons[priority];
  };

  const renderNoteCard = ({item: note}: {item: Note}) => {
    const priorityColor = PRIORITY_COLORS[note.priority];
    const noteColor = NOTE_COLORS[note.color];
    const tags = normalizeTags(note.tags);

    return (
      <TouchableOpacity
        style={[styles.noteCard, {borderLeftColor: noteColor, borderLeftWidth: 4}]}
        onPress={() => handleNotePress(note)}>
        <View style={styles.noteHeader}>
          <View style={styles.noteTitle}>
            <Text style={styles.noteTitleText} numberOfLines={1}>
              {note.title || 'Untitled Note'}
            </Text>
            {note.isFavorite === 1 && (
              <MaterialCommunityIcons name="star" size={16} color="#EAB308" />
            )}
          </View>
          <IconButton
            icon={note.isFavorite ? 'star' : 'star-outline'}
            size={20}
            iconColor="#EAB308"
            onPress={() => handleToggleFavorite(note.id)}
          />
        </View>

        <Text style={styles.noteContent} numberOfLines={3}>
          {note.contentPlain}
        </Text>

        <View style={styles.noteFooter}>
          <View style={styles.noteMetadata}>
          <MaterialCommunityIcons
            name={getPriorityIcon(note.priority)}
            size={16}
            color={priorityColor}
          />
            <Text style={styles.noteMetadataText}>{note.category}</Text>
            <Text style={styles.noteMetadataText}>•</Text>
            <Text style={styles.noteMetadataText}>{note.wordCount} words</Text>
          </View>
          <Text style={styles.noteDate}>
            {new Date(note.updatedAt).toLocaleDateString()}
          </Text>
        </View>

        {tags.length > 0 && (
          <View style={styles.tagContainer}>
            {tags.slice(0, 3).map((tag, index) => (
              <Chip key={index} style={styles.tag} textStyle={styles.tagText}>
                #{tag}
              </Chip>
            ))}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>SmartNotes</Text>
        <View style={styles.filterContainer}>
          <Chip
            selected={filter === 'all'}
            onPress={() => setFilter('all')}
            style={styles.filterChip}>
            All
          </Chip>
          <Chip
            selected={filter === 'favorite'}
            onPress={() => setFilter('favorite')}
            style={styles.filterChip}>
            Favorites
          </Chip>
          <Chip
            selected={filter === 'archived'}
            onPress={() => setFilter('archived')}
            style={styles.filterChip}>
            Archived
          </Chip>
        </View>
      </View>

      {notes.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="note-text-outline" size={80} color="#D1D5DB" />
          <Text style={styles.emptyText}>No notes yet</Text>
          <Text style={styles.emptySubtext}>
            Tap the + button to create your first note
          </Text>
        </View>
      ) : (
        <FlatList
          data={notes}
          renderItem={renderNoteCard}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={handleCreateNote}
        color="#fff"
      />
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
    marginBottom: 12,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    height: 32,
  },
  listContainer: {
    padding: 16,
  },
  noteCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  noteTitle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noteTitleText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    flex: 1,
  },
  noteContent: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  noteFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  noteMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noteMetadataText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  noteDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  tagContainer: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  tag: {
    height: 24,
    backgroundColor: '#E0E7FF',
  },
  tagText: {
    fontSize: 11,
    color: '#3730A3',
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
});
