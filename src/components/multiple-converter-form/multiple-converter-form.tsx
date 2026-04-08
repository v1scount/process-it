import React, { useMemo, useRef, useState, useEffect } from 'react';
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
import { Trash2, Upload, X, Download, Loader2, CheckCircle2, AlertCircle, Package, ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import { COMPRESS_OPTIONS, type CompressLevel } from '@/lib/conversion/compress';
import {
  CONVERTER_CARD_SHELL,
  CONVERTER_MODE_ALIGN_DESC,
  CONVERTER_MODE_ALIGN_TITLE,
  FORMAT_OPTIONS,
  getAcceptAttribute,
  fileMatchesMediaType,
  formatBytes,
} from '@/components/converter-form/utils';
import { useFFmpeg } from '@/hooks/use-ffmpeg';
import { useMultipleConverter } from '@/hooks/use-multiple-converter';
import { downloadAsZip, downloadFile } from '@/lib/utils/batch-download';
import { useAppStore } from '@/store';
import { batchFileKey, type BatchMediaKind } from '@/store/slices/conversionSlice';
import { isNativeFfmpegAvailable } from '@/lib/ffmpeg/native-ffmpeg';

export interface MultipleConverterFormProps {
  type: 'audio' | 'image' | 'video';
}

function batchStoreKey(t: MultipleConverterFormProps['type']): 'batchAudio' | 'batchImage' | 'batchVideo' {
  if (t === 'image') return 'batchImage';
  if (t === 'audio') return 'batchAudio';
  return 'batchVideo';
}

export function MultipleConverterForm({ type }: MultipleConverterFormProps) {
  const batchKind = type as BatchMediaKind;
  const bKey = batchStoreKey(type);

  const files = useAppStore((s) => s[bKey].files);
  const outputFormat = useAppStore((s) => s[bKey].outputFormat);
  const compressLevel = useAppStore((s) => s[bKey].compressLevel);
  const addBatchFiles = useAppStore((s) => s.addBatchFiles);
  const removeBatchFileAt = useAppStore((s) => s.removeBatchFileAt);
  const clearBatch = useAppStore((s) => s.clearBatch);
  const setBatchOutputFormat = useAppStore((s) => s.setBatchOutputFormat);
  const setBatchCompressLevel = useAppStore((s) => s.setBatchCompressLevel);

  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { ffmpeg, load, logs: engineLogs, loadError: engineError } = useFFmpeg();
  const { convertAll, fileStates, overallStatus, overallProgress, reset: resetBatchResults } =
    useMultipleConverter(ffmpeg, load, type);
  const [logsOpen, setLogsOpen] = useState(false);
  const logsEndRef = useRef<HTMLDivElement>(null);

  const formats = FORMAT_OPTIONS[type];
  const typeLabel = type.charAt(0).toUpperCase() + type.slice(1);

  const totalBytes = useMemo(() => files.reduce((sum, f) => sum + f.size, 0), [files]);
  const isBusy = overallStatus === 'loading-ffmpeg' || overallStatus === 'converting';
  const nativeMedia = isNativeFfmpegAvailable();
  const showWasmEngineUi = !nativeMedia;
  const displayEngineLogs = showWasmEngineUi ? engineLogs : [];
  const displayEngineError = showWasmEngineUi ? engineError : null;

  useEffect(() => {
    if (logsOpen) {
      logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [displayEngineLogs, logsOpen]);

  const addFiles = (incoming: FileList | File[]) => {
    const list = Array.from(incoming).filter((f) => fileMatchesMediaType(f, type));
    if (list.length === 0) return;
    addBatchFiles(batchKind, list);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (list?.length) addFiles(list);
  };

  const handleRemoveAt = (index: number) => {
    removeBatchFileAt(batchKind, index);
  };

  const handleClearAll = () => {
    clearBatch(batchKind);
    if (fileInputRef.current) fileInputRef.current.value = '';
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
    const list = e.dataTransfer.files;
    if (list?.length) addFiles(list);
  };

  const handleConvertAll = async () => {
    if (files.length === 0 || !outputFormat) return;
    await convertAll();
  };

  const handleDownloadAll = async () => {
    const results = Array.from(fileStates.values())
      .filter((state) => state.result !== null)
      .map((state) => state.result!);
    
    if (results.length === 0) return;
    
    if (results.length === 1) {
      downloadFile(results[0]);
    } else {
      await downloadAsZip(results, `converted-${type}s.zip`);
    }
  };

  const completedCount = Array.from(fileStates.values()).filter((s) => s.status === 'done').length;
  const errorCount = Array.from(fileStates.values()).filter((s) => s.status === 'error').length;
  const hasResults = completedCount > 0;

  const completedOutputBytes = useMemo(() => {
    let sum = 0;
    for (const s of fileStates.values()) {
      if (s.status === 'done' && s.result) sum += s.result.data.byteLength;
    }
    return sum;
  }, [fileStates]);

  const loneDoneResult = useMemo(() => {
    if (completedCount !== 1) return null;
    for (const s of fileStates.values()) {
      if (s.status === 'done' && s.result) return s.result;
    }
    return null;
  }, [fileStates, completedCount]);

  return (
    <Card className={CONVERTER_CARD_SHELL}>
      <CardHeader>
        <CardTitle className={CONVERTER_MODE_ALIGN_TITLE}>
          Convert multiple {typeLabel}
        </CardTitle>
        <CardDescription className={CONVERTER_MODE_ALIGN_DESC}>
          Pick several files, one output format for all, then convert together
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <Label className="mb-3 block min-h-5 text-sm font-medium">Select files</Label>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            accept={getAcceptAttribute(type)}
            aria-label="Upload files"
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
              onClick={() => !isBusy && fileInputRef.current?.click()}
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
                Click to add files or drag and drop
              </span>
              <span className="text-xs text-muted-foreground">
                {typeLabel} files only — you can add more anytime
              </span>
            </div>
          </div>
        </div>

        {files.length > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{files.length}</span> file
                {files.length !== 1 ? 's' : ''} · {formatBytes(totalBytes)}
                {hasResults && (
                  <span className="ml-2">
                    · <span className="text-green-600 dark:text-green-500">{completedCount} done</span>
                    {errorCount > 0 && (
                      <span className="text-destructive"> · {errorCount} failed</span>
                    )}
                  </span>
                )}
              </p>
              {!isBusy && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground h-8 gap-1"
                  onClick={handleClearAll}
                >
                  <Trash2 size={14} />
                  Clear all
                </Button>
              )}
            </div>
            <ul
              className="max-h-48 overflow-y-auto rounded-lg border border-border divide-y divide-border bg-muted/30"
              aria-label="Selected files"
            >
              {files.map((file, index) => {
                const key = batchFileKey(file);
                const state = fileStates.get(key);
                const progress = state?.progress.ratio ?? 0;
                const progressPercent = progress >= 0 ? Math.round(progress * 100) : 0;

                return (
                  <li
                    key={key}
                    className="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-muted/50 relative"
                  >
                    {state?.status === 'converting' && (
                      <div
                        className="absolute inset-0 bg-primary/10 transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    )}
                    <div className="relative z-10 flex items-center gap-3 flex-1 min-w-0">
                      {state?.status === 'done' && (
                        <CheckCircle2 size={16} className="shrink-0 text-green-600 dark:text-green-500" />
                      )}
                      {state?.status === 'error' && (
                        <AlertCircle size={16} className="shrink-0 text-destructive" />
                      )}
                      {state?.status === 'converting' && (
                        <Loader2 size={16} className="shrink-0 animate-spin text-primary" />
                      )}
                      <span className="min-w-0 flex-1 truncate font-medium" title={file.name}>
                        {file.name}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {state?.status === 'converting' && progressPercent > 0
                          ? `${progressPercent}%`
                          : formatBytes(file.size)}
                      </span>
                      {!isBusy && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                          onClick={() => handleRemoveAt(index)}
                          aria-label={`Remove ${file.name}`}
                        >
                          <X size={16} />
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-5">
          <div className="min-w-0">
            <Label htmlFor="batch-output-format" className="mb-3 block min-h-5 text-sm font-medium">
              Output format
              <span className="sr-only"> (applies to all files)</span>
            </Label>
            <Select
              value={outputFormat}
              onValueChange={(v) => setBatchOutputFormat(batchKind, v)}
              disabled={isBusy}
            >
              <SelectTrigger id="batch-output-format" className="w-full">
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
            <Label htmlFor="batch-compress-level" className="mb-3 block min-h-5 text-sm font-medium">
              Compression
              <span className="sr-only"> (applies to all files)</span>
            </Label>
            <Select
              value={compressLevel}
              onValueChange={(v) => setBatchCompressLevel(batchKind, v as CompressLevel)}
              disabled={isBusy}
            >
              <SelectTrigger id="batch-compress-level" className="w-full" aria-describedby="batch-compress-level-desc">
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
            <p id="batch-compress-level-desc" className="mt-2 text-xs text-muted-foreground text-pretty">
              Same preset for every file in this batch.
            </p>
          </div>
        </div>

        {/* Overall Progress Bar */}
        {isBusy && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 size={14} className="animate-spin" />
              <span>
                {overallStatus === 'loading-ffmpeg'
                  ? nativeMedia
                    ? 'Preparing batch…'
                    : 'Loading FFmpeg engine…'
                  : nativeMedia
                    ? `Converting ${completedCount} of ${files.length} files (native FFmpeg)…`
                    : `Converting ${completedCount} of ${files.length} files…`}
              </span>
              <span className="ml-auto font-mono">{Math.round(overallProgress * 100)}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-300"
                style={{ width: `${Math.round(overallProgress * 100)}%` }}
              />
            </div>
            {overallStatus === 'loading-ffmpeg' && showWasmEngineUi && (
              <div className="rounded-lg border border-border overflow-hidden">
                <button
                  type="button"
                  onClick={() => setLogsOpen((o) => !o)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground hover:bg-muted/50 transition-colors"
                >
                  <Terminal size={12} />
                  <span className="font-mono flex-1 text-left truncate">
                    {displayEngineLogs.length > 0
                      ? displayEngineLogs[displayEngineLogs.length - 1]
                      : 'Waiting for engine…'}
                  </span>
                  {logsOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
                {logsOpen && (
                  <div className="bg-black/90 text-green-400 font-mono text-xs p-3 max-h-48 overflow-y-auto space-y-0.5">
                    {displayEngineLogs.length === 0 ? (
                      <p className="text-muted-foreground italic">No logs yet…</p>
                    ) : (
                      displayEngineLogs.map((line, i) => (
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

        {/* Engine load error shown outside the isBusy block so it persists after failure */}
        {displayEngineError && !isBusy && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 overflow-hidden">
            <div className="p-3">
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
                  {displayEngineLogs.length > 0
                    ? displayEngineLogs[displayEngineLogs.length - 1]
                    : displayEngineError}
                </span>
                {logsOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
              {logsOpen && (
                <div className="bg-black/90 text-green-400 font-mono text-xs p-3 max-h-48 overflow-y-auto space-y-0.5">
                  {displayEngineLogs.map((line, i) => (
                    <div key={i} className={line.includes('FAILED') ? 'text-red-400' : 'leading-relaxed'}>{line}</div>
                  ))}
                  <div ref={logsEndRef} />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Convert Button */}
        <Button
          type="button"
          onClick={handleConvertAll}
          disabled={files.length === 0 || !outputFormat || isBusy}
          className="w-full"
          size="lg"
        >
          {isBusy ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              {overallStatus === 'loading-ffmpeg'
                ? nativeMedia
                  ? 'Preparing…'
                  : 'Loading…'
                : 'Converting…'}
            </>
          ) : (
            <>
              <Package size={16} />
              Convert all {files.length} file{files.length !== 1 ? 's' : ''}
            </>
          )}
        </Button>

        {/* Download Button */}
        {hasResults && !isBusy && (
          <div className="flex w-full gap-2">
            <Button
              type="button"
              onClick={() => void handleDownloadAll()}
              variant="outline"
              className="min-w-0 flex-1 gap-2 h-11"
              size="lg"
            >
              <Download size={16} className="shrink-0" />
              <span className="truncate text-left">
                {loneDoneResult ? (
                  <>
                    Download {loneDoneResult.filename}{' '}
                    <span className="text-muted-foreground font-normal">
                      ({formatBytes(completedOutputBytes)})
                    </span>
                  </>
                ) : (
                  <>
                    Download all {completedCount} files as ZIP{' '}
                    <span className="text-muted-foreground font-normal">
                      ({formatBytes(completedOutputBytes)})
                    </span>
                  </>
                )}
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive"
              onClick={resetBatchResults}
              aria-label="Clear conversion results"
            >
              <X size={16} />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
