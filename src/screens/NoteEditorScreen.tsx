import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Text,
  TouchableOpacity,
} from 'react';
import {
  IconButton,
  Menu,
  Chip,
  Portal,
  Modal,
  Button,
} from 'react-native-paper';
import {useRoute, useNavigation} from '@react-navigation/native';
import {DatabaseService} from '../database/DatabaseService';
import {Note} from '../database/entities/Note.entity';
import {
  NOTE_COLORS,
  PRIORITY_COLORS,
  DEFAULT_CATEGORIES,
  NoteColor,
  PriorityLevel,
} from '../types';

export const NoteEditorScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const {mode, noteId} = route.params as {mode: 'create' | 'edit'; noteId?: string};

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState<NoteColor>('blue');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [category, setCategory] = useState('General');
  const [tags, setTags] = useState<string[]>([]);
  const [wordCount, setWordCount] = useState(0);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showCategoryMenu, setShowCategoryMenu] = useState(false);
  const [showPriorityMenu, setShowPriorityMenu] = useState(false);

  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const dbService = DatabaseService.getInstance();

  useEffect(() => {
    if (mode === 'edit' && noteId) {
      loadNote();
    }
  }, [mode, noteId]);

  useEffect(() => {
    // Auto-save mechanism
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      if (title || content) {
        saveNote();
      }
    }, 3000); // Auto-save every 3 seconds

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [title, content, color, priority, category, tags]);

  useEffect(() => {
    // Update word count
    const words = content.trim().split(/\s+/).filter(w => w.length > 0).length;
    setWordCount(words);
  }, [content]);

  const loadNote = async () => {
    try {
      const note = await dbService.getNoteById(noteId!);
      if (note) {
        setTitle(note.title);
        setContent(note.content);
        setColor(note.color as NoteColor);
        setPriority(note.priority);
        setCategory(note.category);
        setTags(note.tags || []);
      }
    } catch (error) {
      console.error('Failed to load note:', error);
    }
  };

  const saveNote = async () => {
    try {
      if (mode === 'create' && noteId) {
        // Already has an ID, update it
        await dbService.updateNote(noteId, {
          title,
          content,
          color,
          priority,
          category,
          tags,
        });
      } else if (mode === 'create') {
        // Create new note and store its ID
        const newNote = await dbService.createNote({
          title,
          content,
          color,
          priority,
          category,
          tags,
        });
        // Update route params with new note ID
        navigation.setParams({noteId: newNote.id, mode: 'edit'} as never);
      } else {
        // Update existing note
        await dbService.updateNote(noteId!, {
          title,
          content,
          color,
          priority,
          category,
          tags,
        });
      }
      setLastSaved(new Date());
    } catch (error) {
      console.error('Failed to save note:', error);
    }
  };

  const handleDelete = async () => {
    if (noteId) {
      await dbService.deleteNote(noteId);
      navigation.goBack();
    }
  };

  const handleArchive = async () => {
    if (noteId) {
      await dbService.toggleArchive(noteId);
      navigation.goBack();
    }
  };

  const handleBack = async () => {
    // Force save before going back
    if (title || content) {
      await saveNote();
    }
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.toolbar}>
        <View style={styles.toolbarLeft}>
          <TouchableOpacity
            onPress={() => setShowColorPicker(true)}
            style={[styles.colorButton, {backgroundColor: NOTE_COLORS[color]}]}>
            <Text style={styles.colorButtonText}>●</Text>
          </TouchableOpacity>

          <Menu
            visible={showPriorityMenu}
            onDismiss={() => setShowPriorityMenu(false)}
            anchor={
              <IconButton
                icon="flag"
                size={20}
                iconColor={PRIORITY_COLORS[priority]}
                onPress={() => setShowPriorityMenu(true)}
              />
            }>
            {(['urgent', 'high', 'medium', 'low'] as PriorityLevel[]).map(p => (
              <Menu.Item
                key={p}
                onPress={() => {
                  setPriority(p);
                  setShowPriorityMenu(false);
                }}
                title={p.charAt(0).toUpperCase() + p.slice(1)}
                leadingIcon="flag"
              />
            ))}
          </Menu>

          <Menu
            visible={showCategoryMenu}
            onDismiss={() => setShowCategoryMenu(false)}
            anchor={
              <Chip
                onPress={() => setShowCategoryMenu(true)}
                style={styles.categoryChip}>
                {category}
              </Chip>
            }>
            {DEFAULT_CATEGORIES.map(cat => (
              <Menu.Item
                key={cat}
                onPress={() => {
                  setCategory(cat);
                  setShowCategoryMenu(false);
                }}
                title={cat}
              />
            ))}
          </Menu>
        </View>

        <View style={styles.toolbarRight}>
          {lastSaved && (
            <Text style={styles.savedText}>
              Saved {lastSaved.toLocaleTimeString()}
            </Text>
          )}
          {mode === 'edit' && (
            <>
              <IconButton
                icon="archive"
                size={20}
                onPress={handleArchive}
              />
              <IconButton
                icon="delete"
                size={20}
                onPress={handleDelete}
              />
            </>
          )}
        </View>
      </View>

      <ScrollView style={styles.editorContainer}>
        <TextInput
          style={styles.titleInput}
          placeholder="Note title..."
          placeholderTextColor="#9CA3AF"
          value={title}
          onChangeText={setTitle}
          multiline
        />

        <TextInput
          style={styles.contentInput}
          placeholder="Start typing your note..."
          placeholderTextColor="#9CA3AF"
          value={content}
          onChangeText={setContent}
          multiline
          textAlignVertical="top"
        />
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {wordCount} words • {content.length} characters
        </Text>
      </View>

      {/* Color Picker Modal */}
      <Portal>
        <Modal
          visible={showColorPicker}
          onDismiss={() => setShowColorPicker(false)}
          contentContainerStyle={styles.modalContainer}>
          <Text style={styles.modalTitle}>Choose Color</Text>
          <View style={styles.colorGrid}>
            {(Object.keys(NOTE_COLORS) as NoteColor[]).map(colorKey => (
              <TouchableOpacity
                key={colorKey}
                style={[
                  styles.colorOption,
                  {backgroundColor: NOTE_COLORS[colorKey]},
                  color === colorKey && styles.colorOptionSelected,
                ]}
                onPress={() => {
                  setColor(colorKey);
                  setShowColorPicker(false);
                }}
              />
            ))}
          </View>
        </Modal>
      </Portal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  toolbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toolbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorButtonText: {
    color: '#fff',
    fontSize: 18,
  },
  categoryChip: {
    height: 32,
  },
  savedText: {
    fontSize: 12,
    color: '#10B981',
    marginRight: 8,
  },
  editorContainer: {
    flex: 1,
    padding: 16,
  },
  titleInput: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
    padding: 0,
  },
  contentInput: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    flex: 1,
    minHeight: 300,
    padding: 0,
  },
  footer: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  footerText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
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
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorOption: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: '#111827',
  },
});
