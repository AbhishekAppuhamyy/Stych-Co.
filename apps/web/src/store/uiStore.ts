"use client";

import { create } from "zustand";

export interface UiState {
  mobileMenuOpen: boolean;
  activeModal: string | null;
  setMobileMenuOpen: (open: boolean) => void;
  toggleMobileMenu: () => void;
  openModal: (modalId: string) => void;
  closeModal: () => void;
  reset: () => void;
}

const INITIAL_UI_STATE = {
  mobileMenuOpen: false,
  activeModal: null as string | null,
};

export const useUiStore = create<UiState>((set) => ({
  ...INITIAL_UI_STATE,
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  toggleMobileMenu: () => set((state) => ({ mobileMenuOpen: !state.mobileMenuOpen })),
  openModal: (modalId) => set({ activeModal: modalId }),
  closeModal: () => set({ activeModal: null }),
  reset: () => set(INITIAL_UI_STATE),
}));
