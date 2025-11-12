import React, {useState} from 'react';
import {View, FlatList, StyleSheet, Text, TouchableOpacity} from 'react-native';
import {Searchbar} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {DatabaseService} from '../database/DatabaseService';
import type {Note} from '../database/DatabaseService';
import {NOTE_COLORS, PRIORITY_COLORS} from '../types';

export const SearchScreen = () => {
  const navigation = useNavigation<any>();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Note[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const dbService = DatabaseService.getInstance();

  const handleSearch = async (query: string) => {
    setSearchQuery(query);

    if (query.trim().length === 0) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    try {
      const results = await dbService.searchNotes(query);
      setSearchResults(results);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleNotePress = (note: Note) => {
    navigation.navigate('NoteEditor' as never, {mode: 'edit', noteId: note.id} as never);
  };

  const highlightText = (text: string, query: string) => {
    // Simple highlighting - could be enhanced
    return text;
  };

  const renderSearchResult = ({item: note}: {item: Note}) => {
    const noteColor = NOTE_COLORS[note.color];
    const priorityColor = PRIORITY_COLORS[note.priority];

    return (
      <TouchableOpacity
        style={[
          styles.resultCard,
          {borderLeftColor: noteColor, borderLeftWidth: 4},
        ]}
        onPress={() => handleNotePress(note)}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultTitle} numberOfLines={1}>
            {note.title || 'Untitled Note'}
          </Text>
          <MaterialCommunityIcons
            name="flag"
            size={16}
            color={priorityColor}
          />
        </View>

        <Text style={styles.resultContent} numberOfLines={3}>
          {note.contentPlain}
        </Text>

        <View style={styles.resultFooter}>
          <Text style={styles.resultMetadata}>{note.category}</Text>
          <Text style={styles.resultMetadata}>•</Text>
          <Text style={styles.resultMetadata}>{note.wordCount} words</Text>
          <Text style={styles.resultMetadata}>•</Text>
          <Text style={styles.resultMetadata}>
            {new Date(note.updatedAt).toLocaleDateString()}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Search notes..."
          onChangeText={handleSearch}
          value={searchQuery}
          style={styles.searchBar}
          loading={isSearching}
        />
      </View>

      {searchQuery.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="magnify" size={80} color="#D1D5DB" />
          <Text style={styles.emptyText}>Search your notes</Text>
          <Text style={styles.emptySubtext}>
            Type to search by title, content, or tags
          </Text>
        </View>
      ) : searchResults.length === 0 && !isSearching ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="file-search-outline" size={80} color="#D1D5DB" />
          <Text style={styles.emptyText}>No results found</Text>
          <Text style={styles.emptySubtext}>
            Try different keywords
          </Text>
        </View>
      ) : (
        <FlatList
          data={searchResults}
          renderItem={renderSearchResult}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContainer}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  searchContainer: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchBar: {
    elevation: 0,
    backgroundColor: '#F3F4F6',
  },
  listContainer: {
    padding: 16,
  },
  resultCard: {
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
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    flex: 1,
  },
  resultContent: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  resultFooter: {
    flexDirection: 'row',
    gap: 6,
  },
  resultMetadata: {
    fontSize: 12,
    color: '#9CA3AF',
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
});
