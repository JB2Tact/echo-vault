import React, { useState, useEffect, useRef } from 'react';
import { 
  Settings, Key, Check, AlertCircle, ExternalLink, Sparkles, 
  Wifi, WifiOff, RefreshCw, Download, Upload, Trash2, Shield, 
  Keyboard, HardDrive, FileJson
} from 'lucide-react';
import { Modal } from './Modal';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';
import { getApiKey, setApiKey, clearApiKey, hasApiKey } from '../utils/assemblyAI';
import { getGeminiApiKey, setGeminiApiKey, clearGeminiApiKey } from '../utils/gemini';
import { checkConnectivity, isOnline } from '../utils/network';
import { exportNotes, importNotes, getExportSizeEstimate } from '../utils/exportData';
import { clearAllData } from '../utils/storage';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  // AssemblyAI state
  const [assemblyKey, setAssemblyKeyState] = useState('');
  const [assemblyConfigured, setAssemblyConfigured] = useState(false);
  const [showAssemblyKey, setShowAssemblyKey] = useState(false);
  const [assemblySaved, setAssemblySaved] = useState(false);

  // Gemini state
  const [geminiKey, setGeminiKeyState] = useState('');
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [geminiSaved, setGeminiSaved] = useState(false);

  // Network state
  const [networkStatus, setNetworkStatus] = useState<{ checking: boolean; online: boolean }>({
    checking: true,
    online: isOnline(),
  });

  // Export/Import state
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<{ success: boolean; message: string } | null>(null);
  const [includeAudio, setIncludeAudio] = useState(false);
  const [exportSizeEstimate, setExportSizeEstimate] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clear data state
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');

  // Keyboard shortcuts modal
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);

  const checkNetwork = async () => {
    setNetworkStatus({ checking: true, online: isOnline() });
    const online = await checkConnectivity();
    setNetworkStatus({ checking: false, online });
  };

  useEffect(() => {
    if (isOpen) {
      // Load AssemblyAI key
      const existingAssemblyKey = getApiKey();
      setAssemblyConfigured(!!existingAssemblyKey);
      setAssemblyKeyState(existingAssemblyKey || '');
      setAssemblySaved(false);

      // Load Gemini key
      const existingGeminiKey = getGeminiApiKey();
      setGeminiConfigured(!!existingGeminiKey);
      setGeminiKeyState(existingGeminiKey || '');
      setGeminiSaved(false);

      // Check network status
      checkNetwork();

      // Get export size estimate
      getExportSizeEstimate(false).then(setExportSizeEstimate);

      // Reset other state
      setImportResult(null);
      setShowClearConfirm(false);
      setClearConfirmText('');
    }
  }, [isOpen]);

  // Update size estimate when includeAudio changes
  useEffect(() => {
    if (isOpen) {
      getExportSizeEstimate(includeAudio).then(setExportSizeEstimate);
    }
  }, [isOpen, includeAudio]);

  // Handle export
  const handleExport = async () => {
    setIsExporting(true);
    setExportProgress('Preparing export...');
    try {
      await exportNotes(includeAudio, (current, total) => {
        setExportProgress(`Processing note ${current} of ${total}...`);
      });
      setExportProgress(null);
    } catch (error) {
      console.error('Export failed:', error);
      setExportProgress(null);
    } finally {
      setIsExporting(false);
    }
  };

  // Handle import
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportResult(null);
    
    try {
      const result = await importNotes(file);
      setImportResult({
        success: true,
        message: `Imported ${result.imported} notes. ${result.skipped > 0 ? `Skipped ${result.skipped} duplicates.` : ''}`
      });
      
      // Reload page to show new notes
      if (result.imported > 0) {
        setTimeout(() => window.location.reload(), 1500);
      }
    } catch (error) {
      setImportResult({
        success: false,
        message: error instanceof Error ? error.message : 'Import failed'
      });
    } finally {
      setIsImporting(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Handle clear all data
  const handleClearData = async () => {
    if (clearConfirmText !== 'DELETE') return;
    
    setIsClearing(true);
    try {
      await clearAllData();
      window.location.reload();
    } catch (error) {
      console.error('Failed to clear data:', error);
      setIsClearing(false);
    }
  };

  const handleSaveAssembly = () => {
    if (assemblyKey.trim()) {
      setApiKey(assemblyKey.trim());
      setAssemblyConfigured(true);
      setAssemblySaved(true);
      setTimeout(() => setAssemblySaved(false), 2000);
    }
  };

  const handleClearAssembly = () => {
    clearApiKey();
    setAssemblyKeyState('');
    setAssemblyConfigured(false);
  };

  const handleSaveGemini = () => {
    if (geminiKey.trim()) {
      setGeminiApiKey(geminiKey.trim());
      setGeminiConfigured(true);
      setGeminiSaved(true);
      setTimeout(() => setGeminiSaved(false), 2000);
    }
  };

  const handleClearGemini = () => {
    clearGeminiApiKey();
    setGeminiKeyState('');
    setGeminiConfigured(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Settings" size="md">
      <div className="p-6 space-y-6">
        {/* Network Status Section */}
        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {networkStatus.checking ? (
                <RefreshCw size={18} className="text-white/40 animate-spin" />
              ) : networkStatus.online ? (
                <Wifi size={18} className="text-emerald-400" />
              ) : (
                <WifiOff size={18} className="text-red-400" />
              )}
              <div>
                <p className="text-sm font-medium text-white">Network Status</p>
                <p className="text-xs text-white/40">
                  {networkStatus.checking
                    ? 'Checking...'
                    : networkStatus.online
                    ? 'Online - AI features available'
                    : 'Offline - Using local processing'}
                </p>
              </div>
            </div>
            <button
              onClick={checkNetwork}
              disabled={networkStatus.checking}
              className="p-2 rounded-lg hover:bg-white/[0.05] transition-colors disabled:opacity-50"
              aria-label="Refresh network status"
            >
              <RefreshCw size={14} className={`text-white/40 ${networkStatus.checking ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* AssemblyAI Section */}
        <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center">
              <Key size={18} className="text-accent" />
            </div>
            <div>
              <h3 className="font-semibold text-white">AssemblyAI Transcription</h3>
              <p className="text-xs text-white/40">
                High-quality speech-to-text
              </p>
            </div>
          </div>

          {/* Status indicator */}
          <div className={`flex items-center gap-2 p-3 rounded-xl ${
            assemblyConfigured 
              ? 'bg-emerald-500/10 border border-emerald-500/20' 
              : 'bg-amber-500/10 border border-amber-500/20'
          }`}>
            {assemblyConfigured ? (
              <>
                <Check size={14} className="text-emerald-400" />
                <span className="text-sm text-emerald-400 font-medium">Configured</span>
              </>
            ) : (
              <>
                <AlertCircle size={14} className="text-amber-400" />
                <span className="text-sm text-amber-400">Not configured</span>
              </>
            )}
          </div>

          {/* API Key input */}
          <div>
            <label htmlFor="assembly-key" className="block text-xs font-medium text-white/50 mb-2">
              API Key
            </label>
            <div className="relative">
              <input
                id="assembly-key"
                type={showAssemblyKey ? 'text' : 'password'}
                value={assemblyKey}
                onChange={(e) => setAssemblyKeyState(e.target.value)}
                placeholder="Enter your API key..."
                className="w-full px-4 py-3 pr-20 bg-white/[0.03] border border-white/[0.08] rounded-xl text-white placeholder-white/30 focus:outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/20 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowAssemblyKey(!showAssemblyKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-white/40 hover:text-white font-medium"
              >
                {showAssemblyKey ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleSaveAssembly}
              disabled={!assemblyKey.trim()}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-accent hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-all font-medium text-sm"
            >
              {assemblySaved ? (
                <>
                  <Check size={14} />
                  Saved!
                </>
              ) : (
                'Save Key'
              )}
            </button>
            {assemblyConfigured && (
              <button
                onClick={handleClearAssembly}
                className="px-4 py-2.5 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] rounded-xl transition-all text-white/60 text-sm font-medium"
              >
                Clear
              </button>
            )}
          </div>

          {/* Help link */}
          <a
            href="https://www.assemblyai.com/dashboard/signup"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-xs text-accent hover:text-accent-hover transition-colors"
          >
            Get free API key (100 hours free)
            <ExternalLink size={12} />
          </a>
        </div>

        {/* Gemini Section */}
        <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-glow-purple/10 rounded-xl flex items-center justify-center">
              <Sparkles size={18} className="text-glow-purple" />
            </div>
            <div>
              <h3 className="font-semibold text-white">Gemini AI Summaries</h3>
              <p className="text-xs text-white/40">
                Intelligent note summaries
              </p>
            </div>
          </div>

          {/* Status indicator */}
          <div className={`flex items-center gap-2 p-3 rounded-xl ${
            geminiConfigured 
              ? 'bg-emerald-500/10 border border-emerald-500/20' 
              : 'bg-amber-500/10 border border-amber-500/20'
          }`}>
            {geminiConfigured ? (
              <>
                <Check size={14} className="text-emerald-400" />
                <span className="text-sm text-emerald-400 font-medium">Configured</span>
              </>
            ) : (
              <>
                <AlertCircle size={14} className="text-amber-400" />
                <span className="text-sm text-amber-400">Not configured</span>
              </>
            )}
          </div>

          {/* API Key input */}
          <div>
            <label htmlFor="gemini-key" className="block text-xs font-medium text-white/50 mb-2">
              API Key
            </label>
            <div className="relative">
              <input
                id="gemini-key"
                type={showGeminiKey ? 'text' : 'password'}
                value={geminiKey}
                onChange={(e) => setGeminiKeyState(e.target.value)}
                placeholder="Enter your API key..."
                className="w-full px-4 py-3 pr-20 bg-white/[0.03] border border-white/[0.08] rounded-xl text-white placeholder-white/30 focus:outline-none focus:border-glow-purple/50 focus:ring-2 focus:ring-glow-purple/20 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowGeminiKey(!showGeminiKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-white/40 hover:text-white font-medium"
              >
                {showGeminiKey ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleSaveGemini}
              disabled={!geminiKey.trim()}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-glow-purple hover:bg-glow-purple/80 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-all font-medium text-sm"
            >
              {geminiSaved ? (
                <>
                  <Check size={14} />
                  Saved!
                </>
              ) : (
                'Save Key'
              )}
            </button>
            {geminiConfigured && (
              <button
                onClick={handleClearGemini}
                className="px-4 py-2.5 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] rounded-xl transition-all text-white/60 text-sm font-medium"
              >
                Clear
              </button>
            )}
          </div>

          {/* Help link */}
          <a
            href="https://makersuite.google.com/app/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-xs text-glow-purple hover:text-glow-purple/80 transition-colors"
          >
            Get free API key from Google AI Studio
            <ExternalLink size={12} />
          </a>
        </div>

        {/* Data & Backup Section */}
        <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
              <HardDrive size={18} className="text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white">Data & Backup</h3>
              <p className="text-xs text-white/40">Export and import your notes</p>
            </div>
          </div>

          {/* Export */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Download size={14} className="text-white/40" />
                <span className="text-sm text-white/70">Export all notes</span>
              </div>
              <span className="text-xs text-white/40">~{exportSizeEstimate}</span>
            </div>
            
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAudio}
                onChange={(e) => setIncludeAudio(e.target.checked)}
                className="w-4 h-4 rounded border-white/20 bg-white/[0.05] text-accent focus:ring-accent/50"
              />
              <span className="text-xs text-white/50">Include audio files (larger export)</span>
            </label>

            <button
              onClick={handleExport}
              disabled={isExporting}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-xl transition-all text-sm font-medium text-blue-400 disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  {exportProgress || 'Exporting...'}
                </>
              ) : (
                <>
                  <FileJson size={14} />
                  Export to JSON
                </>
              )}
            </button>
          </div>

          {/* Import */}
          <div className="pt-3 border-t border-white/[0.06] space-y-3">
            <div className="flex items-center gap-2">
              <Upload size={14} className="text-white/40" />
              <span className="text-sm text-white/70">Import from backup</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
            
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] rounded-xl transition-all text-sm font-medium text-white/60 disabled:opacity-50"
            >
              {isImporting ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload size={14} />
                  Choose backup file
                </>
              )}
            </button>

            {importResult && (
              <div className={`flex items-center gap-2 p-3 rounded-xl text-sm ${
                importResult.success 
                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                  : 'bg-red-500/10 border border-red-500/20 text-red-400'
              }`}>
                {importResult.success ? <Check size={14} /> : <AlertCircle size={14} />}
                {importResult.message}
              </div>
            )}
          </div>
        </div>

        {/* Privacy Section */}
        <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center">
              <Shield size={18} className="text-emerald-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white">Privacy</h3>
              <p className="text-xs text-white/40">How your data is handled</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-white/60">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
              <Check size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              <p>All notes and recordings are stored <strong className="text-white/80">locally in your browser</strong>. Nothing is sent to our servers.</p>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-lg bg-white/[0.02] border border-white/[0.06]">
              <AlertCircle size={16} className="text-amber-400 mt-0.5 flex-shrink-0" />
              <p>If you enable <strong className="text-white/80">AssemblyAI</strong> or <strong className="text-white/80">Gemini</strong>, audio/text is sent to those services using your own API keys.</p>
            </div>
          </div>
        </div>

        {/* Keyboard Shortcuts */}
        <button
          onClick={() => setShowKeyboardShortcuts(true)}
          className="w-full flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.04] hover:border-white/[0.1] transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center">
              <Keyboard size={14} className="text-accent" />
            </div>
            <div className="text-left">
              <p className="text-sm font-medium text-white">Keyboard Shortcuts</p>
              <p className="text-xs text-white/40">View all available shortcuts</p>
            </div>
          </div>
          <span className="text-xs text-white/30">⌘K</span>
        </button>

        {/* About section */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white/[0.05] rounded-lg flex items-center justify-center">
              <Settings size={14} className="text-white/40" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">EchoVault</p>
              <p className="text-xs text-white/30">v1.0.0 • Local storage</p>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="p-5 rounded-xl bg-red-500/5 border border-red-500/10 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-500/10 rounded-xl flex items-center justify-center">
              <Trash2 size={18} className="text-red-400" />
            </div>
            <div>
              <h3 className="font-semibold text-red-400">Danger Zone</h3>
              <p className="text-xs text-white/40">Irreversible actions</p>
            </div>
          </div>

          {!showClearConfirm ? (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="w-full py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-xl transition-all text-sm font-medium text-red-400"
            >
              Delete All Data
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-red-300">
                This will permanently delete all your notes, recordings, and settings. Type <strong>DELETE</strong> to confirm.
              </p>
              <input
                type="text"
                value={clearConfirmText}
                onChange={(e) => setClearConfirmText(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="w-full px-4 py-2.5 bg-red-500/5 border border-red-500/20 rounded-xl text-white placeholder-red-300/40 focus:outline-none focus:ring-2 focus:ring-red-500/50"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowClearConfirm(false);
                    setClearConfirmText('');
                  }}
                  className="flex-1 py-2.5 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] rounded-xl transition-all text-sm font-medium text-white/60"
                >
                  Cancel
                </button>
                <button
                  onClick={handleClearData}
                  disabled={clearConfirmText !== 'DELETE' || isClearing}
                  className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-all text-sm font-medium text-white"
                >
                  {isClearing ? 'Deleting...' : 'Delete Everything'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Keyboard Shortcuts Modal */}
      <KeyboardShortcutsModal
        isOpen={showKeyboardShortcuts}
        onClose={() => setShowKeyboardShortcuts(false)}
      />
    </Modal>
  );
};

// Settings button component for the header
export const SettingsButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const configured = hasApiKey();
  
  return (
    <button
      onClick={onClick}
      className="relative p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.1] transition-all duration-200"
      aria-label="Settings"
    >
      <Settings size={18} className="text-white/70" />
      {!configured && (
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-amber-500 rounded-full border-2 border-dark-950" />
      )}
    </button>
  );
};
