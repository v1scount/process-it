import React, { useState } from 'react';
import { ConverterSidebar, type SidebarTab } from './converter-sidebar';
import { ConverterForm } from './converter-form/converter-form';
import { MultipleConverterForm } from './multiple-converter-form/multiple-converter-form';
import { SettingsView } from './settings-view/settings-view';
import { ThemeToggle } from '@/components/theme-toggle';
import { cn } from '@/lib/utils';
import { useFFmpeg } from '@/hooks/use-ffmpeg';
import { useImageConverter } from '@/hooks/use-image-converter';
import { useVideoConverter } from '@/hooks/use-video-converter';
import { useFileDownload } from '@/hooks/use-file-download';
import { isNativeFfmpegAvailable } from '@/lib/ffmpeg/native-ffmpeg';

type ConversionMode = 'single' | 'multiple';
type ConverterTab = 'audio' | 'image' | 'video';

export function ConverterMain() {
  const [activeTab, setActiveTab] = useState<SidebarTab>('image');
  const [conversionMode, setConversionMode] = useState<ConversionMode>('single');

  const { ffmpeg, load, logs, loadError } = useFFmpeg();
  const { download } = useFileDownload();

  const imageConverter = useImageConverter(ffmpeg, load);
  const videoConverter = useVideoConverter(ffmpeg, load);

  const handleTabChange = (tab: SidebarTab) => {
    setActiveTab(tab);
    if (tab !== 'settings') {
      imageConverter.reset();
      videoConverter.reset();
    }
  };

  const handleModeChange = (mode: ConversionMode) => {
    setConversionMode(mode);
  };

  const converterTab = activeTab as ConverterTab;
  const active = converterTab === 'image' ? imageConverter : videoConverter;
  const activeProgress =
    converterTab === 'image'
      ? imageConverter.progress
      : converterTab === 'video' || converterTab === 'audio'
        ? videoConverter.progress
        : undefined;
  const nativeMedia = isNativeFfmpegAvailable();
  const wasmBackendForTab =
    (converterTab === 'image' && !nativeMedia) ||
    ((converterTab === 'video' || converterTab === 'audio') && !nativeMedia);

  const isSettings = activeTab === 'settings';

  return (
    <div className="flex h-screen bg-background">
      <ConverterSidebar activeTab={activeTab} onTabChange={handleTabChange} />

      {isSettings ? (
        <SettingsView />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8 overflow-y-auto">
          <div
            className="inline-flex rounded-lg border border-border bg-muted/40 p-1 shadow-sm"
            role="group"
            aria-label="Conversion mode"
          >
            {(
              [
                { id: 'single' as const, label: 'Single file' },
                { id: 'multiple' as const, label: 'Multiple files' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={conversionMode === opt.id}
                onClick={() => handleModeChange(opt.id)}
                className={cn(
                  'rounded-md px-4 py-2 text-sm font-medium',
                  conversionMode === opt.id
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {conversionMode === 'single' ? (
            <ConverterForm
              key={`${activeTab}-single`}
              type={converterTab}
              onConvert={active.convert}
              onDownload={() => {
                if (active.result) void download(active.result);
              }}
              status={active.status}
              progress={activeProgress}
              result={active.result}
              error={active.error}
              onReset={active.reset}
              engineLogs={wasmBackendForTab ? logs : []}
              engineError={wasmBackendForTab ? loadError : null}
              mediaConversionBackend={nativeMedia ? 'native' : 'wasm'}
            />
          ) : (
            <MultipleConverterForm key={`${activeTab}-multiple`} type={converterTab} />
          )}
        </div>
      )}

      <ThemeToggle />
    </div>
  );
}
