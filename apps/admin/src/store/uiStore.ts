import { create } from "zustand";

export interface AdminUiState {
  sidebarCollapsed: boolean;
  activeModal: string | null;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  openModal: (modalId: string) => void;
  closeModal: () => void;
  reset: () => void;
}

const INITIAL_ADMIN_UI_STATE = {
  sidebarCollapsed: false,
  activeModal: null as string | null,
};

export const useAdminUiStore = create<AdminUiState>((set) => ({
  ...INITIAL_ADMIN_UI_STATE,
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  openModal: (modalId) => set({ activeModal: modalId }),
  closeModal: () => set({ activeModal: null }),
  reset: () => set(INITIAL_ADMIN_UI_STATE),
}));
