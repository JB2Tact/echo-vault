import React from 'react';
import { Keyboard } from 'lucide-react';
import { Modal } from './Modal';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutItem {
  keys: string[];
  description: string;
}

const shortcuts: ShortcutItem[] = [
  { keys: ['⌘', 'K'], description: 'Open command palette' },
  { keys: ['⌘', 'R'], description: 'Start new recording' },
  { keys: ['⌘', 'B'], description: 'Browse categories' },
  { keys: ['⌘', 'G'], description: 'Open knowledge graph' },
  { keys: ['Esc'], description: 'Close modal / Cancel action' },
  { keys: ['Space'], description: 'Play / Pause audio (in note view)' },
  { keys: ['←', '→'], description: 'Skip backward / forward 10s' },
];

// Detect if user is on Mac or Windows
const isMac = typeof navigator !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0;

// Convert Mac symbols to Windows keys if needed
function formatKey(key: string): string {
  if (isMac) return key;
  
  const replacements: Record<string, string> = {
    '⌘': 'Ctrl',
    '⌥': 'Alt',
    '⇧': 'Shift',
  };
  
  return replacements[key] || key;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Keyboard Shortcuts" size="sm">
      <div className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
            <Keyboard size={20} className="text-accent" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Quick Actions</h3>
            <p className="text-xs text-white/40">Navigate faster with keyboard shortcuts</p>
          </div>
        </div>

        <div className="space-y-3">
          {shortcuts.map((shortcut, index) => (
            <div
              key={index}
              className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-white/[0.02] border border-white/[0.06]"
            >
              <span className="text-sm text-white/70">{shortcut.description}</span>
              <div className="flex items-center gap-1">
                {shortcut.keys.map((key, keyIndex) => (
                  <React.Fragment key={keyIndex}>
                    <kbd className="px-2 py-1 bg-white/[0.08] border border-white/[0.12] rounded text-xs font-mono text-white/80 min-w-[28px] text-center">
                      {formatKey(key)}
                    </kbd>
                    {keyIndex < shortcut.keys.length - 1 && (
                      <span className="text-white/30 text-xs">+</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 p-3 rounded-lg bg-accent/5 border border-accent/10">
          <p className="text-xs text-white/50 text-center">
            {isMac ? 'Use ⌘ (Command) for shortcuts on Mac' : 'Use Ctrl for shortcuts on Windows/Linux'}
          </p>
        </div>
      </div>
    </Modal>
  );
};
