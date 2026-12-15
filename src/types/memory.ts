export type MemoryCategory = 'Milestone' | 'Craft' | 'Travel' | 'Reflection' | 'Everyday';

export interface MemoryEntry {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  location: string;
  category: MemoryCategory;
  reflection: string;
  tags: string[];
  imageDataUrl: string | null;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
}

export const MEMORY_CATEGORIES: MemoryCategory[] = [
  'Milestone',
  'Craft',
  'Travel',
  'Reflection',
  'Everyday'
];
