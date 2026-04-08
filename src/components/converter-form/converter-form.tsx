import React, { useState, useRef, useEffect } from 'react';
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
import { Upload, Download, AlertCircle, Loader2, X, ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import type { ConversionProgress, ConversionResult, ConversionStatus } from '@/lib/ffmpeg/types';
import { COMPRESS_OPTIONS, type CompressLevel } from '@/lib/conversion/compress';
import {
  CONVERTER_CARD_SHELL,
  CONVERTER_MODE_ALIGN_DESC,
  CONVERTER_MODE_ALIGN_TITLE,
  FORMAT_OPTIONS,
  STATUS_LABELS,
  getAcceptAttribute,
  fileMatchesMediaType,
  formatBytes,
} from './utils';

/** Native `ffmpeg-static` in Electron vs FFmpeg.wasm / browser APIs in the web build. */
export type MediaConversionBackend = 'wasm' | 'native';

interface ConverterFormProps {
  type: 'audio' | 'image' | 'video';
  onConvert: (file: File, outputFormat: string, compressLevel: CompressLevel) => void;
  onDownload: () => void | Promise<void>;
  status: ConversionStatus;
  progress?: ConversionProgress;
  result: ConversionResult | null;
  error: string | null;
  onReset: () => void;
  engineLogs?: string[];
  engineError?: string | null;
  /** When `native`, WASM load logs/errors are hidden (desktop uses bundled FFmpeg). */
  mediaConversionBackend?: MediaConversionBackend;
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
  engineLogs = [],
  engineError,
  mediaConversionBackend = 'wasm',
}: ConverterFormProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [outputFormat, setOutputFormat] = useState<string>('');
  const [compressLevel, setCompressLevel] = useState<CompressLevel>('none');
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [logsOpen, setLogsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logsOpen) {
      logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [engineLogs, logsOpen]);

  const formats = FORMAT_OPTIONS[type];
  const typeLabel = type.charAt(0).toUpperCase() + type.slice(1);
  const isBusy = status === 'loading-ffmpeg' || status === 'converting';
  const usesNativeMedia =
    (type === 'video' || type === 'audio') && mediaConversionBackend === 'native';
  const showWasmEngineUi = !usesNativeMedia;
  const statusLabel =
    status === 'loading-ffmpeg' && usesNativeMedia
      ? 'Preparing conversion…'
      : status === 'converting' && usesNativeMedia
        ? 'Converting with native FFmpeg…'
        : status
          ? (STATUS_LABELS[status] ?? '')
          : '';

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
      onConvert(selectedFile, outputFormat, compressLevel);
    }
  };

  const progressPercent =
    progress && progress.ratio >= 0 ? Math.round(progress.ratio * 100) : null;

  return (
    <Card className={CONVERTER_CARD_SHELL}>
      <CardHeader>
        <CardTitle className={CONVERTER_MODE_ALIGN_TITLE}>Convert {typeLabel}</CardTitle>
        <CardDescription className={CONVERTER_MODE_ALIGN_DESC}>
          Select a file and choose the output format to begin conversion
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">

        {/* File Upload */}
        <div>
          <Label className="mb-3 block min-h-5 text-sm font-medium">Select file</Label>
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

        {/* Format + compression */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-5">
          <div className="min-w-0">
            <Label htmlFor="output-format" className="mb-3 block min-h-5 text-sm font-medium">
              Output format
            </Label>
            <Select
              value={outputFormat}
              onValueChange={(v) => {
                setOutputFormat(v);
                onReset();
              }}
              disabled={isBusy}
            >
              <SelectTrigger id="output-format" className="w-full">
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
          <div className="min-w-0">
            <Label htmlFor="compress-level" className="mb-3 block min-h-5 text-sm font-medium">
              Compression
            </Label>
            <Select
              value={compressLevel}
              onValueChange={(v) => {
                setCompressLevel(v as CompressLevel);
                onReset();
              }}
              disabled={isBusy}
            >
              <SelectTrigger id="compress-level" className="w-full" aria-describedby="compress-level-desc">
                <SelectValue placeholder="Compression preset…" />
              </SelectTrigger>
              <SelectContent>
                {COMPRESS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} title={opt.hint}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p id="compress-level-desc" className="mt-2 text-xs text-muted-foreground text-pretty">
              Preset for output size vs quality. Applied when you convert.
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        {isBusy && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 size={14} className="animate-spin" />
              <span>{statusLabel}</span>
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
            {status === 'loading-ffmpeg' && showWasmEngineUi && (
              <div className="rounded-lg border border-border overflow-hidden">
                <button
                  type="button"
                  onClick={() => setLogsOpen((o) => !o)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground hover:bg-muted/50 transition-colors"
                >
                  <Terminal size={12} />
                  <span className="font-mono flex-1 text-left truncate">
                    {engineLogs.length > 0 ? engineLogs[engineLogs.length - 1] : 'Waiting for engine…'}
                  </span>
                  {logsOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
                {logsOpen && (
                  <div className="bg-black/90 text-green-400 font-mono text-xs p-3 max-h-48 overflow-y-auto space-y-0.5">
                    {engineLogs.length === 0 ? (
                      <p className="text-muted-foreground italic">No logs yet…</p>
                    ) : (
                      engineLogs.map((line, i) => (
                        <div key={i} className="leading-relaxed">{line}</div>
                      ))
                    )}
                    <div ref={logsEndRef} />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Engine load error (WASM only; native desktop path does not load ffmpeg.wasm for video/audio) */}
        {engineError && showWasmEngineUi && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 overflow-hidden">
            <div className="p-3 space-y-1">
              <div className="flex items-start gap-2 text-sm text-destructive">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span className="font-medium">FFmpeg.wasm failed to load</span>
              </div>
            </div>
            <div className="rounded-lg border border-border overflow-hidden mx-3 mb-3">
              <button
                type="button"
                onClick={() => setLogsOpen((o) => !o)}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground hover:bg-muted/50 transition-colors"
              >
                <Terminal size={12} />
                <span className="font-mono flex-1 text-left truncate">
                  {engineLogs.length > 0 ? engineLogs[engineLogs.length - 1] : engineError}
                </span>
                {logsOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
              {logsOpen && (
                <div className="bg-black/90 text-green-400 font-mono text-xs p-3 max-h-48 overflow-y-auto space-y-0.5">
                  {engineLogs.map((line, i) => (
                    <div key={i} className={line.includes('FAILED') ? 'text-red-400' : 'leading-relaxed'}>{line}</div>
                  ))}
                  <div ref={logsEndRef} />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Conversion error */}
        {status === 'error' && error && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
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

        {status === 'done' && result && (
          <div className="flex w-full gap-2">
            <Button
              type="button"
              onClick={() => void onDownload()}
              variant="outline"
              className="min-w-0 flex-1 gap-2 h-11"
              size="lg"
            >
              <Download size={16} className="shrink-0" />
              <span className="truncate text-left">
                Download {result.filename}{' '}
                <span className="text-muted-foreground font-normal">
                  ({formatBytes(result.data.byteLength)})
                </span>
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive"
              onClick={onReset}
              aria-label="Remove converted file and start over"
            >
              <X size={16} />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
