import { create } from 'zustand';

export type Note = {
  id: string;
  propertyId: string;
  content: string;
  category: string;
  pinned: boolean;
  createdAt: string;
};

type NotesStore = {
  notes: Note[];
  addNote: (propertyId: string, content: string, category: string) => void;
  updateNote: (id: string, updates: Partial<Pick<Note, 'content' | 'category' | 'pinned'>>) => void;
  togglePin: (id: string) => void;
  deleteNote: (id: string) => void;
};

export const useNotesStore = create<NotesStore>((set) => ({
  notes: [],

  addNote: (propertyId, content, category) =>
    set((state) => ({
      notes: [
        ...state.notes,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          propertyId,
          content,
          category,
          pinned: false,
          createdAt: new Date().toISOString(),
        },
      ],
    })),

  updateNote: (id, updates) =>
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, ...updates } : n)),
    })),

  togglePin: (id) =>
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)),
    })),

  deleteNote: (id) =>
    set((state) => ({ notes: state.notes.filter((n) => n.id !== id) })),
}));
