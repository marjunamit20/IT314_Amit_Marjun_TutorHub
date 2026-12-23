import { create } from 'zustand';

interface BookingDraftState {
  topic: string;
  notes: string;
  setTopic: (topic: string) => void;
  setNotes: (notes: string) => void;
  clearDraft: () => void;
}

/**
 * Keeps the in-progress booking form while the user moves between screens.
 * The draft is cleared after a successful booking or after cancelling.
 */
export const useBookingDraftStore = create<BookingDraftState>((set) => ({
  topic: '',
  notes: '',
  setTopic: (topic) => set({ topic }),
  setNotes: (notes) => set({ notes }),
  clearDraft: () => set({ topic: '', notes: '' }),
}));
