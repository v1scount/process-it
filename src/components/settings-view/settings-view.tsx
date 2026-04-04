import React from 'react';
import { FolderOpen, Download } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useAppStore } from '@/store';
import type { DownloadMode } from '@/store/slices/settingsSlice';

function SettingSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {description && (
          <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}

function DownloadModeOption({
  value,
  current,
  label,
  description,
  onChange,
}: {
  value: DownloadMode;
  current: DownloadMode;
  label: string;
  description: string;
  onChange: (v: DownloadMode) => void;
}) {
  const isActive = value === current;

  return (
    <button
      type="button"
      onClick={() => onChange(value)}
      className={cn(
        'flex items-start gap-3 rounded-xl border p-4 text-left transition-colors duration-150 w-full',
        isActive
          ? 'border-primary bg-primary/5'
          : 'border-border bg-card hover:border-muted-foreground/40 hover:bg-accent/40',
      )}
    >
      <span
        className={cn(
          'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
          isActive ? 'border-primary' : 'border-muted-foreground/50',
        )}
      >
        {isActive && (
          <span className="size-2 rounded-full bg-primary block" />
        )}
      </span>
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span className="text-xs text-muted-foreground">{description}</span>
      </div>
    </button>
  );
}

export function SettingsView() {
  const { downloadsFolder, downloadMode, setDownloadsFolder, setDownloadMode } =
    useAppStore();

  const handleChooseFolder = async () => {
    if (!('showDirectoryPicker' in window)) {
      alert('Your browser does not support the folder picker. Please upgrade to a Chromium-based browser.');
      return;
    }

    try {
      const dir = await (window as Window & typeof globalThis & {
        showDirectoryPicker: (opts?: object) => Promise<FileSystemDirectoryHandle>;
      }).showDirectoryPicker({ mode: 'readwrite' });
      setDownloadsFolder(dir.name, dir);
    } catch (err) {
      // User cancelled — do nothing.
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  };

  const handleClearFolder = () => {
    setDownloadsFolder('', null);
  };

  return (
    <div className="flex-1 flex flex-col items-center overflow-y-auto p-8">
      <div className="w-full max-w-xl flex flex-col gap-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your application preferences.
          </p>
        </div>

        <div className="h-px bg-border" />

        {/* Downloads section */}
        <SettingSection
          title="Downloads"
          description="Configure how and where files are saved after conversion."
        >
          {/* Download mode */}
          <div className="flex flex-col gap-2">
            <Label className="text-sm font-medium text-foreground">
              Save behaviour
            </Label>
            <div className="flex flex-col gap-2">
              <DownloadModeOption
                value="default"
                current={downloadMode}
                label="Save automatically"
                description="Files are saved to the downloads folder without a dialog prompt."
                onChange={setDownloadMode}
              />
              <DownloadModeOption
                value="prompt"
                current={downloadMode}
                label="Ask where to save each time"
                description='A "Save As…" dialog appears before every download.'
                onChange={setDownloadMode}
              />
            </div>
          </div>

          {/* Downloads folder – only shown in default mode */}
          <div
            className={cn(
              'flex flex-col gap-2 transition-opacity duration-200',
              downloadMode === 'prompt' && 'pointer-events-none opacity-40',
            )}
          >
            <Label className="text-sm font-medium text-foreground flex items-center gap-1.5">
              <Download size={14} />
              Downloads folder
            </Label>
            <p className="text-xs text-muted-foreground -mt-1">
              {downloadMode === 'prompt'
                ? 'Not used when "Ask where to save" is enabled.'
                : 'Leave empty to use the browser / OS default downloads folder.'}
            </p>

            <div className="flex items-center gap-2">
              <div
                className={cn(
                  'flex-1 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm',
                  !downloadsFolder && 'text-muted-foreground italic',
                )}
              >
                {downloadsFolder || 'Default downloads folder'}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleChooseFolder}
                className="shrink-0 gap-1.5"
                disabled={downloadMode === 'prompt'}
              >
                <FolderOpen size={14} />
                Browse
              </Button>

              {downloadsFolder && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFolder}
                  disabled={downloadMode === 'prompt'}
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </SettingSection>
      </div>
    </div>
  );
}
