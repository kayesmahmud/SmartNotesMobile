import * as SQLite from 'expo-sqlite';
import {NoteColor, PriorityLevel} from '../types';

export interface Note {
  id: string;
  title: string;
  content: string;
  contentPlain: string;
  color: NoteColor;
  priority: PriorityLevel;
  category: string;
  folderId?: string;
  tags?: string[];
  isFavorite: number;
  isArchived: number;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface Folder {
  id: string;
  name: string;
  color: NoteColor;
  sortOrder: number;
  parentId?: string;
  noteCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  id: number;
  theme: 'light' | 'dark' | 'auto';
  fontSize: 'small' | 'medium' | 'large';
  autoSave: number;
  autoSaveInterval: number;
  autoBackup: number;
  lastBackup?: string;
  googleDriveAccount?: string;
  defaultFolder: string;
  defaultCategory: string;
  updatedAt: string;
}

export interface BackupHistory {
  id: string;
  backupType: 'google_drive' | 'email' | 'local';
  noteCount: number;
  fileSize: number;
  status: 'success' | 'failed';
  errorMessage?: string;
  backupDate: string;
}

export interface NoteFilters {
  folderId?: string;
  category?: string;
  priority?: PriorityLevel;
  isArchived?: boolean;
  isFavorite?: boolean;
}

export class DatabaseService {
  private static instance: DatabaseService;
  private db: SQLite.SQLiteDatabase | null = null;

  private constructor() {}

  static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  async initialize(): Promise<void> {
    console.log('🔍 Initializing database...');

    this.db = await SQLite.openDatabaseAsync('smartnotes.db');

    console.log('🔍 Creating tables...');
    await this.createTables();

    console.log('✅ Database initialized successfully');
  }

  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Notes table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        contentPlain TEXT NOT NULL,
        color TEXT DEFAULT 'blue',
        priority TEXT DEFAULT 'medium',
        category TEXT DEFAULT 'general',
        folderId TEXT,
        tags TEXT,
        isFavorite INTEGER DEFAULT 0,
        isArchived INTEGER DEFAULT 0,
        wordCount INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL,
        deletedAt TEXT
      );
    `);

    // Folders table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS folders (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        color TEXT DEFAULT 'gray',
        sortOrder INTEGER DEFAULT 0,
        parentId TEXT,
        noteCount INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
    `);

    // Settings table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY,
        theme TEXT DEFAULT 'light',
        fontSize TEXT DEFAULT 'medium',
        autoSave INTEGER DEFAULT 1,
        autoSaveInterval INTEGER DEFAULT 3000,
        autoBackup INTEGER DEFAULT 0,
        lastBackup TEXT,
        googleDriveAccount TEXT,
        defaultFolder TEXT DEFAULT 'general',
        defaultCategory TEXT DEFAULT 'general',
        updatedAt TEXT NOT NULL
      );
    `);

    // Backup history table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS backup_history (
        id TEXT PRIMARY KEY,
        backupType TEXT NOT NULL,
        noteCount INTEGER NOT NULL,
        fileSize INTEGER NOT NULL,
        status TEXT NOT NULL,
        errorMessage TEXT,
        backupDate TEXT NOT NULL
      );
    `);

    console.log('✅ Tables created');
  }

  // ============ Note CRUD Operations ============

  async createNote(noteData: Partial<Note>): Promise<Note> {
    if (!this.db) throw new Error('Database not initialized');

    const id = this.generateId();
    const now = new Date().toISOString();
    const contentPlain = this.stripHtml(noteData.content || '');
    const wordCount = this.countWords(noteData.content || '');

    await this.db.runAsync(
      `INSERT INTO notes (id, title, content, contentPlain, color, priority, category, folderId, tags, wordCount, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        noteData.title || '',
        noteData.content || '',
        contentPlain,
        noteData.color || 'blue',
        noteData.priority || 'medium',
        noteData.category || 'general',
        noteData.folderId || null,
        this.serializeTags(noteData.tags),
        wordCount,
        now,
        now,
      ]
    );

    return this.getNoteById(id) as Promise<Note>;
  }

  async getNotes(filters?: NoteFilters): Promise<Note[]> {
    if (!this.db) throw new Error('Database not initialized');

    let query = 'SELECT * FROM notes WHERE deletedAt IS NULL';
    const params: any[] = [];

    if (filters?.folderId) {
      query += ' AND folderId = ?';
      params.push(filters.folderId);
    }
    if (filters?.category) {
      query += ' AND category = ?';
      params.push(filters.category);
    }
    if (filters?.priority) {
      query += ' AND priority = ?';
      params.push(filters.priority);
    }
    if (filters?.isArchived !== undefined) {
      query += ' AND isArchived = ?';
      params.push(filters.isArchived ? 1 : 0);
    }
    if (filters?.isFavorite !== undefined) {
      query += ' AND isFavorite = ?';
      params.push(filters.isFavorite ? 1 : 0);
    }

    query += ' ORDER BY updatedAt DESC';

    const result = await this.db.getAllAsync(query, params);
    return result.map(row => this.mapNote(row));
  }

  async getNoteById(id: string): Promise<Note | null> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.getFirstAsync(
      'SELECT * FROM notes WHERE id = ?',
      [id]
    );
    return result ? this.mapNote(result) : null;
  }

  async searchNotes(searchTerm: string): Promise<Note[]> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.getAllAsync(
      `SELECT * FROM notes
       WHERE deletedAt IS NULL
       AND (title LIKE ? OR contentPlain LIKE ? OR tags LIKE ?)
       ORDER BY updatedAt DESC`,
      [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`]
    );
    return result.map(row => this.mapNote(row));
  }

  async updateNote(id: string, updates: Partial<Note>): Promise<Note | null> {
    if (!this.db) throw new Error('Database not initialized');

    const sets: string[] = [];
    const params: any[] = [];

    if (updates.title !== undefined) {
      sets.push('title = ?');
      params.push(updates.title);
    }
    if (updates.content !== undefined) {
      sets.push('content = ?');
      params.push(updates.content);
      sets.push('contentPlain = ?');
      params.push(this.stripHtml(updates.content));
      sets.push('wordCount = ?');
      params.push(this.countWords(updates.content));
    }
    if (updates.color !== undefined) {
      sets.push('color = ?');
      params.push(updates.color);
    }
    if (updates.priority !== undefined) {
      sets.push('priority = ?');
      params.push(updates.priority);
    }
    if (updates.category !== undefined) {
      sets.push('category = ?');
      params.push(updates.category);
    }
    if (updates.folderId !== undefined) {
      sets.push('folderId = ?');
      params.push(updates.folderId);
    }
    if (updates.tags !== undefined) {
      sets.push('tags = ?');
      params.push(this.serializeTags(updates.tags));
    }

    sets.push('updatedAt = ?');
    params.push(new Date().toISOString());
    params.push(id);

    await this.db.runAsync(
      `UPDATE notes SET ${sets.join(', ')} WHERE id = ?`,
      params
    );

    return this.getNoteById(id);
  }

  async deleteNote(id: string, permanent: boolean = false): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    if (permanent) {
      await this.db.runAsync('DELETE FROM notes WHERE id = ?', [id]);
    } else {
      await this.db.runAsync(
        'UPDATE notes SET deletedAt = ? WHERE id = ?',
        [new Date().toISOString(), id]
      );
    }
  }

  async toggleFavorite(id: string): Promise<Note | null> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.runAsync(
      'UPDATE notes SET isFavorite = 1 - isFavorite WHERE id = ?',
      [id]
    );
    return this.getNoteById(id);
  }

  async toggleArchive(id: string): Promise<Note | null> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.runAsync(
      'UPDATE notes SET isArchived = 1 - isArchived WHERE id = ?',
      [id]
    );
    return this.getNoteById(id);
  }

  // ============ Folder Operations ============

  async createFolder(name: string, color: string = 'gray'): Promise<Folder> {
    if (!this.db) throw new Error('Database not initialized');

    const id = this.generateId();
    const now = new Date().toISOString();

    await this.db.runAsync(
      'INSERT INTO folders (id, name, color, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)',
      [id, name, color, now, now]
    );

    return this.getFolderById(id) as Promise<Folder>;
  }

  async getFolders(): Promise<Folder[]> {
    if (!this.db) throw new Error('Database not initialized');

    const folders = await this.db.getAllAsync(
      'SELECT * FROM folders ORDER BY sortOrder ASC, name ASC'
    ) as Folder[];

    // Update note counts
    for (const folder of folders) {
      const result = await this.db.getFirstAsync(
        'SELECT COUNT(*) as count FROM notes WHERE folderId = ? AND deletedAt IS NULL',
        [folder.id]
      ) as any;
      folder.noteCount = result.count;
    }

    return folders;
  }

  async getFolderById(id: string): Promise<Folder | null> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.getFirstAsync(
      'SELECT * FROM folders WHERE id = ?',
      [id]
    );
    return result as Folder | null;
  }

  async updateFolder(id: string, updates: Partial<Folder>): Promise<Folder | null> {
    if (!this.db) throw new Error('Database not initialized');

    const sets: string[] = [];
    const params: any[] = [];

    if (updates.name !== undefined) {
      sets.push('name = ?');
      params.push(updates.name);
    }
    if (updates.color !== undefined) {
      sets.push('color = ?');
      params.push(updates.color);
    }

    sets.push('updatedAt = ?');
    params.push(new Date().toISOString());
    params.push(id);

    await this.db.runAsync(
      `UPDATE folders SET ${sets.join(', ')} WHERE id = ?`,
      params
    );

    return this.getFolderById(id);
  }

  async deleteFolder(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Move notes to no folder
    await this.db.runAsync(
      'UPDATE notes SET folderId = NULL WHERE folderId = ?',
      [id]
    );

    await this.db.runAsync('DELETE FROM folders WHERE id = ?', [id]);
  }

  // ============ Settings Operations ============

  async getSettings(): Promise<Settings> {
    if (!this.db) throw new Error('Database not initialized');

    let settings = await this.db.getFirstAsync(
      'SELECT * FROM settings WHERE id = 1'
    ) as Settings | null;

    if (!settings) {
      const now = new Date().toISOString();
      await this.db.runAsync(
        `INSERT INTO settings (id, updatedAt) VALUES (1, ?)`,
        [now]
      );
      settings = await this.db.getFirstAsync(
        'SELECT * FROM settings WHERE id = 1'
      ) as Settings;
    }

    return settings;
  }

  async updateSettings(updates: Partial<Settings>): Promise<Settings> {
    if (!this.db) throw new Error('Database not initialized');

    const sets: string[] = [];
    const params: any[] = [];

    Object.entries(updates).forEach(([key, value]) => {
      if (key !== 'id') {
        sets.push(`${key} = ?`);
        params.push(value);
      }
    });

    sets.push('updatedAt = ?');
    params.push(new Date().toISOString());

    await this.db.runAsync(
      `UPDATE settings SET ${sets.join(', ')} WHERE id = 1`,
      params
    );

    return this.getSettings();
  }

  // ============ Backup Operations ============

  async exportDatabase(): Promise<string> {
    const notes = await this.getNotes();
    const folders = await this.getFolders();
    const settings = await this.getSettings();

    const backup = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      data: {
        notes,
        folders,
        settings,
      },
    };

    return JSON.stringify(backup, null, 2);
  }

  async importDatabase(backupJson: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const backup = JSON.parse(backupJson);

    // Clear existing data
    await this.db.runAsync('DELETE FROM notes');
    await this.db.runAsync('DELETE FROM folders');

    // Import folders
    if (backup.data.folders) {
      for (const folder of backup.data.folders) {
        await this.db.runAsync(
          'INSERT INTO folders (id, name, color, sortOrder, parentId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [folder.id, folder.name, folder.color, folder.sortOrder, folder.parentId, folder.createdAt, folder.updatedAt]
        );
      }
    }

    // Import notes
    if (backup.data.notes) {
      for (const note of backup.data.notes) {
        await this.db.runAsync(
          `INSERT INTO notes (id, title, content, contentPlain, color, priority, category, folderId, tags, isFavorite, isArchived, wordCount, createdAt, updatedAt, deletedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [note.id, note.title, note.content, note.contentPlain, note.color, note.priority, note.category, note.folderId, this.serializeTags(note.tags), note.isFavorite, note.isArchived, note.wordCount, note.createdAt, note.updatedAt, note.deletedAt]
        );
      }
    }
  }

  async logBackup(
    type: 'google_drive' | 'email' | 'local',
    noteCount: number,
    fileSize: number,
    status: 'success' | 'failed',
    errorMessage?: string
  ): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const id = this.generateId();
    await this.db.runAsync(
      'INSERT INTO backup_history (id, backupType, noteCount, fileSize, status, errorMessage, backupDate) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, type, noteCount, fileSize, status, errorMessage || null, new Date().toISOString()]
    );
  }

  async getBackupHistory(limit: number = 10): Promise<BackupHistory[]> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.getAllAsync(
      'SELECT * FROM backup_history ORDER BY backupDate DESC LIMIT ?',
      [limit]
    );
    return result as BackupHistory[];
  }

  // ============ Initial Data Setup ============

  async initializeDefaultData(): Promise<void> {
    const folders = await this.getFolders();
    if (folders.length === 0) {
      console.log('🔍 Creating default folders...');
      await this.createFolder('General', 'blue');
      await this.createFolder('Work', 'red');
      await this.createFolder('Personal', 'green');
      await this.createFolder('Archive', 'gray');
      console.log('✅ Default folders created');
    }

    await this.getSettings();
  }

  // ============ Helper Methods ============

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private mapNote(row: any): Note {
    let tags: string[] = [];
    const rawTags = row.tags;

    if (rawTags !== null && rawTags !== undefined) {
      if (Array.isArray(rawTags)) {
        tags = rawTags;
      } else if (typeof rawTags === 'string') {
        try {
          const parsed = JSON.parse(rawTags);
          if (Array.isArray(parsed)) {
            tags = parsed;
          } else if (parsed) {
            tags = [String(parsed)];
          }
        } catch {
          tags = rawTags
            .split(',')
            .map(tag => tag.trim())
            .filter(tag => tag.length > 0);
        }
      }
    }

    return {...row, tags};
  }

  private serializeTags(tags?: string[] | string | null): string | null {
    if (!tags) {
      return null;
    }

    if (typeof tags === 'string') {
      return tags;
    }

    if (Array.isArray(tags) && tags.length === 0) {
      return null;
    }

    try {
      return JSON.stringify(tags);
    } catch {
      return null;
    }
  }

  private stripHtml(html: string): string {
    return html.replace(/<[^>]*>/g, '').trim();
  }

  private countWords(text: string): number {
    const plain = this.stripHtml(text);
    return plain.split(/\s+/).filter(word => word.length > 0).length;
  }

  // ============ Statistics ============

  async getStatistics() {
    if (!this.db) throw new Error('Database not initialized');

    const total = await this.db.getFirstAsync(
      'SELECT COUNT(*) as count FROM notes WHERE deletedAt IS NULL AND isArchived = 0'
    ) as any;

    const archived = await this.db.getFirstAsync(
      'SELECT COUNT(*) as count FROM notes WHERE deletedAt IS NULL AND isArchived = 1'
    ) as any;

    const favorite = await this.db.getFirstAsync(
      'SELECT COUNT(*) as count FROM notes WHERE deletedAt IS NULL AND isFavorite = 1'
    ) as any;

    return {
      totalNotes: total.count,
      archivedNotes: archived.count,
      favoriteNotes: favorite.count,
    };
  }
}
