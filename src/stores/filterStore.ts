import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ALL_CATEGORY } from '../data/sessions';
interface FilterState {
  searchQuery: string; category: string;
  setSearchQuery: (query: string) => void; setCategory: (category: string) => void; resetFilters: () => void;
}
export const useFilterStore = create<FilterState>()(persist((set) => ({
  searchQuery: '', category: ALL_CATEGORY,
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setCategory: (category) => set({ category }),
  resetFilters: () => set({ searchQuery: '', category: ALL_CATEGORY }),
}), { name: '@tutorhub/filter-store-v1', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: (state) => ({ searchQuery: state.searchQuery, category: state.category }) }));
