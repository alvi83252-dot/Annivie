import { create } from 'zustand';

interface ToastStore {
  message: string | null;
  notify: (message: string) => void;
  dismiss: () => void;
}

let timer: ReturnType<typeof setTimeout> | null = null;

/** Small app-wide message used for import results and deletions. */
export const useToast = create<ToastStore>((set) => ({
  message: null,
  notify: (message) => {
    if (timer) clearTimeout(timer);
    set({ message });
    timer = setTimeout(() => set({ message: null }), 4000);
  },
  dismiss: () => {
    if (timer) clearTimeout(timer);
    timer = null;
    set({ message: null });
  },
}));
