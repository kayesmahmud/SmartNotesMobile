export type NoteColor =
  | 'blue'
  | 'red'
  | 'green'
  | 'yellow'
  | 'purple'
  | 'pink'
  | 'orange'
  | 'teal'
  | 'indigo'
  | 'gray';

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

export type ThemeMode = 'light' | 'dark' | 'auto';

export type FontSize = 'small' | 'medium' | 'large';

export interface NoteFormData {
  title: string;
  content: string;
  color: NoteColor;
  priority: PriorityLevel;
  category: string;
  folderId?: string;
  tags?: string[];
}

export interface FolderFormData {
  name: string;
  color: string;
}

export const PRIORITY_COLORS: Record<PriorityLevel, string> = {
  urgent: '#EF4444',
  high: '#F97316',
  medium: '#EAB308',
  low: '#10B981',
};

export const NOTE_COLORS: Record<NoteColor, string> = {
  blue: '#3B82F6',
  red: '#EF4444',
  green: '#10B981',
  yellow: '#EAB308',
  purple: '#A855F7',
  pink: '#EC4899',
  orange: '#F97316',
  teal: '#14B8A6',
  indigo: '#6366F1',
  gray: '#6B7280',
};

export const DEFAULT_CATEGORIES = [
  'General',
  'Work',
  'Personal',
  'Ideas',
  'Tasks',
  'Meeting',
  'Study',
  'Projects',
];
