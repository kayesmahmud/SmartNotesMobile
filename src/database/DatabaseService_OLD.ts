import {DataSource, Repository, Like} from 'typeorm';
import * as SQLite from 'expo-sqlite';
import {Note} from './entities/Note.entity';
import {Folder} from './entities/Folder.entity';
import {Settings} from './entities/Settings.entity';
import {BackupHistory} from './entities/BackupHistory.entity';

export interface NoteFilters {
  folderId?: string;
  category?: string;
  priority?: string;
  isArchived?: boolean;
  isFavorite?: boolean;
}

export class DatabaseService {
  private static instance: DatabaseService;
  private dataSource!: DataSource;
  private noteRepository!: Repository<Note>;
  private folderRepository!: Repository<Folder>;
  private settingsRepository!: Repository<Settings>;
  private backupHistoryRepository!: Repository<BackupHistory>;

  private constructor() {}

  static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  async initialize(): Promise<void> {
    this.dataSource = new DataSource({
      type: 'expo',
      database: 'smartnotes.db',
      driver: SQLite,
      logging: __DEV__,
      synchronize: true,
      entities: [Note, Folder, Settings, BackupHistory],
    });

    await this.dataSource.initialize();

    this.noteRepository = this.dataSource.getRepository(Note);
    this.folderRepository = this.dataSource.getRepository(Folder);
    this.settingsRepository = this.dataSource.getRepository(Settings);
    this.backupHistoryRepository = this.dataSource.getRepository(BackupHistory);
  }

  // ============ Note CRUD Operations ============

  async createNote(noteData: Partial<Note>): Promise<Note> {
    const note = this.noteRepository.create({
      ...noteData,
      contentPlain: this.stripHtml(noteData.content || ''),
      wordCount: this.countWords(noteData.content || ''),
    });
    return await this.noteRepository.save(note);
  }

  async getNotes(filters?: NoteFilters): Promise<Note[]> {
    const query = this.noteRepository
      .createQueryBuilder('note')
      .where('note.deletedAt IS NULL');

    if (filters?.folderId) {
      query.andWhere('note.folderId = :folderId', {folderId: filters.folderId});
    }
    if (filters?.category) {
      query.andWhere('note.category = :category', {category: filters.category});
    }
    if (filters?.priority) {
      query.andWhere('note.priority = :priority', {priority: filters.priority});
    }
    if (filters?.isArchived !== undefined) {
      query.andWhere('note.isArchived = :isArchived', {
        isArchived: filters.isArchived ? 1 : 0,
      });
    }
    if (filters?.isFavorite !== undefined) {
      query.andWhere('note.isFavorite = :isFavorite', {
        isFavorite: filters.isFavorite ? 1 : 0,
      });
    }

    return await query.orderBy('note.updatedAt', 'DESC').getMany();
  }

  async getNoteById(id: string): Promise<Note | null> {
    return await this.noteRepository.findOne({
      where: {id},
    });
  }

  async searchNotes(searchTerm: string): Promise<Note[]> {
    return await this.noteRepository
      .createQueryBuilder('note')
      .where('note.deletedAt IS NULL')
      .andWhere(
        '(note.title LIKE :search OR note.contentPlain LIKE :search OR note.tags LIKE :search)',
        {search: `%${searchTerm}%`},
      )
      .orderBy('note.updatedAt', 'DESC')
      .getMany();
  }

  async updateNote(id: string, updates: Partial<Note>): Promise<Note | null> {
    const updateData: any = {...updates};

    if (updates.content) {
      updateData.contentPlain = this.stripHtml(updates.content);
      updateData.wordCount = this.countWords(updates.content);
    }

    await this.noteRepository.update(id, updateData);
    return await this.noteRepository.findOne({where: {id}});
  }

  async deleteNote(id: string, permanent: boolean = false): Promise<void> {
    if (permanent) {
      await this.noteRepository.delete(id);
    } else {
      await this.noteRepository.update(id, {deletedAt: new Date()});
    }
  }

  async toggleFavorite(id: string): Promise<Note | null> {
    const note = await this.noteRepository.findOne({where: {id}});
    if (note) {
      note.isFavorite = note.isFavorite ? 0 : 1;
      await this.noteRepository.save(note);
    }
    return note;
  }

  async toggleArchive(id: string): Promise<Note | null> {
    const note = await this.noteRepository.findOne({where: {id}});
    if (note) {
      note.isArchived = note.isArchived ? 0 : 1;
      await this.noteRepository.save(note);
    }
    return note;
  }

  // ============ Folder Operations ============

  async createFolder(
    name: string,
    color: string = 'gray',
  ): Promise<Folder> {
    const folder = this.folderRepository.create({name, color});
    return await this.folderRepository.save(folder);
  }

  async getFolders(): Promise<Folder[]> {
    const folders = await this.folderRepository.find({
      order: {sortOrder: 'ASC', name: 'ASC'},
    });

    // Update note counts
    for (const folder of folders) {
      folder.noteCount = await this.noteRepository.count({
        where: {folderId: folder.id, deletedAt: undefined},
      });
    }

    return folders;
  }

  async getFolderById(id: string): Promise<Folder | null> {
    return await this.folderRepository.findOne({where: {id}});
  }

  async updateFolder(
    id: string,
    updates: Partial<Folder>,
  ): Promise<Folder | null> {
    await this.folderRepository.update(id, updates);
    return await this.folderRepository.findOne({where: {id}});
  }

  async deleteFolder(id: string): Promise<void> {
    // Move notes to "General" folder before deleting
    await this.noteRepository.update({folderId: id}, {folderId: undefined});
    await this.folderRepository.delete(id);
  }

  // ============ Settings Operations ============

  async getSettings(): Promise<Settings> {
    let settings = await this.settingsRepository.findOne({where: {id: 1}});
    if (!settings) {
      settings = this.settingsRepository.create({id: 1});
      await this.settingsRepository.save(settings);
    }
    return settings;
  }

  async updateSettings(updates: Partial<Settings>): Promise<Settings> {
    await this.settingsRepository.update(1, updates);
    return await this.getSettings();
  }

  // ============ Backup Operations ============

  async exportDatabase(): Promise<string> {
    const notes = await this.getNotes();
    const folders = await this.folderRepository.find();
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
    const backup = JSON.parse(backupJson);

    // Clear existing data
    await this.noteRepository.clear();
    await this.folderRepository.clear();

    // Import data
    if (backup.data.folders) {
      await this.folderRepository.save(backup.data.folders);
    }
    if (backup.data.notes) {
      await this.noteRepository.save(backup.data.notes);
    }
    if (backup.data.settings) {
      await this.settingsRepository.save(backup.data.settings);
    }
  }

  async logBackup(
    type: 'google_drive' | 'email' | 'local',
    noteCount: number,
    fileSize: number,
    status: 'success' | 'failed',
    errorMessage?: string,
  ): Promise<void> {
    const backup = this.backupHistoryRepository.create({
      backupType: type,
      noteCount,
      fileSize,
      status,
      errorMessage,
    });
    await this.backupHistoryRepository.save(backup);
  }

  async getBackupHistory(limit: number = 10): Promise<BackupHistory[]> {
    return await this.backupHistoryRepository.find({
      order: {backupDate: 'DESC'},
      take: limit,
    });
  }

  // ============ Initial Data Setup ============

  async initializeDefaultData(): Promise<void> {
    // Create default folders if they don't exist
    const existingFolders = await this.folderRepository.count();
    if (existingFolders === 0) {
      await this.createFolder('General', 'blue');
      await this.createFolder('Work', 'red');
      await this.createFolder('Personal', 'green');
      await this.createFolder('Archive', 'gray');
    }

    // Create default settings if they don't exist
    await this.getSettings();
  }

  // ============ Helper Methods ============

  private stripHtml(html: string): string {
    return html.replace(/<[^>]*>/g, '').trim();
  }

  private countWords(text: string): number {
    const plain = this.stripHtml(text);
    return plain.split(/\s+/).filter(word => word.length > 0).length;
  }

  // ============ Statistics ============

  async getStatistics() {
    const totalNotes = await this.noteRepository.count({
      where: {deletedAt: undefined, isArchived: 0},
    });
    const archivedNotes = await this.noteRepository.count({
      where: {deletedAt: undefined, isArchived: 1},
    });
    const favoriteNotes = await this.noteRepository.count({
      where: {deletedAt: undefined, isFavorite: 1},
    });

    return {
      totalNotes,
      archivedNotes,
      favoriteNotes,
    };
  }
}
