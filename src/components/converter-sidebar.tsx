import React, { useState } from 'react';
import { ChevronLeft, Music, Image, Video } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConverterSidebarProps {
  activeTab: 'audio' | 'image' | 'video';
  onTabChange: (tab: 'audio' | 'image' | 'video') => void;
}

export function ConverterSidebar({ activeTab, onTabChange }: ConverterSidebarProps) {
  const tabs = [
    { id: 'audio' as const, label: 'Audio', icon: Music },
    { id: 'image' as const, label: 'Image', icon: Image },
    { id: 'video' as const, label: 'Video', icon: Video },
  ];

  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      className={cn(
        'bg-background border-r border-border flex flex-col py-8 transition-[width] duration-200 ease-linear',
        collapsed ? 'w-20' : 'w-56'
      )}
    >
      <div className="px-4 flex items-center w-full">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className={cn(
            'w-full flex items-center justify-start rounded-lg transition-colors duration-200 p-3',
            'bg-transparent text-muted-foreground hover:text-foreground hover:bg-accent'
          )}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft
            size={24}
            className={cn(
              'shrink-0 transition-transform duration-200 ease-linear',
              collapsed && 'rotate-180'
            )}
            aria-hidden
          />
        </button>
      </div>

      <div className="flex flex-col items-stretch gap-6 py-4 px-4 w-full">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={cn(
                'p-3 rounded-lg transition-colors duration-200 flex items-center w-full',
                collapsed ? 'justify-center gap-0' : 'justify-start gap-3',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-transparent text-muted-foreground hover:text-foreground hover:bg-accent'
              )}
              title={tab.label}
              aria-label={tab.label}
            >
              <Icon size={24} />

              <span
                className={cn(
                  'whitespace-nowrap overflow-hidden transition-[max-width,opacity] duration-200',
                  collapsed ? 'max-w-0 opacity-0' : 'max-w-[10rem] opacity-100'
                )}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
