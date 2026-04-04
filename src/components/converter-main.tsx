import React, { useState } from 'react';
import { ConverterSidebar } from './converter-sidebar';
import { ConverterForm } from './converter-form';
import { ThemeToggle } from '@/components/theme-toggle';
import { useFFmpeg } from '@/hooks/use-ffmpeg';
import { useImageConverter } from '@/hooks/use-image-converter';
import { useVideoConverter } from '@/hooks/use-video-converter';
import { useFileDownload } from '@/hooks/use-file-download';

export function ConverterMain() {
  const [activeTab, setActiveTab] = useState<'audio' | 'image' | 'video'>('image');

  const { ffmpeg, load } = useFFmpeg();
  const { download } = useFileDownload();

  const imageConverter = useImageConverter(ffmpeg, load);
  const videoConverter = useVideoConverter(ffmpeg, load);

  const handleTabChange = (tab: 'audio' | 'image' | 'video') => {
    setActiveTab(tab);
    imageConverter.reset();
    videoConverter.reset();
  };

  const active = activeTab === 'image' ? imageConverter : videoConverter;
  const activeProgress = activeTab === 'video' ? videoConverter.progress : undefined;

  return (
    <div className="flex h-screen bg-background">
      <ConverterSidebar activeTab={activeTab} onTabChange={handleTabChange} />
      <div className="flex-1 flex items-center justify-center p-8">
        <ConverterForm
          key={activeTab}
          type={activeTab}
          onConvert={active.convert}
          onDownload={() => active.result && download(active.result)}
          status={active.status}
          progress={activeProgress}
          result={active.result}
          error={active.error}
          onReset={active.reset}
        />
      </div>
      <ThemeToggle />
    </div>
  );
}
