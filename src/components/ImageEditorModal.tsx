import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X, RotateCw, RotateCcw, FlipHorizontal2, FlipVertical2,
  Crop, Check, RefreshCw, Sliders, Sun, Contrast, Sparkles, Undo2
} from 'lucide-react';

interface ImageEditorModalProps {
  isOpen: boolean;
  imageSrc: string;
  fileName?: string;
  originalImageSrc?: string | null;
  onRestoreOriginal?: () => void;
  onClose: () => void;
  onSave: (editedFile: File) => void;
}

interface CropRect {
  x: number;      // 0..1 normalized
  y: number;      // 0..1 normalized
  width: number;  // 0..1 normalized
  height: number; // 0..1 normalized
}

type AspectPreset = {
  label: string;
  value: number | null; // width / height, null = free
};

const ASPECT_PRESETS: AspectPreset[] = [
  { label: 'Free', value: null },
  { label: '16:9', value: 16 / 9 },
  { label: '4:3', value: 4 / 3 },
  { label: '3:2', value: 3 / 2 },
  { label: '1:1', value: 1 },
];

type DragMode =
  | null
  | 'move'
  | 'nw'
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w';

const MIN_CROP_SIZE = 0.05;

export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({
  isOpen,
  imageSrc,
  fileName = 'edited-image.png',
  originalImageSrc,
  onRestoreOriginal,
  onClose,
  onSave,
}) => {
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Transform states
  const [baseRotation, setBaseRotation] = useState<number>(0); // multiples of 90
  const [fineRotation, setFineRotation] = useState<number>(0); // -45..45
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);

  // Adjustment states
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [saturation, setSaturation] = useState<number>(100);

  // Crop states (normalized 0..1 relative to transformed canvas)
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, width: 1, height: 1 });
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);

  // UI tab
  const [activeTab, setActiveTab] = useState<'crop' | 'adjust'>('crop');

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  const dragStateRef = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    startCrop: CropRect;
  }>({
    mode: null,
    startX: 0,
    startY: 0,
    startCrop: { x: 0, y: 0, width: 1, height: 1 },
  });

  const resetAll = useCallback(() => {
    setBaseRotation(0);
    setFineRotation(0);
    setFlipH(false);
    setFlipV(false);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setCrop({ x: 0, y: 0, width: 1, height: 1 });
    setAspectRatio(null);
  }, []);

  // Load image when modal opens
  useEffect(() => {
    if (!isOpen || !imageSrc) return;
    resetAll();
    setLoadedImg(null);
    setLoadError(null);

    let cancelled = false;
    let objectUrlToRevoke: string | null = null;

    const img = new Image();
    if (!imageSrc.startsWith('data:') && !imageSrc.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      if (!cancelled) {
        setLoadedImg(img);
        setLoadError(null);
      }
    };

    img.onerror = async () => {
      if (cancelled) return;
      // Fallback: try fetching as blob (works when server allows fetch or same-origin)
      try {
        const res = await fetch(imageSrc);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        objectUrlToRevoke = URL.createObjectURL(blob);
        const fallbackImg = new Image();
        fallbackImg.onload = () => {
          if (!cancelled) {
            setLoadedImg(fallbackImg);
            setLoadError(null);
          }
        };
        fallbackImg.onerror = () => {
          if (!cancelled) {
            setLoadError('Could not load image for editing. External image may block cross-origin editing.');
          }
        };
        fallbackImg.src = objectUrlToRevoke;
      } catch {
        if (!cancelled) {
          setLoadError('Could not load image for editing. If this is an external URL, download and upload it directly.');
        }
      }
    };

    img.src = imageSrc;

    return () => {
      cancelled = true;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [isOpen, imageSrc, resetAll]);

  const totalAngleRad = ((baseRotation + fineRotation) * Math.PI) / 180;

  const getTransformedDimensions = useCallback(
    (img: HTMLImageElement) => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const cos = Math.abs(Math.cos(totalAngleRad));
      const sin = Math.abs(Math.sin(totalAngleRad));
      const tw = Math.max(1, Math.round(w * cos + h * sin));
      const th = Math.max(1, Math.round(w * sin + h * cos));
      return { origW: w, origH: h, tw, th };
    },
    [totalAngleRad]
  );

  // Render transformed preview onto canvas
  useEffect(() => {
    if (!loadedImg || !previewCanvasRef.current) return;
    const canvas = previewCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { origW, origH, tw, th } = getTransformedDimensions(loadedImg);
    const maxW = 660;
    const maxH = 400;
    const scale = Math.min(1, maxW / tw, maxH / th);

    const displayW = Math.max(1, Math.round(tw * scale));
    const displayH = Math.max(1, Math.round(th * scale));

    canvas.width = displayW;
    canvas.height = displayH;

    ctx.clearRect(0, 0, displayW, displayH);
    ctx.save();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    ctx.translate(displayW / 2, displayH / 2);
    ctx.rotate(totalAngleRad);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(
      loadedImg,
      (-origW * scale) / 2,
      (-origH * scale) / 2,
      origW * scale,
      origH * scale
    );
    ctx.restore();
  }, [loadedImg, totalAngleRad, flipH, flipV, brightness, contrast, saturation, getTransformedDimensions]);

  // Apply aspect ratio preset
  const handleSelectAspect = (presetRatio: number | null) => {
    setAspectRatio(presetRatio);
    if (!presetRatio || !previewCanvasRef.current) return;

    const cw = previewCanvasRef.current.width || 1;
    const ch = previewCanvasRef.current.height || 1;
    const canvasAspect = cw / ch;

    // Fit largest centered rect with target aspect ratio
    let newW = 0.85;
    let newH = (newW * canvasAspect) / presetRatio;
    if (newH > 0.85) {
      newH = 0.85;
      newW = (newH * presetRatio) / canvasAspect;
    }
    newW = Math.min(1, Math.max(MIN_CROP_SIZE, newW));
    newH = Math.min(1, Math.max(MIN_CROP_SIZE, newH));

    setCrop({
      x: (1 - newW) / 2,
      y: (1 - newH) / 2,
      width: newW,
      height: newH,
    });
  };

  // Pointer drag handlers for crop box
  const startDrag = (e: React.PointerEvent, mode: DragMode) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
    };
  };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const { mode, startX, startY, startCrop } = dragStateRef.current;
      if (!mode || !overlayRef.current) return;

      const rect = overlayRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dx = (e.clientX - startX) / rect.width;
      const dy = (e.clientY - startY) / rect.height;
      const canvasAspect = rect.width / rect.height;

      let next = { ...startCrop };

      if (mode === 'move') {
        next.x = Math.max(0, Math.min(1 - startCrop.width, startCrop.x + dx));
        next.y = Math.max(0, Math.min(1 - startCrop.height, startCrop.y + dy));
        setCrop(next);
        return;
      }

      // Resizing
      let left = startCrop.x;
      let top = startCrop.y;
      let right = startCrop.x + startCrop.width;
      let bottom = startCrop.y + startCrop.height;

      if (mode.includes('w')) {
        left = Math.max(0, Math.min(right - MIN_CROP_SIZE, startCrop.x + dx));
      }
      if (mode.includes('e')) {
        right = Math.min(1, Math.max(left + MIN_CROP_SIZE, startCrop.x + startCrop.width + dx));
      }
      if (mode.includes('n')) {
        top = Math.max(0, Math.min(bottom - MIN_CROP_SIZE, startCrop.y + dy));
      }
      if (mode.includes('s')) {
        bottom = Math.min(1, Math.max(top + MIN_CROP_SIZE, startCrop.y + startCrop.height + dy));
      }

      let w = right - left;
      let h = bottom - top;

      if (aspectRatio) {
        // Enforce aspectRatio = (w * rect.width) / (h * rect.height)
        if (mode === 'n' || mode === 's') {
          w = (h * aspectRatio) / canvasAspect;
          if (left + w > 1) {
            w = 1 - left;
            h = (w * canvasAspect) / aspectRatio;
            if (mode === 'n') top = bottom - h;
            else bottom = top + h;
          }
          right = left + w;
        } else {
          h = (w * canvasAspect) / aspectRatio;
          if (mode.includes('n')) {
            top = bottom - h;
            if (top < 0) {
              top = 0;
              h = bottom;
              w = (h * aspectRatio) / canvasAspect;
              if (mode.includes('w')) left = right - w;
              else right = left + w;
            }
          } else {
            if (top + h > 1) {
              h = 1 - top;
              w = (h * aspectRatio) / canvasAspect;
              if (mode.includes('w')) left = right - w;
              else right = left + w;
            }
            bottom = top + h;
          }
        }
      }

      setCrop({
        x: Math.max(0, left),
        y: Math.max(0, top),
        width: Math.max(MIN_CROP_SIZE, Math.min(1 - left, right - left)),
        height: Math.max(MIN_CROP_SIZE, Math.min(1 - top, bottom - top)),
      });
    };

    const handlePointerUp = () => {
      dragStateRef.current.mode = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [aspectRatio]);

  // Export final cropped + transformed image as File
  const handleSaveImage = async () => {
    if (!loadedImg) return;
    setIsSaving(true);
    try {
      const { origW, origH, tw, th } = getTransformedDimensions(loadedImg);
      // Cap max dimension at 4096px to keep memory & upload size reasonable
      const maxDim = 4096;
      const exportScale = Math.min(1, maxDim / Math.max(tw, th));
      const fullW = Math.max(1, Math.round(tw * exportScale));
      const fullH = Math.max(1, Math.round(th * exportScale));

      const fullCanvas = document.createElement('canvas');
      fullCanvas.width = fullW;
      fullCanvas.height = fullH;
      const fCtx = fullCanvas.getContext('2d');
      if (!fCtx) throw new Error('Canvas 2D context unavailable');

      fCtx.save();
      fCtx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
      fCtx.translate(fullW / 2, fullH / 2);
      fCtx.rotate(totalAngleRad);
      fCtx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      fCtx.drawImage(
        loadedImg,
        (-origW * exportScale) / 2,
        (-origH * exportScale) / 2,
        origW * exportScale,
        origH * exportScale
      );
      fCtx.restore();

      const cropX = Math.round(crop.x * fullW);
      const cropY = Math.round(crop.y * fullH);
      const cropW = Math.max(1, Math.round(crop.width * fullW));
      const cropH = Math.max(1, Math.round(crop.height * fullH));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = cropW;
      outCanvas.height = cropH;
      const outCtx = outCanvas.getContext('2d');
      if (!outCtx) throw new Error('Output Canvas 2D context unavailable');

      outCtx.drawImage(fullCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

      const blob = await new Promise<Blob | null>((resolve) =>
        outCanvas.toBlob((b) => resolve(b), 'image/png', 0.95)
      );

      if (!blob) throw new Error('Failed to encode edited image');

      const baseName = fileName
        .split('/')
        .pop()
        ?.replace(/\.[^/.]+$/, '') || 'image';
      const editedFile = new File([blob], `${baseName}_edited.png`, {
        type: 'image/png',
      });

      onSave(editedFile);
      onClose();
    } catch (err: any) {
      console.error('Image export failed:', err);
      alert('Failed to export edited image: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  const { tw, th } = loadedImg ? getTransformedDimensions(loadedImg) : { tw: 0, th: 0 };
  const outPxW = Math.max(1, Math.round(crop.width * tw));
  const outPxH = Math.max(1, Math.round(crop.height * th));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-pink-100 text-pink-700">
              <Crop className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Edit Image — Crop, Rotate &amp; Adjust</h3>
              <p className="text-[11px] text-slate-500">
                {loadedImg ? `Output size: ${outPxW} × ${outPxH} px` : 'Loading image...'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {originalImageSrc && onRestoreOriginal && (
              <button
                type="button"
                onClick={() => {
                  onRestoreOriginal();
                  onClose();
                }}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors"
                title="Revert back to the original unedited image"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Revert to Original</span>
              </button>
            )}
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
              title="Reset current slider & crop changes"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reset All</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors"
              title="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Workspace */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-100/70 flex flex-col lg:flex-row gap-5">
          {/* Canvas Preview Area */}
          <div className="flex-1 flex items-center justify-center min-h-[300px] bg-slate-900/5 rounded-xl border border-slate-200 p-4 select-none">
            {loadError ? (
              <div className="text-center max-w-sm p-4 bg-white rounded-xl border border-red-200 text-red-700 text-xs">
                <p className="font-bold mb-1">Cannot Edit Image</p>
                <p>{loadError}</p>
              </div>
            ) : !loadedImg ? (
              <div className="text-xs font-semibold text-slate-500 animate-pulse">
                Loading image...
              </div>
            ) : (
              <div className="relative inline-block shadow-xl rounded overflow-hidden bg-[linear-gradient(45deg,#e2e8f0_25%,transparent_25%,transparent_75%,#e2e8f0_75%,#e2e8f0),linear-gradient(45deg,#e2e8f0_25%,transparent_25%,transparent_75%,#e2e8f0_75%,#e2e8f0)] bg-[length:16px_16px] bg-[position:0_0,8px_8px] bg-white">
                <canvas
                  ref={previewCanvasRef}
                  className="block max-w-full max-h-[400px]"
                />

                {/* Interactive Crop Overlay */}
                <div
                  ref={overlayRef}
                  className="absolute inset-0 touch-none"
                >
                  {/* Dimmed outside regions */}
                  <div
                    className="absolute bg-slate-950/55 pointer-events-none"
                    style={{ top: 0, left: 0, right: 0, height: `${crop.y * 100}%` }}
                  />
                  <div
                    className="absolute bg-slate-950/55 pointer-events-none"
                    style={{
                      top: `${(crop.y + crop.height) * 100}%`,
                      left: 0,
                      right: 0,
                      bottom: 0,
                    }}
                  />
                  <div
                    className="absolute bg-slate-950/55 pointer-events-none"
                    style={{
                      top: `${crop.y * 100}%`,
                      height: `${crop.height * 100}%`,
                      left: 0,
                      width: `${crop.x * 100}%`,
                    }}
                  />
                  <div
                    className="absolute bg-slate-950/55 pointer-events-none"
                    style={{
                      top: `${crop.y * 100}%`,
                      height: `${crop.height * 100}%`,
                      left: `${(crop.x + crop.width) * 100}%`,
                      right: 0,
                    }}
                  />

                  {/* Active Crop Box */}
                  <div
                    onPointerDown={(e) => startDrag(e, 'move')}
                    className="absolute border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)] cursor-move"
                    style={{
                      left: `${crop.x * 100}%`,
                      top: `${crop.y * 100}%`,
                      width: `${crop.width * 100}%`,
                      height: `${crop.height * 100}%`,
                    }}
                  >
                    {/* Rule of thirds grid */}
                    <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
                      <div className="border-r border-b border-white/30" />
                      <div className="border-r border-b border-white/30" />
                      <div className="border-b border-white/30" />
                      <div className="border-r border-b border-white/30" />
                      <div className="border-r border-b border-white/30" />
                      <div className="border-b border-white/30" />
                      <div className="border-r border-white/30" />
                      <div className="border-r border-white/30" />
                      <div />
                    </div>

                    {/* 8 Resize Handles */}
                    <div
                      onPointerDown={(e) => startDrag(e, 'nw')}
                      className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-white border-2 border-pink-600 rounded-sm cursor-nwse-resize"
                    />
                    <div
                      onPointerDown={(e) => startDrag(e, 'ne')}
                      className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-pink-600 rounded-sm cursor-nesw-resize"
                    />
                    <div
                      onPointerDown={(e) => startDrag(e, 'sw')}
                      className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-white border-2 border-pink-600 rounded-sm cursor-nesw-resize"
                    />
                    <div
                      onPointerDown={(e) => startDrag(e, 'se')}
                      className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-pink-600 rounded-sm cursor-nwse-resize"
                    />
                    <div
                      onPointerDown={(e) => startDrag(e, 'n')}
                      className="absolute -top-1 left-1/2 -translate-x-1/2 w-6 h-2 bg-white border border-pink-600 rounded-full cursor-ns-resize"
                    />
                    <div
                      onPointerDown={(e) => startDrag(e, 's')}
                      className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-6 h-2 bg-white border border-pink-600 rounded-full cursor-ns-resize"
                    />
                    <div
                      onPointerDown={(e) => startDrag(e, 'w')}
                      className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-6 bg-white border border-pink-600 rounded-full cursor-ew-resize"
                    />
                    <div
                      onPointerDown={(e) => startDrag(e, 'e')}
                      className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-6 bg-white border border-pink-600 rounded-full cursor-ew-resize"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Controls Panel */}
          <div className="w-full lg:w-72 shrink-0 bg-white rounded-xl border border-slate-200 p-4 flex flex-col gap-4">
            {/* Mode Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('crop')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-bold transition-all ${activeTab === 'crop'
                    ? 'bg-white text-pink-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <Crop className="h-3.5 w-3.5" />
                <span>Crop &amp; Rotate</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('adjust')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-bold transition-all ${activeTab === 'adjust'
                    ? 'bg-white text-pink-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <Sliders className="h-3.5 w-3.5" />
                <span>Adjust</span>
              </button>
            </div>

            {activeTab === 'crop' ? (
              <div className="space-y-4">
                {/* Rotate 90° & Flip */}
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                    Rotate &amp; Flip
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBaseRotation((r) => (r - 90) % 360)}
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-lg border border-slate-200 hover:border-pink-300 hover:bg-pink-50 text-slate-700 text-[10px] font-semibold transition-colors"
                      title="Rotate 90° Left"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>-90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBaseRotation((r) => (r + 90) % 360)}
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-lg border border-slate-200 hover:border-pink-300 hover:bg-pink-50 text-slate-700 text-[10px] font-semibold transition-colors"
                      title="Rotate 90° Right"
                    >
                      <RotateCw className="h-4 w-4" />
                      <span>+90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlipH((f) => !f)}
                      className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg border text-[10px] font-semibold transition-colors ${flipH
                          ? 'border-pink-500 bg-pink-50 text-pink-700'
                          : 'border-slate-200 hover:border-pink-300 hover:bg-pink-50 text-slate-700'
                        }`}
                      title="Flip Horizontal"
                    >
                      <FlipHorizontal2 className="h-4 w-4" />
                      <span>Flip H</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlipV((f) => !f)}
                      className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg border text-[10px] font-semibold transition-colors ${flipV
                          ? 'border-pink-500 bg-pink-50 text-pink-700'
                          : 'border-slate-200 hover:border-pink-300 hover:bg-pink-50 text-slate-700'
                        }`}
                      title="Flip Vertical"
                    >
                      <FlipVertical2 className="h-4 w-4" />
                      <span>Flip V</span>
                    </button>
                  </div>
                </div>

                {/* Fine Rotation */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Fine Rotation
                    </label>
                    <span className="text-[11px] font-mono font-semibold text-slate-700">
                      {fineRotation > 0 ? `+${fineRotation}°` : `${fineRotation}°`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    step={1}
                    value={fineRotation}
                    onChange={(e) => setFineRotation(Number(e.target.value))}
                    className="w-full accent-pink-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>-45°</span>
                    <button
                      type="button"
                      onClick={() => setFineRotation(0)}
                      className="text-pink-600 hover:underline font-semibold"
                    >
                      0°
                    </button>
                    <span>+45°</span>
                  </div>
                </div>

                {/* Crop Aspect Ratio Presets */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Crop Aspect Ratio
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setAspectRatio(null);
                        setCrop({ x: 0, y: 0, width: 1, height: 1 });
                      }}
                      className="text-[10px] font-semibold text-pink-600 hover:underline"
                    >
                      Reset Crop
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ASPECT_PRESETS.map((preset) => {
                      const active = aspectRatio === preset.value;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleSelectAspect(preset.value)}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${active
                              ? 'border-pink-600 bg-pink-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-pink-300'
                            }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2">
                    Drag the corners or edges on the image to crop.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Brightness */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                      <Sun className="h-3.5 w-3.5 text-amber-500" />
                      Brightness
                    </label>
                    <span className="text-[11px] font-mono text-slate-600">{brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={150}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full accent-pink-600 cursor-pointer"
                  />
                </div>

                {/* Contrast */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                      <Contrast className="h-3.5 w-3.5 text-slate-600" />
                      Contrast
                    </label>
                    <span className="text-[11px] font-mono text-slate-600">{contrast}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={150}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full accent-pink-600 cursor-pointer"
                  />
                </div>

                {/* Saturation */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-pink-500" />
                      Saturation
                    </label>
                    <span className="text-[11px] font-mono text-slate-600">{saturation}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    value={saturation}
                    onChange={(e) => setSaturation(Number(e.target.value))}
                    className="w-full accent-pink-600 cursor-pointer"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setBrightness(100);
                    setContrast(100);
                    setSaturation(100);
                  }}
                  className="w-full py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Reset Adjustments
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-200 bg-white">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveImage}
            disabled={!loadedImg || isSaving}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white transition-all ${!loadedImg || isSaving
                ? 'bg-pink-400 cursor-not-allowed'
                : 'bg-pink-600 hover:bg-pink-500 shadow-md shadow-pink-600/20'
              }`}
          >
            <Check className="h-3.5 w-3.5" />
            <span>{isSaving ? 'Saving...' : 'Apply & Save Image'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
