import React, { useState, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, Download, AlertCircle, Loader2, X } from 'lucide-react';
import type { ConversionProgress, ConversionResult, ConversionStatus } from '@/lib/ffmpeg/types';

interface ConverterFormProps {
  type: 'audio' | 'image' | 'video';
  onConvert: (file: File, outputFormat: string) => void;
  onDownload: () => void;
  status: ConversionStatus;
  progress?: ConversionProgress;
  result: ConversionResult | null;
  error: string | null;
  onReset: () => void;
}

const FORMAT_OPTIONS = {
  audio: [
    { value: 'mp3', label: 'MP3' },
    { value: 'wav', label: 'WAV' },
    { value: 'aac', label: 'AAC' },
    { value: 'flac', label: 'FLAC' },
    { value: 'ogg', label: 'OGG' },
  ],
  image: [
    { value: 'jpg', label: 'JPG' },
    { value: 'png', label: 'PNG' },
    { value: 'webp', label: 'WebP' },
    { value: 'gif', label: 'GIF' },
    { value: 'bmp', label: 'BMP' },
    { value: 'tiff', label: 'TIFF' },
    { value: 'avif', label: 'AVIF' },
  ],
  video: [
    { value: 'mp4', label: 'MP4' },
    { value: 'webm', label: 'WebM' },
    { value: 'avi', label: 'AVI' },
    { value: 'mov', label: 'MOV' },
    { value: 'mkv', label: 'MKV' },
    { value: 'gif', label: 'GIF' },
  ],
};

const STATUS_LABELS: Partial<Record<ConversionStatus, string>> = {
  'loading-ffmpeg': 'Loading FFmpeg engine…',
  converting: 'Converting…',
};

function getAcceptAttribute(type: string): string {
  switch (type) {
    case 'audio':
      return 'audio/*';
    case 'image':
      return 'image/*';
    case 'video':
      return 'video/*';
    default:
      return '*/*';
  }
}

/** MIME + extension fallback (drops do not use the file input’s accept filter). */
const MEDIA_EXTENSIONS: Record<'audio' | 'image' | 'video', readonly string[]> = {
  audio: ['mp3', 'wav', 'aac', 'flac', 'ogg', 'm4a', 'wma', 'opus', 'aiff', 'aif', 'weba'],
  image: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'tif', 'avif', 'heic', 'heif', 'svg'],
  video: ['mp4', 'webm', 'avi', 'mov', 'mkv', 'm4v', 'wmv', 'flv', 'mpeg', 'mpg', 'ogv', '3gp'],
};

function fileMatchesMediaType(file: File, mediaType: 'audio' | 'image' | 'video'): boolean {
  const prefix = `${mediaType}/`;
  if (file.type.startsWith(prefix)) return true;
  const dot = file.name.lastIndexOf('.');
  if (dot < 0) return false;
  const ext = file.name.slice(dot + 1).toLowerCase();
  return MEDIA_EXTENSIONS[mediaType].includes(ext);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ConverterForm({
  type,
  onConvert,
  onDownload,
  status,
  progress,
  result,
  error,
  onReset,
}: ConverterFormProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [outputFormat, setOutputFormat] = useState<string>('');
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formats = FORMAT_OPTIONS[type];
  const typeLabel = type.charAt(0).toUpperCase() + type.slice(1);
  const isBusy = status === 'loading-ffmpeg' || status === 'converting';

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      onReset();
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onReset();
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isBusy) return;
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const related = e.relatedTarget as Node | null;
    if (related && e.currentTarget.contains(related)) return;
    setIsDraggingOver(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isBusy) e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (isBusy) return;
    const file = e.dataTransfer.files?.[0];
    if (!file || !fileMatchesMediaType(file, type)) return;
    setSelectedFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onReset();
  };

  const handleConvert = () => {
    if (selectedFile && outputFormat) {
      onConvert(selectedFile, outputFormat);
    }
  };

  const progressPercent =
    progress && progress.ratio >= 0 ? Math.round(progress.ratio * 100) : null;

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Convert {typeLabel}</CardTitle>
        <CardDescription>
          Select a file and choose the output format to begin conversion
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">

        {/* File Upload */}
        <div>
          <Label className="mb-3 block text-sm font-medium">Select File</Label>
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            className="hidden"
            accept={getAcceptAttribute(type)}
            aria-label="Upload file"
          />
          <div
            className="relative"
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <div
              role="button"
              tabIndex={isBusy ? -1 : 0}
              aria-disabled={isBusy}
              onClick={() => {
                if (!isBusy) fileInputRef.current?.click();
              }}
              onKeyDown={(e) => {
                if (isBusy) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={cn(
                'w-full border-2 border-dashed rounded-lg p-8 transition-colors duration-200 flex flex-col items-center justify-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                isDraggingOver && 'border-primary bg-accent/60',
                !isDraggingOver && 'border-border',
                isBusy && 'cursor-not-allowed opacity-50 pointer-events-none',
                !isBusy && 'cursor-pointer hover:bg-accent',
              )}
            >
              <Upload size={32} className="text-muted-foreground" />
              <span className="text-sm font-medium text-center px-2">
                {selectedFile ? selectedFile.name : 'Click to upload or drag and drop'}
              </span>
              {selectedFile ? (
                <span className="text-xs text-muted-foreground">
                  {formatBytes(selectedFile.size)}
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">
                  Select a {type} file to convert
                </span>
              )}
            </div>
            {selectedFile && !isBusy && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="absolute end-2 top-2 z-10 gap-1 shadow-sm"
                onClick={handleRemoveFile}
                onDragOver={handleDragOver}
                aria-label="Remove selected file"
              >
                <X size={14} />
                Remove
              </Button>
            )}
          </div>
        </div>

        {/* Format Selector */}
        <div>
          <Label htmlFor="output-format" className="mb-3 block text-sm font-medium">
            Output Format
          </Label>
          <Select
            value={outputFormat}
            onValueChange={(v) => { setOutputFormat(v); onReset(); }}
            disabled={isBusy}
          >
            <SelectTrigger id="output-format">
              <SelectValue placeholder="Choose output format…" />
            </SelectTrigger>
            <SelectContent>
              {formats.map((format) => (
                <SelectItem key={format.value} value={format.value}>
                  {format.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Progress Bar */}
        {isBusy && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 size={14} className="animate-spin" />
              <span>{STATUS_LABELS[status]}</span>
              {progressPercent !== null && (
                <span className="ml-auto font-mono">{progressPercent}%</span>
              )}
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-300"
                style={{ width: progressPercent !== null ? `${progressPercent}%` : '100%' }}
              />
            </div>
          </div>
        )}

        {/* Error */}
        {status === 'error' && error && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Result */}
        {status === 'done' && result && (
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-4 py-3">
            <div className="text-sm">
              <p className="font-medium">{result.filename}</p>
              <p className="text-muted-foreground">{formatBytes(result.data.byteLength)}</p>
            </div>
            <Button onClick={onDownload} size="sm" className="gap-1.5">
              <Download size={14} />
              Download
            </Button>
          </div>
        )}

        {/* Convert Button */}
        <Button
          onClick={handleConvert}
          disabled={!selectedFile || !outputFormat || isBusy}
          className="w-full"
          size="lg"
        >
          {isBusy ? STATUS_LABELS[status] : 'Convert'}
        </Button>

        {/* Download Button — hidden until conversion is done */}
        <div
          className={`overflow-hidden transition-all duration-500 ease-in-out ${
            status === 'done' && result ? 'max-h-20 opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <Button
            onClick={onDownload}
            variant="outline"
            className="w-full gap-2"
            size="lg"
            tabIndex={status === 'done' ? 0 : -1}
          >
            <Download size={16} />
            Download {result?.filename}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
