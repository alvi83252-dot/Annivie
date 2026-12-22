import { create } from 'zustand';

/** The browser event that lets a page ask the user to install the web app. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface InstallStore {
  canInstall: boolean;
  standalone: boolean;
  init: () => void;
  install: () => Promise<void>;
}

let promptEvent: InstallPromptEvent | null = null;

/** True when the app is already open as an installed app or home-screen shortcut. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches;
}

export const useInstall = create<InstallStore>((set) => ({
  canInstall: false,
  standalone: false,

  init: () => {
    if (typeof window === 'undefined') return;
    set({ standalone: isStandalone() });

    const media = window.matchMedia('(display-mode: standalone)');
    media.addEventListener?.('change', () => set({ standalone: isStandalone() }));

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      promptEvent = event as InstallPromptEvent;
      set({ canInstall: true });
    });

    window.addEventListener('appinstalled', () => {
      promptEvent = null;
      set({ canInstall: false, standalone: true });
    });
  },

  install: async () => {
    if (!promptEvent) return;
    const event = promptEvent;
    promptEvent = null;
    set({ canInstall: false });
    await event.prompt();
    await event.userChoice.catch(() => undefined);
  },
}));

/** True when get() would report a usable install prompt. Kept for tests. */
export function canPromptInstall(): boolean {
  return Boolean(promptEvent) || useInstall.getState().canInstall;
}
