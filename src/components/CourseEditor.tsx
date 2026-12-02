import React, { useState, useEffect } from 'react';
import {
  Plus, Trash2, ArrowUp, ArrowDown, HelpCircle, CheckCircle2,
  Sparkles, Layers, FileText, Sliders, AlertCircle, Video,
  List, Eye, Save, RefreshCw, Copy, BookOpen, Check,
  ChevronDown, ChevronUp, MessageSquare, ExternalLink, ShieldCheck,
  Volume2, Upload, Headphones, RotateCw, LayoutGrid, Image as ImageIcon,
  X, CheckSquare, Undo2, RotateCcw, Crop
} from 'lucide-react';
import { ImageEditorModal } from './ImageEditorModal';
import {
  RichCourseData,
  CourseChapter,
  ChapterBlock,
  MCQQuestionItem,
  KYCSorterDoc,
  BlanksItem,
  MatchPairItem,
  AccordionItem,
  BoxItem,
  CollapsibleItem,
  FlashcardItemEntry
} from '../types/course';
import { getApiUrl, getAuthHeaders } from '../utils/apiConfig';
import {
  cacheOriginalImageBlob,
  getCachedOriginalFile,
  getOriginalImageSrc,
  registerEditedImage
} from '../utils/imageOriginalCache';

interface SectionImageControlProps {
  imageSrc?: string;
  originalImageSrc?: string;
  alt?: string;
  caption?: string;
  onUpdateImage: (updates: { src?: string; imageSrc?: string; imageUrl?: string; originalImageSrc?: string; alt?: string; caption?: string }) => void;
  onUploadFile: (file: File, isEditedFromCurrent?: boolean) => void;
  isUploading?: boolean;
  title?: string;
}

function getSafeDisplaySrc(src?: string): string {
  if (!src) return '';
  const s = String(src).trim();
  if (s.startsWith('data:') || s.startsWith('blob:')) return s;
  const path = s.startsWith('http') ? s : getApiUrl(s.startsWith('/') ? s : `/${s}`);
  try {
    return encodeURI(decodeURI(path));
  } catch {
    return path.replace(/ /g, '%20');
  }
}

const SectionImageControl: React.FC<SectionImageControlProps> = ({
  imageSrc,
  originalImageSrc,
  alt = '',
  caption = '',
  onUpdateImage,
  onUploadFile,
  isUploading = false,
  title = 'Section Visual / Placed Image'
}) => {
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlVal, setUrlVal] = useState(imageSrc || '');
  const [showImageEditor, setShowImageEditor] = useState(false);

  const hasImage = Boolean(imageSrc && String(imageSrc).trim().length > 0);
  const resolvedOriginalSrc = hasImage ? getOriginalImageSrc(imageSrc, originalImageSrc) : null;

  const handleRestoreOriginal = async () => {
    if (!resolvedOriginalSrc) return;
    if (resolvedOriginalSrc.startsWith('blob:')) {
      const cachedFile = await getCachedOriginalFile(resolvedOriginalSrc);
      if (cachedFile) {
        onUploadFile(cachedFile, false);
        return;
      }
    }
    onUpdateImage({
      src: resolvedOriginalSrc,
      imageSrc: resolvedOriginalSrc,
      imageUrl: resolvedOriginalSrc,
      originalImageSrc: ''
    });
  };

  return (
    <div className={`rounded-xl border p-3.5 transition-all ${hasImage
      ? 'border-pink-200 bg-gradient-to-r from-pink-50 via-white to-white border-l-4 border-l-pink-500 shadow-md shadow-pink-100'
      : 'border-slate-200 bg-slate-50 hover:border-slate-300'
      }`}>
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <div className={`p-1 rounded-md ${hasImage ? 'bg-pink-100 text-pink-800' : 'bg-slate-100 text-slate-600'}`}>
            <ImageIcon className="h-3.5 w-3.5" />
          </div>
          <span className="text-xs font-bold text-slate-800">
            {title}
          </span>
          {hasImage ? (
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Image Placed &amp; Visible
            </span>
          ) : (
            <span className="text-[10px] text-slate-500 italic">
              Optional image for this section
            </span>
          )}
        </div>

        {hasImage && (
          <button
            type="button"
            onClick={() => onUpdateImage({ imageSrc: '', src: '', imageUrl: '', caption: '', alt: '' })}
            className="text-[11px] font-semibold text-red-600 hover:text-red-700 transition-colors flex items-center gap-1"
            title="Remove image from this section"
          >
            <X className="h-3 w-3" />
            <span>Remove Image</span>
          </button>
        )}
      </div>

      {hasImage ? (
        <div className="space-y-3">
          {/* Live Section Image Preview */}
          <div className="relative group rounded-xl border border-slate-300 bg-white p-2.5 flex flex-col items-center justify-center overflow-hidden">
            <img
              src={getSafeDisplaySrc(imageSrc)}
              alt={alt || 'Placed section image'}
              className="max-h-52 w-auto max-w-full rounded-lg object-contain shadow-lg border border-slate-200 bg-slate-50"
              onError={(e) => {
                const target = e.currentTarget;
                const state = Number(target.dataset.fallbackStep || 0);
                if (state === 0) {
                  target.dataset.fallbackStep = '1';
                  if (target.src.includes('%20') || target.src.includes(' ')) {
                    target.src = target.src.replace(/%20| /g, '_');
                    return;
                  } else if (target.src.includes('_')) {
                    target.src = target.src.replace(/_/g, '%20');
                    return;
                  }
                }
                if (state <= 1 && !target.src.includes('/media/')) {
                  target.dataset.fallbackStep = '2';
                  try {
                    const u = new URL(target.src);
                    target.src = `${u.origin}/media${u.pathname}`;
                  } catch {
                    target.src = `/media/${target.src.replace(/^\//, '')}`;
                  }
                  return;
                }
              }}
            />
            {caption && (
              <div className="mt-2 text-center text-xs font-semibold text-slate-700 bg-white/95 border border-slate-200 px-3 py-1 rounded-full">
                📊 {caption}
              </div>
            )}
            <div className="text-[10px] text-slate-600 mt-1 truncate max-w-full font-mono">
              Source: {imageSrc}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block mb-1">
                Image Caption / Label
              </label>
              <input
                type="text"
                value={caption}
                onChange={(e) => onUpdateImage({ caption: e.target.value })}
                placeholder="e.g. Workflow Steps or Product Comparison Table"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-pink-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block mb-1">
                Image Alt Description
              </label>
              <input
                type="text"
                value={alt}
                onChange={(e) => onUpdateImage({ alt: e.target.value })}
                placeholder="Short description for accessibility"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-pink-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200">
            <label className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${isUploading
              ? 'bg-pink-600/50 text-white cursor-wait animate-pulse'
              : 'bg-pink-600 hover:bg-pink-500 text-white shadow-sm'
              }`}>
              <Upload className="h-3 w-3" />
              <span>{isUploading ? 'Uploading...' : 'Replace Image File'}</span>
              <input
                type="file"
                accept="image/*,.png,.jpg,.jpeg,.gif,.webp,.svg"
                className="hidden"
                disabled={isUploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUploadFile(file);
                    e.target.value = '';
                  }
                }}
              />
            </label>

            <button
              type="button"
              disabled={isUploading}
              onClick={() => setShowImageEditor(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-700 hover:text-pink-800 px-2.5 py-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 border border-pink-200 transition-colors disabled:opacity-50"
              title="Crop, rotate, flip, or adjust this image"
            >
              <Crop className="h-3.5 w-3.5" />
              <span>Crop &amp; Rotate</span>
            </button>

            {resolvedOriginalSrc && (
              <button
                type="button"
                disabled={isUploading}
                onClick={handleRestoreOriginal}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors disabled:opacity-50"
                title="Revert back to the original uncropped image"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Restore Original</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowUrlInput(!showUrlInput)}
              className="text-xs text-slate-600 hover:text-slate-900 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 transition-colors"
            >
              {showUrlInput ? 'Hide URL' : 'Edit URL / Path'}
            </button>
          </div>

          <ImageEditorModal
            isOpen={showImageEditor}
            imageSrc={getSafeDisplaySrc(imageSrc)}
            fileName={imageSrc}
            originalImageSrc={resolvedOriginalSrc}
            onRestoreOriginal={handleRestoreOriginal}
            onClose={() => setShowImageEditor(false)}
            onSave={(editedFile) => {
              if (imageSrc) {
                const rootOrig = resolvedOriginalSrc || imageSrc;
                void cacheOriginalImageBlob(rootOrig, getSafeDisplaySrc(rootOrig));
              }
              onUploadFile(editedFile, true);
            }}
          />

          {showUrlInput && (
            <div className="pt-2 flex items-center gap-1.5">
              <input
                type="text"
                value={urlVal}
                onChange={(e) => setUrlVal(e.target.value)}
                placeholder="media/image1.png or https://..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  onUpdateImage({ src: urlVal, imageSrc: urlVal, imageUrl: urlVal });
                  setShowUrlInput(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white"
              >
                Apply
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-xl border border-dashed border-slate-200 hover:border-pink-200 bg-slate-50 transition-colors">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-pink-50 border border-pink-200 text-pink-600 flex items-center justify-center shrink-0">
              <ImageIcon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">Add an image to this section</p>
              <p className="text-[11px] text-slate-600">Upload any PNG, JPG, WebP, or SVG. It will appear directly in this section.</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label className={`cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${isUploading
              ? 'bg-pink-600/50 text-white cursor-wait animate-pulse'
              : 'bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white shadow-md shadow-pink-600/20'
              }`}>
              <Upload className="h-3.5 w-3.5" />
              <span>{isUploading ? 'Uploading...' : 'Upload Image'}</span>
              <input
                type="file"
                accept="image/*,.png,.jpg,.jpeg,.gif,.webp,.svg"
                className="hidden"
                disabled={isUploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUploadFile(file);
                    e.target.value = '';
                  }
                }}
              />
            </label>

            <button
              type="button"
              onClick={() => setShowUrlInput(!showUrlInput)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
            >
              Paste Link
            </button>
          </div>

          {showUrlInput && (
            <div className="w-full pt-2 border-t border-slate-200 flex items-center gap-1.5">
              <input
                type="text"
                value={urlVal}
                onChange={(e) => setUrlVal(e.target.value)}
                placeholder="media/image1.png or https://..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  if (urlVal.trim()) {
                    onUpdateImage({ src: urlVal.trim(), imageSrc: urlVal.trim(), imageUrl: urlVal.trim() });
                    setShowUrlInput(false);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white"
              >
                Add
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface BoxesGridEditorProps {
  boxes: BoxItem[];
  boxGridCols?: number;
  onChange: (boxes: BoxItem[], boxGridCols?: number) => void;
}

const BoxesGridEditor: React.FC<BoxesGridEditorProps> = ({ boxes, boxGridCols, onChange }) => {
  const addBox = () => {
    const newBox: BoxItem = {
      title: 'New Feature or Value Pillar',
      badge: String(boxes.length + 1).padStart(2, '0'),
      badgeColor: 'blue',
      desc: 'Clear, concise description of this feature or product benefit.',
      bullets: [],
      highlight: false
    };
    onChange([...boxes, newBox], boxGridCols);
  };

  return (
    <div className="space-y-3 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold text-sky-800 uppercase tracking-wider flex items-center gap-1.5">
          <LayoutGrid className="h-3.5 w-3.5" />
          Boxes ({boxes.length})
        </label>
        <div className="flex items-center gap-2">
          <select
            value={boxGridCols || ''}
            onChange={(e) => onChange(boxes, e.target.value ? Number(e.target.value) : undefined)}
            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
            title="Grid columns in player"
          >
            <option value="">Auto Columns</option>
            <option value="2">2 Columns</option>
            <option value="3">3 Columns</option>
            <option value="4">4 Columns</option>
          </select>
          <button
            type="button"
            onClick={addBox}
            className="text-xs font-bold text-sky-700 hover:text-sky-900 flex items-center gap-1 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-lg"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Box</span>
          </button>
        </div>
      </div>

      {boxes.map((box, bxIdx) => (
        <div key={bxIdx} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <span className="text-[11px] font-bold text-sky-800 bg-sky-100 border border-sky-200 px-2 py-0.5 rounded-md">
              Box #{bxIdx + 1}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={bxIdx === 0}
                onClick={() => {
                  const copy = [...boxes];
                  [copy[bxIdx - 1], copy[bxIdx]] = [copy[bxIdx], copy[bxIdx - 1]];
                  onChange(copy, boxGridCols);
                }}
                title="Move Up"
                className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
              >
                <ArrowUp className="h-3 w-3" />
              </button>
              <button
                type="button"
                disabled={bxIdx === boxes.length - 1}
                onClick={() => {
                  const copy = [...boxes];
                  [copy[bxIdx + 1], copy[bxIdx]] = [copy[bxIdx], copy[bxIdx + 1]];
                  onChange(copy, boxGridCols);
                }}
                title="Move Down"
                className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
              >
                <ArrowDown className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const copy = [...boxes];
                  copy.splice(bxIdx + 1, 0, JSON.parse(JSON.stringify(copy[bxIdx])));
                  onChange(copy, boxGridCols);
                }}
                title="Duplicate Box"
                className="p-1 text-slate-600 hover:text-slate-900"
              >
                <Copy className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onChange(boxes.filter((_, idx) => idx !== bxIdx), boxGridCols)}
                title="Delete Box"
                className="p-1 text-slate-500 hover:text-red-600"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2">
              <label className="text-[10px] font-bold text-slate-600 block mb-1 uppercase tracking-wider">
                Box Title
              </label>
              <input
                type="text"
                value={box.title || ''}
                onChange={(e) => {
                  const copy = [...boxes];
                  copy[bxIdx] = { ...copy[bxIdx], title: e.target.value };
                  onChange(copy, boxGridCols);
                }}
                placeholder="e.g. High Daily Limits"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-1 uppercase tracking-wider">
                Badge Text
              </label>
              <input
                type="text"
                value={box.badge || ''}
                onChange={(e) => {
                  const copy = [...boxes];
                  copy[bxIdx] = { ...copy[bxIdx], badge: e.target.value };
                  onChange(copy, boxGridCols);
                }}
                placeholder="e.g. 01 or POPULAR"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Style Variant:</span>
            <button
              type="button"
              onClick={() => {
                const copy = [...boxes];
                copy[bxIdx] = { ...copy[bxIdx], highlight: false, gold: false, green: false };
                onChange(copy, boxGridCols);
              }}
              className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${!box.highlight && !box.gold && !box.green
                ? 'bg-slate-200 text-slate-900 border-slate-300'
                : 'bg-white text-slate-600 border-slate-200 hover:text-slate-800'
                }`}
            >
              Standard
            </button>
            <button
              type="button"
              onClick={() => {
                const copy = [...boxes];
                copy[bxIdx] = { ...copy[bxIdx], highlight: !copy[bxIdx].highlight, gold: false, green: false };
                onChange(copy, boxGridCols);
              }}
              className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${box.highlight
                ? 'bg-blue-600 text-white border-blue-400'
                : 'bg-blue-50 text-blue-700 border-blue-200 hover:border-blue-700'
                }`}
            >
              Highlight Blue
            </button>
            <button
              type="button"
              onClick={() => {
                const copy = [...boxes];
                copy[bxIdx] = { ...copy[bxIdx], gold: !copy[bxIdx].gold, highlight: false, green: false };
                onChange(copy, boxGridCols);
              }}
              className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${box.gold
                ? 'bg-amber-600 text-white border-amber-400'
                : 'bg-amber-50 text-amber-800 border-amber-200 hover:border-amber-700'
                }`}
            >
              Gold Accent
            </button>
            <button
              type="button"
              onClick={() => {
                const copy = [...boxes];
                copy[bxIdx] = { ...copy[bxIdx], green: !copy[bxIdx].green, highlight: false, gold: false };
                onChange(copy, boxGridCols);
              }}
              className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${box.green
                ? 'bg-emerald-600 text-white border-emerald-400'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:border-emerald-700'
                }`}
            >
              Green Accent
            </button>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-600 block mb-1 uppercase tracking-wider">
              Description / Body
            </label>
            <textarea
              rows={2}
              value={box.desc || ''}
              onChange={(e) => {
                const copy = [...boxes];
                copy[bxIdx] = { ...copy[bxIdx], desc: e.target.value };
                onChange(copy, boxGridCols);
              }}
              placeholder="Summary of this pillar or feature..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-600 block uppercase tracking-wider">
              Box Bullet Points:
            </label>
            {(box.bullets || []).map((bullet, buIdx) => (
              <div key={buIdx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={bullet}
                  onChange={(e) => {
                    const copy = [...boxes];
                    const bCopy = [...(copy[bxIdx].bullets || [])];
                    bCopy[buIdx] = e.target.value;
                    copy[bxIdx] = { ...copy[bxIdx], bullets: bCopy };
                    onChange(copy, boxGridCols);
                  }}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs text-slate-800"
                />
                <button
                  type="button"
                  onClick={() => {
                    const copy = [...boxes];
                    copy[bxIdx] = {
                      ...copy[bxIdx],
                      bullets: (copy[bxIdx].bullets || []).filter((_, idx) => idx !== buIdx)
                    };
                    onChange(copy, boxGridCols);
                  }}
                  className="p-1 text-slate-500 hover:text-red-600"
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                const copy = [...boxes];
                copy[bxIdx] = {
                  ...copy[bxIdx],
                  bullets: [...(copy[bxIdx].bullets || []), 'New guideline or benefit']
                };
                onChange(copy, boxGridCols);
              }}
              className="text-[11px] font-semibold text-sky-600 hover:underline pt-0.5"
            >
              + Add Bullet Point
            </button>
          </div>
        </div>
      ))}

      {boxes.length > 0 && (
        <div className="mt-2 rounded-xl border border-sky-200 bg-white p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-sky-800 uppercase tracking-wider flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5" />
              Live In-Editor Boxes Preview
            </span>
            <span className="text-[11px] text-slate-600">Rendered Layout</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {boxes.map((box, bxIdx) => (
              <div
                key={bxIdx}
                className={`rounded-xl border p-4 bg-white transition-all ${box.highlight
                  ? 'border-blue-500 shadow-sm'
                  : box.gold
                    ? 'border-amber-500/80 shadow-sm'
                    : box.green
                      ? 'border-emerald-500/80 shadow-sm'
                      : 'border-slate-200'
                  }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="text-xs font-bold text-slate-900 leading-snug">
                    {box.title || 'Untitled Box'}
                  </h4>
                  {box.badge && (
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${box.gold
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : box.green
                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                        : 'bg-blue-100 text-blue-700 border border-blue-200'
                      }`}>
                      {box.badge}
                    </span>
                  )}
                </div>
                {box.desc && <p className="text-xs text-slate-700 mb-2 leading-relaxed">{box.desc}</p>}
                {box.bullets && box.bullets.length > 0 && (
                  <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                    {box.bullets.map((b, bi) => (
                      <li key={bi}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface TableDataEditorProps {
  headers: string[];
  rows: string[][];
  onChange: (table: { headers: string[]; rows: string[][] }) => void;
  onRemove?: () => void;
}

const TableDataEditor: React.FC<TableDataEditorProps> = ({ headers, rows, onChange, onRemove }) => {
  const [cellSize, setCellSize] = useState<'compact' | 'wide' | 'xl'>('compact');
  const colCount = Math.max(headers.length, 1);

  const minWidthClass =
    cellSize === 'xl'
      ? 'min-w-[280px]'
      : cellSize === 'wide'
        ? 'min-w-[200px]'
        : 'min-w-[130px]';

  const getRowsCount = (val: string, isHeader = false) => {
    const charsPerLine = cellSize === 'xl' ? 36 : cellSize === 'wide' ? 24 : 16;
    const lineCount = Math.max(isHeader ? 2 : 1, Math.ceil((val || '').length / charsPerLine));
    const minRows = cellSize === 'xl' ? 3 : cellSize === 'wide' ? 2 : 2;
    return Math.min(6, Math.max(minRows, lineCount));
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          Comparison / Data Table ({rows.length} Rows × {headers.length} Cols)
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white p-0.5 text-[10px] font-bold">
            <span className="px-1.5 text-slate-500 uppercase">Box Size:</span>
            {([
              ['compact', 'Normal'],
              ['wide', 'Wide'],
              ['xl', 'Extra Wide']
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCellSize(key)}
                className={`px-2 py-0.5 rounded-md transition-colors ${cellSize === key
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              const nextHeaders = [...headers, `Column ${headers.length + 1}`];
              const nextRows = rows.map(r => [...r, '']);
              onChange({ headers: nextHeaders, rows: nextRows });
            }}
            className="text-[11px] font-semibold text-blue-600 hover:underline"
          >
            + Add Column
          </button>
          <button
            type="button"
            onClick={() => onChange({ headers, rows: [...rows, Array(colCount).fill('')] })}
            className="text-[11px] font-semibold text-emerald-700 hover:underline"
          >
            + Add Row
          </button>
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="text-[11px] font-semibold text-red-600 hover:underline"
            >
              Remove Table
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              {headers.map((h, hIdx) => (
                <th key={hIdx} className="p-1 text-left align-top">
                  <div className="flex items-start gap-1">
                    <textarea
                      rows={getRowsCount(h, true)}
                      value={h}
                      onChange={(e) => {
                        const next = [...headers];
                        next[hIdx] = e.target.value;
                        onChange({ headers: next, rows });
                      }}
                      placeholder={`Header ${hIdx + 1}`}
                      className={`w-full ${minWidthClass} resize rounded-md border border-slate-300 bg-blue-50 px-2 py-1.5 text-xs font-bold text-slate-900 leading-snug focus:border-blue-500 focus:outline-none`}
                    />
                    {headers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextH = headers.filter((_, i) => i !== hIdx);
                          const nextR = rows.map(r => r.filter((_, i) => i !== hIdx));
                          onChange({ headers: nextH, rows: nextR });
                        }}
                        title="Remove Column"
                        className="text-slate-400 hover:text-red-600 px-1 pt-1"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr key={rIdx}>
                {headers.map((_, cIdx) => {
                  const cellVal = row[cIdx] ?? '';
                  return (
                    <td key={cIdx} className="p-1 align-top">
                      <textarea
                        rows={getRowsCount(cellVal)}
                        value={cellVal}
                        onChange={(e) => {
                          const nextRows = rows.map((r, ri) => {
                            if (ri !== rIdx) return r;
                            const copy = [...r];
                            while (copy.length < headers.length) copy.push('');
                            copy[cIdx] = e.target.value;
                            return copy;
                          });
                          onChange({ headers, rows: nextRows });
                        }}
                        className={`w-full ${minWidthClass} resize rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 leading-snug focus:border-blue-500 focus:outline-none`}
                      />
                    </td>
                  );
                })}
                <td className="p-1 text-center align-top">
                  <button
                    type="button"
                    onClick={() => onChange({ headers, rows: rows.filter((_, i) => i !== rIdx) })}
                    title="Delete Row"
                    className="p-1 text-slate-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

interface StatsGridEditorProps {
  stats: { value: string; label: string }[];
  onChange: (stats: { value: string; label: string }[]) => void;
}

const StatsGridEditor: React.FC<StatsGridEditorProps> = ({ stats, onChange }) => (
  <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
    <div className="flex items-center justify-between">
      <label className="text-xs font-bold text-amber-800 uppercase tracking-wider">
        Key Metrics / Stat Tiles ({stats.length})
      </label>
      <button
        type="button"
        onClick={() => onChange([...stats, { value: '₹25,000', label: 'Key Metric Label' }])}
        className="text-xs font-bold text-amber-800 hover:text-amber-900 bg-white border border-amber-200 px-2.5 py-1 rounded-lg"
      >
        + Add Stat Tile
      </button>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {stats.map((st, sIdx) => (
        <div key={sIdx} className="flex items-center gap-2 rounded-lg border border-amber-200 bg-white p-2">
          <input
            type="text"
            value={st.value || ''}
            onChange={(e) => {
              const copy = [...stats];
              copy[sIdx] = { ...copy[sIdx], value: e.target.value };
              onChange(copy);
            }}
            placeholder="Value (e.g. ₹10,000)"
            className="w-28 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-900"
          />
          <input
            type="text"
            value={st.label || ''}
            onChange={(e) => {
              const copy = [...stats];
              copy[sIdx] = { ...copy[sIdx], label: e.target.value };
              onChange(copy);
            }}
            placeholder="Metric description"
            className="flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
          />
          <button
            type="button"
            onClick={() => onChange(stats.filter((_, i) => i !== sIdx))}
            className="p-1 text-slate-400 hover:text-red-600"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  </div>
);

interface CourseEditorProps {
  richCourse: RichCourseData;
  onUpdateRichCourse: (updated: RichCourseData) => void;
  onSyncPreview?: (targetChapterIndex?: number) => Promise<void>;
  onPreviewSlide: (index: number) => void;
  isSyncing?: boolean;
  pendingChangesCount?: number;
  canUndo?: boolean;
  onUndo?: () => void;
  onDiscardChanges?: () => void;
}

export const CourseEditor: React.FC<CourseEditorProps> = ({
  richCourse,
  onUpdateRichCourse,
  onSyncPreview,
  onPreviewSlide,
  isSyncing = false,
  pendingChangesCount = 0,
  canUndo = false,
  onUndo,
  onDiscardChanges
}) => {
  const [selectedChapterIndex, setSelectedChapterIndex] = useState(0);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'quiz' | 'video' | 'card'>('all');

  const chapters = richCourse.chapters || [];
  const safeIndex = (selectedChapterIndex >= 0 && selectedChapterIndex < chapters.length)
    ? selectedChapterIndex
    : 0;
  const activeChapter = chapters[safeIndex] || {
    id: 'ch0',
    num: '00',
    shortTitle: 'New Module',
    title: 'New Module',
    subtitle: '',
    blocks: []
  };

  // ---------------------------------------------------------------------------
  // Chapter State Updaters
  // ---------------------------------------------------------------------------
  const updateActiveChapter = (updater: (ch: CourseChapter) => CourseChapter) => {
    const updated = chapters.map((c, idx) => {
      if (idx === safeIndex) {
        return updater({ ...c });
      }
      return c;
    });
    onUpdateRichCourse({ ...richCourse, chapters: updated });
  };

  const handleAddChapter = (isUrlSlide = false) => {
    const nextIdx = chapters.length;
    const newChapter: CourseChapter = isUrlSlide ? {
      id: `ch_${Date.now()}`,
      num: `M${nextIdx}`,
      shortTitle: `Module ${nextIdx}`,
      title: `Module ${nextIdx}: External Link`,
      subtitle: 'External Resource & Web Link',
      blocks: [
        {
          type: 'url_redirect',
          tag: 'Web Link',
          heading: 'External Resource',
          url: 'https://',
          urlText: 'Click here to visit resource'
        }
      ]
    } : {
      id: `ch_${Date.now()}`,
      num: `M${nextIdx}`,
      shortTitle: `Module ${nextIdx}`,
      title: `Module ${nextIdx}: New Chapter Title`,
      subtitle: 'Key concepts, products and sales guidelines',
      blocks: [
        {
          type: 'card',
          tag: `Slide ${nextIdx + 1}`,
          heading: `Module ${nextIdx} Core Concepts`,
          body: '<p>Enter clear, consultative guidelines for this section.</p>',
          bullets: [
            'First key learning point or customer eligibility criteria',
            'Second step or documentation requirement'
          ]
        }
      ]
    };
    const updated = [...chapters, newChapter];
    onUpdateRichCourse({ ...richCourse, chapters: updated });
    setSelectedChapterIndex(updated.length - 1);
  };

  const handleDeleteChapter = (idxToDelete: number) => {
    if (chapters.length <= 1) {
      alert('A course must have at least one chapter.');
      return;
    }
    if (!confirm(`Delete Chapter ${idxToDelete + 1}: "${chapters[idxToDelete]?.shortTitle}"?`)) return;

    const filtered = chapters.filter((_, idx) => idx !== idxToDelete);
    onUpdateRichCourse({ ...richCourse, chapters: filtered });
    if (selectedChapterIndex >= filtered.length) {
      setSelectedChapterIndex(filtered.length - 1);
    }
  };

  const handleMoveChapter = (idx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= chapters.length) return;

    const copy = [...chapters];
    const temp = copy[idx];
    copy[idx] = copy[targetIdx];
    copy[targetIdx] = temp;

    onUpdateRichCourse({ ...richCourse, chapters: copy });
    setSelectedChapterIndex(targetIdx);
  };

  const handleDuplicateChapter = (idx: number) => {
    const src = chapters[idx];
    const cloned: CourseChapter = JSON.parse(JSON.stringify(src));
    cloned.id = `ch_${Date.now()}`;
    cloned.shortTitle = `${src.shortTitle} (Copy)`;
    cloned.title = `${src.title} (Copy)`;

    const copy = [...chapters];
    copy.splice(idx + 1, 0, cloned);
    onUpdateRichCourse({ ...richCourse, chapters: copy });
    setSelectedChapterIndex(idx + 1);
  };

  // ---------------------------------------------------------------------------
  // Block Level Updaters
  // ---------------------------------------------------------------------------
  const [uploadingAudioBlockIdx, setUploadingAudioBlockIdx] = useState<number | null>(null);
  const [uploadingImageBlockIdx, setUploadingImageBlockIdx] = useState<number | null>(null);
  const [uploadingVideoBlockIdx, setUploadingVideoBlockIdx] = useState<number | null>(null);
  const [availableVideos, setAvailableVideos] = useState<string[]>([]);
  const [flippedPreviewCards, setFlippedPreviewCards] = useState<Record<string, boolean>>({});
  const [openPreviewCollapsibles, setOpenPreviewCollapsibles] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchMedia = async () => {
      try {
        let res: Response;
        try {
          res = await fetch(getApiUrl('/api/media'), { headers: getAuthHeaders() });
        } catch {
          res = await fetch('http://127.0.0.1:8000/api/media', { headers: getAuthHeaders() });
        }
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.videos)) {
            setAvailableVideos(data.videos);
          }
        }
      } catch (e) {
        console.warn('Could not load media list:', e);
      }
    };
    fetchMedia();
  }, []);

  const handleUploadVideoForBlock = async (bIdx: number, file: File) => {
    try {
      setUploadingVideoBlockIdx(bIdx);
      const formData = new FormData();
      formData.append('file', file);
      const headers = getAuthHeaders();
      let res: Response;
      try {
        res = await fetch(getApiUrl('/api/upload_video'), {
          method: 'POST',
          headers,
          body: formData
        });
        if (!res.ok && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
          res = await fetch('http://127.0.0.1:8000/api/upload_video', {
            method: 'POST',
            headers,
            body: formData
          });
        }
      } catch (networkErr) {
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
          res = await fetch('http://127.0.0.1:8000/api/upload_video', {
            method: 'POST',
            headers,
            body: formData
          });
        } else {
          throw networkErr;
        }
      }
      const data = await res.json();
      if (data.success && data.video_url) {
        const uploadedFilename = data.video_url.replace(/^media\//, '');
        setAvailableVideos(prev => prev.includes(uploadedFilename) ? prev : [...prev, uploadedFilename]);
        updateBlock(bIdx, b => ({
          ...b,
          embedUrl: data.video_url,
          title: b.title || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
        }));
      } else {
        alert('Video upload failed: ' + (data.error || 'Unknown error'));
      }
    } catch (err: any) {
      console.error('Video upload error:', err);
      alert('Video upload failed: ' + (err?.message || 'Could not connect to server.'));
    } finally {
      setUploadingVideoBlockIdx(null);
    }
  };

  const handleUploadImageForBlock = async (bIdx: number, file: File, isEditedFromCurrent = false) => {
    try {
      setUploadingImageBlockIdx(bIdx);
      const formData = new FormData();
      formData.append('file', file);
      const headers = getAuthHeaders();
      let uploadedUrl = '';
      try {
        let res = await fetch(getApiUrl('/api/upload_image'), {
          method: 'POST',
          headers,
          body: formData
        });
        if (!res.ok && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
          res = await fetch('http://127.0.0.1:8000/api/upload_image', {
            method: 'POST',
            headers,
            body: formData
          });
        }
        if (res && res.ok) {
          const data = await res.json();
          if (data.success && data.image_url) {
            uploadedUrl = data.image_url;
          }
        }
      } catch (netErr) {
        console.warn('Backend image upload network error, using local FileReader DataURL fallback:', netErr);
      }

      if (uploadedUrl) {
        updateBlock(bIdx, b => ({
          ...b,
          src: uploadedUrl,
          imageSrc: uploadedUrl,
          imageUrl: uploadedUrl,
          alt: b.alt || file.name,
          caption: b.caption || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
        }));
        updateBlock(bIdx, b => {
          const prevSrc = b.imageSrc || b.src || b.imageUrl || '';
          const rootOriginal = isEditedFromCurrent && prevSrc
            ? registerEditedImage(prevSrc, uploadedUrl, b.originalImageSrc)
            : '';
          return {
            ...b,
            src: uploadedUrl,
            imageSrc: uploadedUrl,
            imageUrl: uploadedUrl,
            originalImageSrc: rootOriginal || undefined,
            alt: b.alt || file.name,
            caption: b.caption || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
          };
        });
      } else {
        const reader = new FileReader();
        reader.onload = (e) => {
          const dataUrl = e.target?.result as string;
          if (dataUrl) {
            updateBlock(bIdx, b => ({
              ...b,
              src: dataUrl,
              imageSrc: dataUrl,
              imageUrl: dataUrl,
              alt: b.alt || file.name,
              caption: b.caption || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
            }));
            updateBlock(bIdx, b => {
              const prevSrc = b.imageSrc || b.src || b.imageUrl || '';
              const rootOriginal = isEditedFromCurrent && prevSrc
                ? registerEditedImage(prevSrc, dataUrl, b.originalImageSrc)
                : '';
              return {
                ...b,
                src: dataUrl,
                imageSrc: dataUrl,
                imageUrl: dataUrl,
                originalImageSrc: rootOriginal || undefined,
                alt: b.alt || file.name,
                caption: b.caption || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
              };
            });
          }
        };
        reader.readAsDataURL(file);
      }
    } catch (err: any) {
      console.error('Image upload error:', err);
      alert('Image upload failed: ' + (err?.message || 'Could not read file.'));
    } finally {
      setUploadingImageBlockIdx(null);
    }
  };

  const handleUploadAudioForBlock = async (bIdx: number, file: File) => {
    try {
      setUploadingAudioBlockIdx(bIdx);
      const formData = new FormData();
      formData.append('file', file);
      const headers = getAuthHeaders();
      let res: Response;
      try {
        res = await fetch(getApiUrl('/api/upload_audio'), {
          method: 'POST',
          headers,
          body: formData
        });
        if (!res.ok && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
          res = await fetch('http://127.0.0.1:8000/api/upload_audio', {
            method: 'POST',
            headers,
            body: formData
          });
        }
      } catch (networkErr) {
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
          res = await fetch('http://127.0.0.1:8000/api/upload_audio', {
            method: 'POST',
            headers,
            body: formData
          });
        } else {
          throw networkErr;
        }
      }
      const data = await res.json();
      if (data.success && data.audio_url) {
        updateBlock(bIdx, b => ({
          ...b,
          audioUrl: data.audio_url,
          audioTitle: b.audioTitle || (b.heading ? `Listen: ${b.heading}` : (b.tag ? `${b.tag} Voiceover` : 'Audio Voiceover'))
        }));
      } else {
        alert('Audio upload failed: ' + (data.error || 'Unknown error'));
      }
    } catch (err: any) {
      console.error('Audio upload error:', err);
      alert('Audio upload failed: ' + (err?.message || 'Could not connect to server.'));
    } finally {
      setUploadingAudioBlockIdx(null);
    }
  };

  const updateBlock = (blockIndex: number, updater: (b: ChapterBlock) => ChapterBlock) => {
    updateActiveChapter(ch => {
      const nextBlocks = [...ch.blocks];
      nextBlocks[blockIndex] = updater({ ...nextBlocks[blockIndex] });
      return { ...ch, blocks: nextBlocks };
    });
  };

  const removeBlock = (blockIndex: number) => {
    updateActiveChapter(ch => ({
      ...ch,
      blocks: ch.blocks.filter((_, idx) => idx !== blockIndex)
    }));
  };

  const moveBlock = (blockIndex: number, direction: 'up' | 'down') => {
    updateActiveChapter(ch => {
      const targetIndex = direction === 'up' ? blockIndex - 1 : blockIndex + 1;
      if (targetIndex < 0 || targetIndex >= ch.blocks.length) return ch;
      const copy = [...ch.blocks];
      const temp = copy[blockIndex];
      copy[blockIndex] = copy[targetIndex];
      copy[targetIndex] = temp;
      return { ...ch, blocks: copy };
    });
  };

  const duplicateBlock = (blockIndex: number) => {
    updateActiveChapter(ch => {
      const copy = [...ch.blocks];
      const cloned = JSON.parse(JSON.stringify(copy[blockIndex]));
      copy.splice(blockIndex + 1, 0, cloned);
      return { ...ch, blocks: copy };
    });
  };

  // ---------------------------------------------------------------------------
  // One-Click Inserters for Interactive Modules & Sections
  // ---------------------------------------------------------------------------
  const addBlockMCQ = () => {
    const newBlock: ChapterBlock = {
      type: 'quiz_mcq',
      id: `mcq_${Date.now()}`,
      title: 'Knowledge Check: Concept Mastery',
      questions: [
        {
          q: 'Which of the following is the key eligibility or product criteria for this account?',
          options: [
            'Option A: Primary feature or benefit matching customer need',
            'Option B: Less optimal alternative variant',
            'Option C: Unrelated deposit requirement',
            'Option D: Inapplicable service channel'
          ],
          correct: 0,
          explanation: 'Option A directly reflects the bank\'s prescribed guideline and provides maximum customer value.'
        }
      ]
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  const addBlockSorter = () => {
    const newBlock: ChapterBlock = {
      type: 'kyc_sorter',
      id: `sorter_${Date.now()}`,
      title: 'Interactive Document & Product Sorter',
      instruction: 'Classify each item below by deciding if it meets the mandatory criteria:',
      docs: [
        {
          name: 'Passport (Current, unexpired with photograph & address)',
          valid: true,
          note: 'Full Officially Valid Document (OVD) accepted for proof of identity and address.'
        },
        {
          name: 'Utility Bill (Electricity/Telephone older than 2 months)',
          valid: false,
          note: 'Utility bills are only deemed OVD for limited temporary address updates and must be under 2 months old.'
        },
        {
          name: 'Voter Identity Card issued by Election Commission',
          valid: true,
          note: 'Officially Valid Document (OVD) valid across all branch channels.'
        }
      ]
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  const addBlockBlanks = () => {
    const newBlock: ChapterBlock = {
      type: 'quiz_blanks',
      id: `blanks_${Date.now()}`,
      title: 'Fill in the Blanks Word Bank Challenge',
      wordBank: ['Current Account', 'Savings Account', 'Average Monthly Balance', 'KYC Verification', 'Cheque Book'],
      blankItems: [
        {
          prompt: 'A ________________ is ideal for businesses to handle frequent commercial debits without transaction ceilings.',
          answer: 'Current Account'
        },
        {
          prompt: 'To avoid non-maintenance penalty charges, retail customers must preserve the designated ________________.',
          answer: 'Average Monthly Balance'
        }
      ]
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  const addBlockMatch = () => {
    const newBlock: ChapterBlock = {
      type: 'quiz_match',
      id: `match_${Date.now()}`,
      title: 'Match the Product with the Right Customer Profile',
      options: ['Speciale Senior Citizen', 'Savings Max', 'Regular Current Account', 'Insta Account'],
      pairs: [
        {
          left: 'Trader requiring high daily cash deposit limits and merchant QR',
          answer: 'Regular Current Account'
        },
        {
          left: 'Salaried professional seeking free accidental death cover of ₹25 Lakhs',
          answer: 'Savings Max'
        },
        {
          left: 'Retiree wanting monthly interest payouts and doorstep banking',
          answer: 'Speciale Senior Citizen'
        }
      ]
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  const addBlockVideo = () => {
    const defaultVid = availableVideos.length > 0 ? `media/${availableVideos[0]}` : '';
    const newBlock: ChapterBlock = {
      type: 'video_placeholder',
      id: `video_${Date.now()}`,
      badge: 'ROLEPLAY DEMONSTRATION',
      duration: '3m 45s',
      title: 'Consultative Customer Account Opening Journey',
      embedUrl: defaultVid,
      watchFor: [
        'How the banker opens with a professional warm greeting and establishes rapport.',
        'Explaining the product value proposition instead of reciting account fees.',
        'Securing complete KYC documentation the first time without missing signatures.'
      ]
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  const addBlockCard = () => {
    const newBlock: ChapterBlock = {
      type: 'card',
      tag: `Section ${activeChapter.blocks.length + 1}`,
      heading: 'Product Guidelines & Sales Steps',
      body: '<p>Provide specific step-by-step guidance for branch executives and field sales teams.</p>',
      bullets: [
        'Verify customer documents against original physical copies.',
        'Cross-sell relevant debit card variants and active netbanking setup.'
      ],
      callout: {
        type: 'tip',
        text: '<strong>Pro-Tip:</strong> Always confirm mobile number seeding with OTP verification during onboarding.'
      }
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  const addBlockThink = () => {
    const newBlock: ChapterBlock = {
      type: 'think',
      title: 'Reflect & Think',
      prompt: 'Why is getting complete, verified KYC documentation right the first time critical for both customer delight and RBI compliance?',
      hint: 'First-time-right onboarding eliminates document re-collection delays, avoids customer frustration, and protects the bank against regulatory penalties.'
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  const addBlockAccordion = () => {
    const newBlock: ChapterBlock = {
      type: 'accordion',
      tag: 'Curriculum Objectives',
      heading: 'Key Learning Outcomes',
      items: [
        {
          title: 'IDENTIFY — Product Rules & Suitability',
          content: '<ul class="rich-list"><li>Pinpoint the exact savings or current account variant matching customer turnover and cash requirements.</li></ul>'
        },
        {
          title: 'EXPLAIN — Benefits & Privileges',
          content: '<ul class="rich-list"><li>Articulate airport lounge access, waiver benefits, and insurance protections cleanly.</li></ul>'
        }
      ]
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  const addBlockUrlRedirect = () => {
    const newBlock: ChapterBlock = {
      type: 'url_redirect',
      tag: 'Web Link',
      heading: 'External Resource',
      url: 'https://',
      urlText: 'Click here to visit resource'
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  const addBlockFlashcards = () => {
    const newBlock: ChapterBlock = {
      type: 'flashcards',
      id: `fc_${Date.now()}`,
      tag: 'Flip Drill',
      title: 'Interactive Flip Cards: Concept Mastery',
      instruction: 'Tap any card below to flip and reveal the key knowledge takeaway:',
      cards: [
        {
          q: 'What is the primary customer eligibility criteria for this account variant?',
          a: 'Average Monthly Balance (AMB) maintained as prescribed for Metro / Urban or Semi-Urban branches.'
        },
        {
          q: 'Which mandatory document is acceptable as an Officially Valid Document (OVD)?',
          a: 'Current unexpired Passport, Voter ID, Driving Licence, or Aadhaar letter/card with address and photo.'
        },
        {
          q: 'What are the core value benefits offered on the companion debit card?',
          a: 'Complimentary airport lounge access, personal accidental death cover, and dining discounts.'
        }
      ]
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  const addBlockBoxes = () => {
    const newBlock: ChapterBlock = {
      type: 'boxes',
      id: `boxes_${Date.now()}`,
      tag: 'Key Highlights',
      heading: 'Core Architecture Pillars & Features',
      body: '<p>Key product features and essential criteria for sales and operational excellence:</p>',
      boxGridCols: 2,
      boxes: [
        {
          title: 'Product Eligibility & Tier',
          badge: 'CRITERIA',
          badgeColor: 'gold',
          desc: 'Clear eligibility criteria matching the customer profile and financial turnover.',
          bullets: [
            'Minimum balance requirements maintained on Average Monthly basis',
            'Instant digital onboarding via mobile biometric or OTP'
          ],
          highlight: true
        },
        {
          title: 'Value Privileges & Waivers',
          badge: 'BENEFITS',
          badgeColor: 'green',
          desc: 'Customer perks that boost engagement and product adoption.',
          bullets: [
            'Complimentary airport lounge access and fuel surcharge waivers',
            'Comprehensive insurance protection and zero liability cover'
          ],
          green: true
        }
      ]
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  const addBlockCollapsibleBoxes = () => {
    const newBlock: ChapterBlock = {
      type: 'collapsible_boxes',
      id: `coll_${Date.now()}`,
      tag: 'Explore & Learn',
      heading: 'Frequently Asked Questions & Detailed Steps',
      body: '<p>Click any drop-down section below to reveal specific details and conditions:</p>',
      collapsibles: [
        {
          title: '1. What are the key account opening documents needed?',
          badge: 'STEP 1',
          badgeColor: 'blue',
          content: '<p>Branches require valid identity and address proof as per RBI master directions.</p>',
          bullets: [
            'Officially Valid Document (Passport, Driving License, Voter ID, Aadhaar)',
            'Recent passport size photograph and PAN or Form 60'
          ],
          isOpen: true
        },
        {
          title: '2. How does the customer activate digital banking services?',
          badge: 'STEP 2',
          badgeColor: 'green',
          content: '<p>Customers can register via mobile app or web portal in under 3 minutes.</p>',
          bullets: [
            'Debit card authentication with SMS OTP verification',
            'Immediate activation of UPI, NEFT, and IMPS transaction channels'
          ],
          isOpen: false
        }
      ]
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  const addBlockImage = () => {
    const newBlock: ChapterBlock = {
      type: 'image',
      id: `img_${Date.now()}`,
      tag: 'Visual Diagram',
      heading: 'Process & Architecture Diagram',
      src: '',
      alt: 'Process workflow diagram',
      caption: ''
    };
    updateActiveChapter(ch => ({ ...ch, blocks: [...ch.blocks, newBlock] }));
  };

  // ---------------------------------------------------------------------------
  // Sync to Preview Action
  // ---------------------------------------------------------------------------
  const handleSaveAndSync = async () => {
    if (onSyncPreview) {
      await onSyncPreview(safeIndex);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    }
  };

  // ---------------------------------------------------------------------------
  // Filtered Chapters for Navigation
  // ---------------------------------------------------------------------------
  const filteredChapters = chapters.filter(c => {
    if (activeFilter === 'quiz') {
      return c.blocks.some(b => ['quiz_mcq', 'kyc_sorter', 'quiz_blanks', 'quiz_match'].includes(b.type));
    }
    if (activeFilter === 'video') {
      return c.blocks.some(b => b.type === 'video_placeholder');
    }
    if (activeFilter === 'card') {
      return c.blocks.some(b => b.type === 'card');
    }
    return true;
  });

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-4rem)] overflow-hidden bg-slate-50 text-slate-900">
      {/* ===================================================================== */}
      {/* LEFT SIDEBAR: Slide / Chapter Outline */}
      {/* ===================================================================== */}
      <div className="w-full lg:w-84 border-r border-slate-200 bg-white flex flex-col h-auto lg:h-full shrink-0">
        {/* Top Header */}
        <div className="p-3.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-blue-600" />
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Course Outline
              </h3>
              <p className="text-[11px] text-slate-600">
                {chapters.length} Topics · {chapters.reduce((acc, c) => acc + c.blocks.length, 0)} Blocks
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleAddChapter(false)}
              className="flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-blue-500 transition-colors shadow-sm"
              title="Add a standard content chapter"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Slide</span>
            </button>
            <button
              onClick={() => handleAddChapter(true)}
              className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 transition-colors shadow-sm"
              title="Add a dedicated URL / Web Link slide"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>+ URL Slide</span>
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-200 bg-slate-50 text-[11px]">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-2 py-0.5 rounded-md font-semibold transition-colors ${activeFilter === 'all' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'}`}
          >
            All ({chapters.length})
          </button>
          <button
            onClick={() => setActiveFilter('quiz')}
            className={`px-2 py-0.5 rounded-md font-semibold transition-colors ${activeFilter === 'quiz' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'}`}
          >
            Quizzes
          </button>
          <button
            onClick={() => setActiveFilter('video')}
            className={`px-2 py-0.5 rounded-md font-semibold transition-colors ${activeFilter === 'video' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'}`}
          >
            Videos
          </button>
        </div>

        {/* Chapters Scroll List */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
          {filteredChapters.map((c, originalIdx) => {
            const actualIdx = chapters.indexOf(c);
            const isSelected = actualIdx === safeIndex;

            const mcqCount = c.blocks.filter(b => b.type === 'quiz_mcq').length;
            const sorterCount = c.blocks.filter(b => b.type === 'kyc_sorter').length;
            const blanksCount = c.blocks.filter(b => b.type === 'quiz_blanks').length;
            const matchCount = c.blocks.filter(b => b.type === 'quiz_match').length;
            const videoCount = c.blocks.filter(b => b.type === 'video_placeholder').length;
            const thinkCount = c.blocks.filter(b => b.type === 'think').length;
            const flashcardCount = c.blocks.filter(b => b.type === 'flashcards').length;
            const boxesCount = c.blocks.filter(b => b.type === 'boxes').length;
            const dropdownCount = c.blocks.filter(b => b.type === 'collapsible_boxes').length;
            const imageCount = c.blocks.filter(b => b.type === 'image' || !!(b.imageSrc || b.src || b.imageUrl)).length;
            const audioCount = c.blocks.filter(b => !!b.audioUrl).length;

            return (
              <div
                key={c.id || actualIdx}
                onClick={() => setSelectedChapterIndex(actualIdx)}
                className={`group relative rounded-xl border p-3 transition-all cursor-pointer ${isSelected
                  ? 'border-blue-500 bg-blue-50 text-slate-900 shadow-md ring-1 ring-blue-500/30'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                  }`}
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-5 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[10px] font-extrabold text-blue-600 border border-slate-300">
                      {c.num || String(actualIdx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-xs font-bold truncate block">
                      {c.shortTitle || c.title || `Chapter ${actualIdx + 1}`}
                    </span>
                  </div>

                  {/* Move, Copy & Delete buttons */}
                  <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleMoveChapter(actualIdx, 'up'); }}
                      disabled={actualIdx === 0}
                      title="Move Up"
                      className="p-1 rounded text-slate-600 hover:text-slate-900 disabled:opacity-20"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleMoveChapter(actualIdx, 'down'); }}
                      disabled={actualIdx === chapters.length - 1}
                      title="Move Down"
                      className="p-1 rounded text-slate-600 hover:text-slate-900 disabled:opacity-20"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDuplicateChapter(actualIdx); }}
                      title="Duplicate Chapter"
                      className="p-1 rounded text-slate-600 hover:text-slate-900"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteChapter(actualIdx); }}
                      title="Delete Chapter"
                      className="p-1 rounded text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Subtitle preview */}
                <p className="mt-1 text-[11px] text-slate-600 line-clamp-1">
                  {c.title}
                </p>

                {/* Badges for Interactive Content */}
                <div className="mt-2 flex flex-wrap items-center gap-1">
                  {mcqCount > 0 && (
                    <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[9px] font-bold text-purple-800 border border-purple-200">
                      {mcqCount} MCQ
                    </span>
                  )}
                  {sorterCount > 0 && (
                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 border border-emerald-200">
                      {sorterCount} Sorter
                    </span>
                  )}
                  {blanksCount > 0 && (
                    <span className="rounded bg-cyan-100 px-1.5 py-0.5 text-[9px] font-bold text-cyan-800 border border-cyan-200">
                      Word Bank
                    </span>
                  )}
                  {matchCount > 0 && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800 border border-amber-200">
                      Match
                    </span>
                  )}
                  {videoCount > 0 && (
                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold text-rose-800 border border-rose-200">
                      {videoCount} Video
                    </span>
                  )}
                  {thinkCount > 0 && (
                    <span className="rounded bg-yellow-100 px-1.5 py-0.5 text-[9px] font-bold text-yellow-800 border border-yellow-200">
                      Reflect
                    </span>
                  )}
                  {flashcardCount > 0 && (
                    <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[9px] font-bold text-indigo-800 border border-indigo-200">
                      Flip Cards
                    </span>
                  )}
                  {boxesCount > 0 && (
                    <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[9px] font-bold text-sky-800 border border-sky-200">
                      Boxes
                    </span>
                  )}
                  {dropdownCount > 0 && (
                    <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[9px] font-bold text-teal-800 border border-teal-200">
                      Drop Downs
                    </span>
                  )}
                  {imageCount > 0 && (
                    <span className="rounded bg-pink-100 px-1.5 py-0.5 text-[9px] font-bold text-pink-800 border border-pink-200 flex items-center gap-0.5">
                      <ImageIcon className="h-2.5 w-2.5" />
                      Images
                    </span>
                  )}
                  {audioCount > 0 && (
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[9px] font-bold text-blue-700 border border-blue-200 flex items-center gap-0.5">
                      <Volume2 className="h-2.5 w-2.5" />
                      {audioCount} Audio
                    </span>
                  )}
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-600">
                    {c.blocks.length} Blocks
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* RIGHT MAIN WORKSPACE: Slide & Interactive Editor */}
      {/* ===================================================================== */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* Top Sticky Action Bar */}
          <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2.5 p-3.5 rounded-2xl border border-slate-300 bg-white/95 backdrop-blur-md shadow-lg">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-100 border border-blue-200 text-blue-600 text-xs font-black">
                {activeChapter.num || String(safeIndex + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold text-blue-600 tracking-wider">
                    Editing Topic {safeIndex + 1} of {chapters.length}
                  </span>
                  {pendingChangesCount > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                      {pendingChangesCount} {pendingChangesCount === 1 ? 'change' : 'changes'} since sync
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      ✓ Synced
                    </span>
                  )}
                </div>
                <span className="text-xs font-bold text-slate-900 truncate block">
                  {activeChapter.shortTitle || activeChapter.title}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {pendingChangesCount > 0 && (
                <>
                  {onUndo && (
                    <button
                      type="button"
                      onClick={onUndo}
                      disabled={!canUndo || isSyncing}
                      className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 transition-colors"
                      title={`Undo last change (${pendingChangesCount} unsynced)`}
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      <span>Undo</span>
                    </button>
                  )}

                  {onDiscardChanges && (
                    <button
                      type="button"
                      onClick={() => {
                        if (pendingChangesCount === 1 || confirm(`Discard all ${pendingChangesCount} unsynced changes and revert to the last synced state?`)) {
                          onDiscardChanges();
                        }
                      }}
                      disabled={isSyncing}
                      className="flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 hover:border-red-300 disabled:opacity-40 transition-colors"
                      title="Discard all changes since the last sync"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Discard All ({pendingChangesCount})</span>
                    </button>
                  )}
                </>
              )}

              <button
                onClick={() => onPreviewSlide(safeIndex)}
                className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200 hover:text-slate-900 transition-colors"
                title="Jump to the interactive player preview for this chapter"
              >
                <span>Jump to Preview</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>

              <button
                onClick={handleSaveAndSync}
                disabled={isSyncing}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-1.5 text-xs font-bold text-white shadow-md hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 transition-all"
              >
                {isSyncing ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Syncing...</span>
                  </>
                ) : saveSuccess ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-200" />
                    <span className="text-white">Synced ✓</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    <span>Save &amp; Sync to Preview</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Chapter Metadata Card */}
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                Module Settings &amp; Hierarchy
              </span>
              <span className="text-[11px] text-slate-600 font-mono">
                ID: {activeChapter.id}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Topic Code / Num
                </label>
                <input
                  type="text"
                  value={activeChapter.num || ''}
                  onChange={(e) => updateActiveChapter(c => ({ ...c, num: e.target.value }))}
                  placeholder="e.g. M1, 00, M2"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Navigation Short Title (Shows in Top Bar &amp; Drawer)
                </label>
                <input
                  type="text"
                  value={activeChapter.shortTitle || ''}
                  onChange={(e) => updateActiveChapter(c => ({ ...c, shortTitle: e.target.value }))}
                  placeholder="e.g. Importance of CASA"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Full Slide / Topic Headline
              </label>
              <input
                type="text"
                value={activeChapter.title || ''}
                onChange={(e) => updateActiveChapter(c => ({ ...c, title: e.target.value }))}
                placeholder="e.g. Module 1: Importance of CASA: Why deposits matter"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Subtitle / Learning Essence
              </label>
              <textarea
                rows={2}
                value={activeChapter.subtitle || ''}
                onChange={(e) => updateActiveChapter(c => ({ ...c, subtitle: e.target.value }))}
                placeholder="Key concept essence or bullet points separated by bullets (•)..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Quick-Add Tray: Interactive Learning Modules & Visual Layouts */}
          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/70 via-white to-emerald-50/60 p-5 shadow-sm space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Course Architecture Modules (Flip Cards · Boxes · Drop Downs · Images)
                  </h4>
                </div>
                <span className="text-[10px] text-indigo-800 font-semibold bg-indigo-100 px-2 py-0.5 rounded-full border border-indigo-200">
                  1-Click Add
                </span>
              </div>

              {/* 4 Requested Primary Architecture Inserters */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  onClick={addBlockFlashcards}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 hover:border-indigo-400 text-indigo-800 transition-all text-center group shadow-sm"
                  title="Add interactive flip cards with question front and takeaway back"
                >
                  <RotateCw className="h-5 w-5 mb-1 text-indigo-600 group-hover:rotate-180 transition-transform duration-500" />
                  <span className="text-xs font-bold">+ Flip the Cards</span>
                  <span className="text-[10px] text-indigo-700">3D Interactive Flip</span>
                </button>

                <button
                  onClick={addBlockBoxes}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 hover:border-sky-400 text-sky-800 transition-all text-center group shadow-sm"
                  title="Add feature & criteria boxes grid"
                >
                  <LayoutGrid className="h-5 w-5 mb-1 text-sky-600 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold">+ Boxes</span>
                  <span className="text-[10px] text-sky-700">Feature Boxes Grid</span>
                </button>

                <button
                  onClick={addBlockCollapsibleBoxes}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 hover:border-teal-400 text-teal-800 transition-all text-center group shadow-sm"
                  title="Add collapsible drop down sections"
                >
                  <ChevronDown className="h-5 w-5 mb-1 text-teal-600 group-hover:translate-y-0.5 transition-transform" />
                  <span className="text-xs font-bold">+ Drop Downs</span>
                  <span className="text-[10px] text-teal-700">Expandable Accordion</span>
                </button>

                <button
                  onClick={addBlockImage}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-pink-200 bg-pink-50 hover:bg-pink-100 hover:border-pink-400 text-pink-800 transition-all text-center group shadow-sm"
                  title="Add an image section or visual diagram"
                >
                  <ImageIcon className="h-5 w-5 mb-1 text-pink-600 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold">+ Add Images</span>
                  <span className="text-[10px] text-pink-700">Upload &amp; Place Visual</span>
                </button>
              </div>
            </div>

            {/* Scored Drills & Checks */}
            <div className="pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Interactive Knowledge Checks:
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  onClick={addBlockMCQ}
                  className="flex items-center gap-2 p-2 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 transition-colors text-xs font-bold"
                >
                  <HelpCircle className="h-4 w-4 text-purple-600 shrink-0" />
                  <span>+ MCQ Quiz</span>
                </button>

                <button
                  onClick={addBlockSorter}
                  className="flex items-center gap-2 p-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors text-xs font-bold"
                >
                  <Sliders className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>+ Drag &amp; Drop</span>
                </button>

                <button
                  onClick={addBlockBlanks}
                  className="flex items-center gap-2 p-2 rounded-lg border border-cyan-200 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 transition-colors text-xs font-bold"
                >
                  <CheckCircle2 className="h-4 w-4 text-cyan-600 shrink-0" />
                  <span>+ Word Bank</span>
                </button>

                <button
                  onClick={addBlockMatch}
                  className="flex items-center gap-2 p-2 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 transition-colors text-xs font-bold"
                >
                  <Layers className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>+ Match Pairs</span>
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-600">Add Extras:</span>
              <button
                onClick={addBlockVideo}
                className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 transition-colors flex items-center gap-1"
              >
                <Video className="h-3 w-3" />
                <span>+ Roleplay Video Slot</span>
              </button>
              <button
                onClick={addBlockThink}
                className="rounded-lg bg-yellow-50 border border-yellow-200 px-2.5 py-1 text-[11px] font-semibold text-yellow-800 hover:bg-yellow-100 transition-colors flex items-center gap-1"
              >
                <Sparkles className="h-3 w-3" />
                <span>+ Reflect &amp; Think</span>
              </button>
              <button
                onClick={addBlockCard}
                className="rounded-lg bg-slate-100 border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 transition-colors flex items-center gap-1"
              >
                <FileText className="h-3 w-3" />
                <span>+ Content Section</span>
              </button>
              <button
                onClick={addBlockUrlRedirect}
                className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors flex items-center gap-1"
                title="Add a full-card URL redirect link"
              >
                <ExternalLink className="h-3 w-3 text-emerald-600" />
                <span>+ URL Link</span>
              </button>
            </div>
          </div>

          {/* Chapter Content Blocks List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Slide Sections &amp; Interactive Blocks ({activeChapter.blocks.length})
              </h4>
              <button
                onClick={addBlockCard}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors flex items-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Section</span>
              </button>
            </div>

            {activeChapter.blocks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-slate-500">
                <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm font-semibold">No blocks yet in this chapter.</p>
                <p className="text-xs mt-1">Use the buttons above to insert content cards, quizzes, drag &amp; drop, or video slots.</p>
              </div>
            ) : (
              activeChapter.blocks.map((block, bIdx) => (
                <div
                  key={block.id || bIdx}
                  className={`rounded-2xl border p-5 shadow-sm transition-all ${block.type === 'quiz_mcq'
                    ? 'border-purple-200 bg-white border-l-4 border-l-purple-500'
                    : block.type === 'kyc_sorter'
                      ? 'border-emerald-200 bg-white border-l-4 border-l-emerald-500'
                      : block.type === 'quiz_blanks'
                        ? 'border-cyan-200 bg-white border-l-4 border-l-cyan-500'
                        : block.type === 'quiz_match'
                          ? 'border-amber-200 bg-white border-l-4 border-l-amber-500'
                          : block.type === 'video_placeholder'
                            ? 'border-rose-200 bg-white border-l-4 border-l-rose-500'
                            : block.type === 'think'
                              ? 'border-yellow-200 bg-white border-l-4 border-l-yellow-500'
                              : block.type === 'url_redirect'
                                ? 'border-emerald-200 bg-white border-l-4 border-l-emerald-500'
                                : block.type === 'flashcards'
                                  ? 'border-indigo-200 bg-white border-l-4 border-l-indigo-500'
                                  : block.type === 'boxes'
                                    ? 'border-sky-200 bg-white border-l-4 border-l-sky-500'
                                    : block.type === 'collapsible_boxes'
                                      ? 'border-teal-200 bg-white border-l-4 border-l-teal-500'
                                      : block.type === 'image'
                                        ? 'border-pink-200 bg-white border-l-4 border-l-pink-500'
                                        : 'border-slate-200 bg-white border-l-4 border-l-blue-500'
                    }`}
                >
                  {/* Block Header Toolbar */}
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${block.type === 'quiz_mcq' ? 'bg-purple-100 text-purple-800 border border-purple-200' :
                        block.type === 'kyc_sorter' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                          block.type === 'quiz_blanks' ? 'bg-cyan-100 text-cyan-800 border border-cyan-200' :
                            block.type === 'quiz_match' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                              block.type === 'video_placeholder' ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                                block.type === 'think' ? 'bg-yellow-100 text-yellow-800 border border-yellow-200' :
                                  block.type === 'url_redirect' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                                    block.type === 'flashcards' ? 'bg-indigo-100 text-indigo-800 border border-indigo-200' :
                                      block.type === 'boxes' ? 'bg-sky-100 text-sky-800 border border-sky-200' :
                                        block.type === 'collapsible_boxes' ? 'bg-teal-100 text-teal-800 border border-teal-200' :
                                          block.type === 'image' ? 'bg-pink-100 text-pink-800 border border-pink-200' :
                                            'bg-blue-100 text-blue-700 border border-blue-200'
                        }`}>
                        {block.type === 'url_redirect' ? 'URL REDIRECT' : block.type === 'flashcards' ? 'FLIP CARDS' : block.type === 'collapsible_boxes' ? 'DROP DOWNS' : block.type === 'boxes' ? 'BOXES GRID' : block.type.replace('_', ' ')}
                      </span>
                      {block.tag && (
                        <span className="text-[10px] text-slate-600 font-semibold bg-slate-100 px-2 py-0.5 rounded-md">
                          {block.tag}
                        </span>
                      )}
                      {(block.imageSrc || block.src || block.imageUrl) && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-pink-800 bg-pink-100 border border-pink-200 px-2 py-0.5 rounded-md" title={`Image attached: ${block.imageSrc || block.src || block.imageUrl}`}>
                          <ImageIcon className="h-3 w-3" />
                          <span>Image Placed</span>
                        </span>
                      )}
                      {block.audioUrl && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md" title={`Audio: ${block.audioUrl}`}>
                          <Volume2 className="h-3 w-3" />
                          <span>Audio Attached</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => moveBlock(bIdx, 'up')}
                        disabled={bIdx === 0}
                        title="Move Up"
                        className="p-1 rounded text-slate-600 hover:text-slate-900 disabled:opacity-20"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => moveBlock(bIdx, 'down')}
                        disabled={bIdx === activeChapter.blocks.length - 1}
                        title="Move Down"
                        className="p-1 rounded text-slate-600 hover:text-slate-900 disabled:opacity-20"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => duplicateBlock(bIdx)}
                        title="Duplicate Section"
                        className="p-1 rounded text-slate-600 hover:text-slate-900"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => removeBlock(bIdx)}
                        title="Delete Block"
                        className="p-1 rounded text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* ------------------------------------------------------------- */}
                  {/* MCQ QUIZ BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'quiz_mcq' && (
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-semibold text-purple-800 block mb-1">
                          Quiz Title
                        </label>
                        <input
                          type="text"
                          value={block.title || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, title: e.target.value }))}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-purple-500 focus:outline-none"
                        />
                      </div>

                      {(block.questions || []).map((qItem, qIdx) => (
                        <div key={qIdx} className="rounded-xl border border-slate-300 bg-white p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-purple-600">
                              Question {qIdx + 1}
                            </span>
                            {block.questions && block.questions.length > 1 && (
                              <button
                                onClick={() => {
                                  const updatedQuestions = block.questions?.filter((_, idx) => idx !== qIdx);
                                  updateBlock(bIdx, b => ({ ...b, questions: updatedQuestions }));
                                }}
                                className="text-[10px] text-red-600 hover:underline"
                              >
                                Remove Question
                              </button>
                            )}
                          </div>

                          <input
                            type="text"
                            value={qItem.q}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateBlock(bIdx, b => {
                                const qCopy = [...(b.questions || [])];
                                qCopy[qIdx] = { ...qCopy[qIdx], q: val };
                                return { ...b, questions: qCopy };
                              });
                            }}
                            placeholder="Enter question prompt..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-purple-500 focus:outline-none"
                          />

                          <div className="space-y-2">
                            <label className="text-[11px] font-semibold text-slate-600 block">
                              Options (Click radio button to mark correct answer):
                            </label>
                            {qItem.options.map((opt, oIdx) => (
                              <div key={oIdx} className="flex items-center gap-2">
                                <input
                                  type="radio"
                                  name={`correct_${bIdx}_${qIdx}`}
                                  checked={qItem.correct === oIdx}
                                  onChange={() => {
                                    updateBlock(bIdx, b => {
                                      const qCopy = [...(b.questions || [])];
                                      qCopy[qIdx] = { ...qCopy[qIdx], correct: oIdx };
                                      return { ...b, questions: qCopy };
                                    });
                                  }}
                                  className="accent-purple-500 h-4 w-4 shrink-0 cursor-pointer"
                                  title="Mark as correct answer"
                                />
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateBlock(bIdx, b => {
                                      const qCopy = [...(b.questions || [])];
                                      const opts = [...qCopy[qIdx].options];
                                      opts[oIdx] = val;
                                      qCopy[qIdx] = { ...qCopy[qIdx], options: opts };
                                      return { ...b, questions: qCopy };
                                    });
                                  }}
                                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-purple-500 focus:outline-none"
                                />
                                {qItem.options.length > 2 && (
                                  <button
                                    onClick={() => {
                                      updateBlock(bIdx, b => {
                                        const qCopy = [...(b.questions || [])];
                                        const opts = qCopy[qIdx].options.filter((_, idx) => idx !== oIdx);
                                        const newCorrect = qCopy[qIdx].correct >= opts.length ? 0 : qCopy[qIdx].correct;
                                        qCopy[qIdx] = { ...qCopy[qIdx], options: opts, correct: newCorrect };
                                        return { ...b, questions: qCopy };
                                      });
                                    }}
                                    className="p-1 text-slate-500 hover:text-red-600"
                                  >
                                    ✕
                                  </button>
                                )}
                              </div>
                            ))}

                            <button
                              onClick={() => {
                                updateBlock(bIdx, b => {
                                  const qCopy = [...(b.questions || [])];
                                  const opts = [...qCopy[qIdx].options, `New option ${qCopy[qIdx].options.length + 1}`];
                                  qCopy[qIdx] = { ...qCopy[qIdx], options: opts };
                                  return { ...b, questions: qCopy };
                                });
                              }}
                              className="text-[11px] font-semibold text-purple-600 hover:underline pt-1"
                            >
                              + Add Option
                            </button>
                          </div>

                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                              Explanation / Mentor Feedback
                            </label>
                            <textarea
                              rows={2}
                              value={qItem.explanation}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateBlock(bIdx, b => {
                                  const qCopy = [...(b.questions || [])];
                                  qCopy[qIdx] = { ...qCopy[qIdx], explanation: val };
                                  return { ...b, questions: qCopy };
                                });
                              }}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-purple-500 focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}

                      <button
                        onClick={() => {
                          const newQ: MCQQuestionItem = {
                            q: 'Additional concept knowledge check question:',
                            options: ['Option 1 (Correct)', 'Option 2', 'Option 3', 'Option 4'],
                            correct: 0,
                            explanation: 'Correct according to standard banking policy.'
                          };
                          updateBlock(bIdx, b => ({
                            ...b,
                            questions: [...(b.questions || []), newQ]
                          }));
                        }}
                        className="text-xs font-bold text-purple-600 hover:text-purple-800 flex items-center gap-1"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Add Another Question</span>
                      </button>
                    </div>
                  )}


                  {/* ------------------------------------------------------------- */}
                  {/* KYC SORTER / DRAG & DROP BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'kyc_sorter' && (
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-semibold text-emerald-700 block mb-1">
                          Activity Title
                        </label>
                        <input
                          type="text"
                          value={block.title || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, title: e.target.value }))}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Learner Instruction
                        </label>
                        <input
                          type="text"
                          value={block.instruction || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, instruction: e.target.value }))}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-2.5">
                        <label className="text-xs font-semibold text-slate-600 block">
                          Draggable Items / Documents to Classify:
                        </label>
                        {(block.docs || []).map((doc, dIdx) => (
                          <div key={dIdx} className="rounded-xl border border-slate-300 bg-white p-3 space-y-2">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={doc.name}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateBlock(bIdx, b => {
                                    const dCopy = [...(b.docs || [])];
                                    dCopy[dIdx] = { ...dCopy[dIdx], name: val };
                                    return { ...b, docs: dCopy };
                                  });
                                }}
                                placeholder="Document / concept name..."
                                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                              />

                              {/* Toggle: Valid / Meets Criteria vs Invalid */}
                              <button
                                type="button"
                                onClick={() => {
                                  updateBlock(bIdx, b => {
                                    const dCopy = [...(b.docs || [])];
                                    dCopy[dIdx] = { ...dCopy[dIdx], valid: !dCopy[dIdx].valid };
                                    return { ...b, docs: dCopy };
                                  });
                                }}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors shrink-0 ${doc.valid
                                  ? 'bg-emerald-600/20 border-emerald-500 text-emerald-700'
                                  : 'bg-red-50 border-red-500 text-red-700'
                                  }`}
                              >
                                {doc.valid ? '✓ Valid / In Bucket' : '✕ Not Valid / Excluded'}
                              </button>

                              <button
                                onClick={() => {
                                  updateBlock(bIdx, b => ({
                                    ...b,
                                    docs: (b.docs || []).filter((_, idx) => idx !== dIdx)
                                  }));
                                }}
                                className="p-1 text-slate-500 hover:text-red-600"
                              >
                                ✕
                              </button>
                            </div>

                            <input
                              type="text"
                              value={doc.note}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateBlock(bIdx, b => {
                                  const dCopy = [...(b.docs || [])];
                                  dCopy[dIdx] = { ...dCopy[dIdx], note: val };
                                  return { ...b, docs: dCopy };
                                });
                              }}
                              placeholder="Feedback note shown when learner classifies this item..."
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1 text-[11px] text-slate-600 focus:border-emerald-500 focus:outline-none"
                            />
                          </div>
                        ))}

                        <button
                          onClick={() => {
                            const newDoc: KYCSorterDoc = {
                              name: 'Aadhaar Card (Offline XML / Masked e-KYC)',
                              valid: true,
                              note: 'Officially Valid Document (OVD) accepted as valid proof of identity and address.'
                            };
                            updateBlock(bIdx, b => ({
                              ...b,
                              docs: [...(b.docs || []), newDoc]
                            }));
                          }}
                          className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Add Item to Classify</span>
                        </button>
                      </div>
                    </div>
                  )}


                  {/* ------------------------------------------------------------- */}
                  {/* WORD BANK / FILL IN THE BLANKS BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'quiz_blanks' && (
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-semibold text-cyan-800 block mb-1">
                          Activity Title
                        </label>
                        <input
                          type="text"
                          value={block.title || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, title: e.target.value }))}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-cyan-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Word Bank Chips (Comma separated):
                        </label>
                        <input
                          type="text"
                          value={(block.wordBank || []).join(', ')}
                          onChange={(e) => {
                            const words = e.target.value.split(',').map(w => w.trim()).filter(Boolean);
                            updateBlock(bIdx, b => ({ ...b, wordBank: words }));
                          }}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-cyan-500 focus:outline-none font-mono"
                        />
                      </div>

                      <div className="space-y-2.5">
                        <label className="text-xs font-semibold text-slate-600 block">
                          Blank Sentences (Enter prompt and correct answer from word bank):
                        </label>
                        {(block.blankItems || []).map((item, itIdx) => (
                          <div key={itIdx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 rounded-xl border border-slate-300 bg-white">
                            <input
                              type="text"
                              value={item.prompt}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateBlock(bIdx, b => {
                                  const copy = [...(b.blankItems || [])];
                                  copy[itIdx] = { ...copy[itIdx], prompt: val };
                                  return { ...b, blankItems: copy };
                                });
                              }}
                              placeholder="Sentence with blank (e.g. A _____ is needed...)"
                              className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-cyan-500 focus:outline-none"
                            />
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={item.answer}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateBlock(bIdx, b => {
                                    const copy = [...(b.blankItems || [])];
                                    copy[itIdx] = { ...copy[itIdx], answer: val };
                                    return { ...b, blankItems: copy };
                                  });
                                }}
                                placeholder="Correct Word"
                                className="flex-1 rounded-lg border border-cyan-200 bg-white px-3 py-1.5 text-xs text-cyan-800 font-bold focus:border-cyan-500 focus:outline-none"
                              />
                              <button
                                onClick={() => {
                                  updateBlock(bIdx, b => ({
                                    ...b,
                                    blankItems: (b.blankItems || []).filter((_, idx) => idx !== itIdx)
                                  }));
                                }}
                                className="p-1 text-slate-500 hover:text-red-600"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        ))}

                        <button
                          onClick={() => {
                            const newBlank: BlanksItem = {
                              prompt: 'The account holder must maintain the required ________________ balance.',
                              answer: 'Average Monthly Balance'
                            };
                            updateBlock(bIdx, b => ({
                              ...b,
                              blankItems: [...(b.blankItems || []), newBlank]
                            }));
                          }}
                          className="text-xs font-bold text-cyan-600 hover:text-cyan-800 flex items-center gap-1"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Add Blank Prompt</span>
                        </button>
                      </div>
                    </div>
                  )}


                  {/* ------------------------------------------------------------- */}
                  {/* MATCH THE PAIRS BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'quiz_match' && (
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-semibold text-amber-800 block mb-1">
                          Activity Title
                        </label>
                        <input
                          type="text"
                          value={block.title || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, title: e.target.value }))}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-2.5">
                        <label className="text-xs font-semibold text-slate-600 block">
                          Matching Pairs (Left Item &rarr; Target Right Answer):
                        </label>
                        {(block.pairs || []).map((pair, pIdx) => (
                          <div key={pIdx} className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-xl border border-slate-300 bg-white">
                            <input
                              type="text"
                              value={pair.left}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateBlock(bIdx, b => {
                                  const copy = [...(b.pairs || [])];
                                  copy[pIdx] = { ...copy[pIdx], left: val };
                                  return { ...b, pairs: copy };
                                });
                              }}
                              placeholder="Left statement / customer need..."
                              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                            />
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={pair.answer}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateBlock(bIdx, b => {
                                    const copy = [...(b.pairs || [])];
                                    copy[pIdx] = { ...copy[pIdx], answer: val };
                                    return { ...b, pairs: copy };
                                  });
                                }}
                                placeholder="Target matching product / solution..."
                                className="flex-1 rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs text-amber-800 font-bold focus:border-amber-500 focus:outline-none"
                              />
                              <button
                                onClick={() => {
                                  updateBlock(bIdx, b => ({
                                    ...b,
                                    pairs: (b.pairs || []).filter((_, idx) => idx !== pIdx)
                                  }));
                                }}
                                className="p-1 text-slate-500 hover:text-red-600"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        ))}

                        <button
                          onClick={() => {
                            const newPair: MatchPairItem = {
                              left: 'Senior citizen looking for higher FD return',
                              answer: 'Senior Citizen Savings Account'
                            };
                            updateBlock(bIdx, b => ({
                              ...b,
                              pairs: [...(b.pairs || []), newPair]
                            }));
                          }}
                          className="text-xs font-bold text-amber-600 hover:text-amber-800 flex items-center gap-1"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Add Matching Pair</span>
                        </button>
                      </div>
                    </div>
                  )}


                  {/* ------------------------------------------------------------- */}
                  {/* VIDEO EMBED SLOT BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'video_placeholder' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="text-xs font-semibold text-rose-800 block mb-1">
                            Video Title
                          </label>
                          <input
                            type="text"
                            value={block.title || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, title: e.target.value }))}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-rose-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Badge / Duration
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={block.badge || 'ROLEPLAY VIDEO'}
                              onChange={(e) => updateBlock(bIdx, b => ({ ...b, badge: e.target.value }))}
                              className="w-1/2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                            />
                            <input
                              type="text"
                              value={block.duration || '3m 15s'}
                              onChange={(e) => updateBlock(bIdx, b => ({ ...b, duration: e.target.value }))}
                              className="w-1/2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Embedded Video Live Player Preview */}
                      {block.embedUrl ? (
                        <div className="rounded-xl overflow-hidden bg-black/90 border border-slate-200 shadow-md">
                          {/\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(block.embedUrl) || block.embedUrl.startsWith('media/') ? (
                            <video
                              src={block.embedUrl.startsWith('http') || block.embedUrl.startsWith('/') ? block.embedUrl : `/${block.embedUrl}`}
                              controls
                              playsInline
                              preload="metadata"
                              className="w-full max-h-60 object-contain mx-auto"
                            />
                          ) : (
                            <iframe
                              src={block.embedUrl}
                              className="w-full h-52 border-0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          )}
                          <div className="flex items-center justify-between px-3 py-1.5 bg-white border-t border-slate-200 text-[11px] text-slate-700">
                            <span className="flex items-center gap-1 font-mono text-emerald-600 truncate max-w-[280px]">
                              <CheckCircle2 className="h-3 w-3 shrink-0" />
                              <span className="truncate">{block.embedUrl}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => updateBlock(bIdx, b => ({ ...b, embedUrl: '' }))}
                              className="text-slate-600 hover:text-rose-600 transition-colors font-medium text-[11px] shrink-0 ml-2"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-rose-200 bg-rose-50 p-4 text-center">
                          <Video className="h-6 w-6 text-rose-600 mx-auto mb-1.5 opacity-80" />
                          <p className="text-xs font-semibold text-rose-800">No Video Attached Yet</p>
                          <p className="text-[10px] text-slate-600 mt-0.5">Upload an MP4 walkthrough below or select an extracted video</p>
                        </div>
                      )}

                      {/* Video Upload and Selector Toolbar */}
                      <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-xs font-semibold text-rose-800">
                            Attach or Upload Video (.mp4, .webm, .mov)
                          </label>
                          <div className="flex items-center gap-1 flex-wrap">
                            {availableVideos.length > 0 && (
                              <>
                                <span className="text-[10px] text-slate-600">Available Videos:</span>
                                {availableVideos.map((vidName) => (
                                  <button
                                    key={vidName}
                                    type="button"
                                    onClick={() => updateBlock(bIdx, b => ({ ...b, embedUrl: `media/${vidName}` }))}
                                    className={`text-[10px] px-2 py-0.5 rounded font-mono transition-colors ${block.embedUrl === `media/${vidName}` || block.embedUrl === vidName
                                      ? 'bg-rose-600 text-white font-bold'
                                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                      }`}
                                  >
                                    {vidName}
                                  </button>
                                ))}
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <label className={`cursor-pointer inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${uploadingVideoBlockIdx === bIdx
                            ? 'bg-rose-100 text-rose-800 border border-rose-200 cursor-wait'
                            : 'bg-gradient-to-r from-rose-600 to-pink-600 text-white hover:from-rose-500 hover:to-pink-500 shadow-md shadow-rose-500/20'
                            }`}>
                            <Upload className="h-3.5 w-3.5" />
                            <span>{uploadingVideoBlockIdx === bIdx ? 'Uploading Video...' : 'Upload Video File'}</span>
                            <input
                              type="file"
                              accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.ogg,.mov,.m4v"
                              disabled={uploadingVideoBlockIdx === bIdx}
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleUploadVideoForBlock(bIdx, file);
                                }
                              }}
                            />
                          </label>

                          <input
                            type="text"
                            value={block.embedUrl || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, embedUrl: e.target.value }))}
                            placeholder="Or enter path (e.g. media/media1.mp4) or YouTube/Vimeo link..."
                            className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-rose-800 focus:border-rose-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600 block">
                          &quot;What to Watch For in This Video&quot; Checklist:
                        </label>
                        {(block.watchFor || []).map((wf, wfIdx) => (
                          <div key={wfIdx} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={wf}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateBlock(bIdx, b => {
                                  const copy = [...(b.watchFor || [])];
                                  copy[wfIdx] = val;
                                  return { ...b, watchFor: copy };
                                });
                              }}
                              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs text-slate-800"
                            />
                            <button
                              onClick={() => {
                                updateBlock(bIdx, b => ({
                                  ...b,
                                  watchFor: (b.watchFor || []).filter((_, idx) => idx !== wfIdx)
                                }));
                              }}
                              className="p-1 text-slate-500 hover:text-red-600"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() => {
                            updateBlock(bIdx, b => ({
                              ...b,
                              watchFor: [...(b.watchFor || []), 'New key technique to observe in the roleplay']
                            }));
                          }}
                          className="text-[11px] font-semibold text-rose-600 hover:underline pt-1"
                        >
                          + Add Criterion
                        </button>
                      </div>
                    </div>
                  )}


                  {/* ------------------------------------------------------------- */}
                  {/* STANDARD CARD / CONTENT SECTION BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'card' && (
                    <div className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Card Tag / Badge
                          </label>
                          <input
                            type="text"
                            value={block.tag || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, tag: e.target.value }))}
                            placeholder="e.g. Slide 2"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Section Heading
                          </label>
                          <input
                            type="text"
                            value={block.heading || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, heading: e.target.value }))}
                            placeholder="Enter section title..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Body Text / Description (HTML enabled)
                        </label>
                        <textarea
                          rows={2}
                          value={block.body || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, body: e.target.value }))}
                          placeholder="<p>Detailed explanation...</p>"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800"
                        />
                      </div>

                      {/* Bullets List */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600 block">
                          Bullet Points:
                        </label>
                        {(block.bullets || []).map((bullet, buIdx) => (
                          <div key={buIdx} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={bullet}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateBlock(bIdx, b => {
                                  const copy = [...(b.bullets || [])];
                                  copy[buIdx] = val;
                                  return { ...b, bullets: copy };
                                });
                              }}
                              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs text-slate-800"
                            />
                            <button
                              onClick={() => {
                                updateBlock(bIdx, b => ({
                                  ...b,
                                  bullets: (b.bullets || []).filter((_, idx) => idx !== buIdx)
                                }));
                              }}
                              className="p-1 text-slate-500 hover:text-red-600"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() => {
                            updateBlock(bIdx, b => ({
                              ...b,
                              bullets: [...(b.bullets || []), 'New guideline or requirement']
                            }));
                          }}
                          className="text-[11px] font-semibold text-blue-600 hover:underline pt-1"
                        >
                          + Add Bullet Point
                        </button>
                      </div>

                      {/* Embedded Feature Boxes Grid (e.g. Slide 3 multi-box layouts) */}
                      {((block.boxes && block.boxes.length > 0)) && (
                        <BoxesGridEditor
                          boxes={block.boxes}
                          boxGridCols={block.boxGridCols}
                          onChange={(nextBoxes, nextCols) =>
                            updateBlock(bIdx, b => ({ ...b, boxes: nextBoxes, boxGridCols: nextCols }))
                          }
                        />
                      )}

                      {/* Embedded Table */}
                      {block.table && (
                        <TableDataEditor
                          headers={block.table.headers || []}
                          rows={block.table.rows || []}
                          onChange={(nextTable) => updateBlock(bIdx, b => ({ ...b, table: nextTable }))}
                          onRemove={() => updateBlock(bIdx, b => ({ ...b, table: undefined }))}
                        />
                      )}

                      {/* Embedded Key Metrics / Stat Tiles */}
                      {block.stats && block.stats.length > 0 && (
                        <StatsGridEditor
                          stats={block.stats}
                          onChange={(nextStats) => updateBlock(bIdx, b => ({ ...b, stats: nextStats }))}
                        />
                      )}

                      {/* Optional Sub-Component Inserters for Card */}
                      {(!(block.boxes && block.boxes.length > 0) || !block.table || !(block.stats && block.stats.length > 0)) && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {!(block.boxes && block.boxes.length > 0) && (
                            <button
                              type="button"
                              onClick={() =>
                                updateBlock(bIdx, b => ({
                                  ...b,
                                  boxes: [{ title: 'Feature 01', badge: '01', desc: 'Description...', highlight: true }],
                                  boxGridCols: 2
                                }))
                              }
                              className="text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-200 hover:bg-sky-100 px-2.5 py-1 rounded-lg"
                            >
                              + Add Boxes Grid
                            </button>
                          )}
                          {!block.table && (
                            <button
                              type="button"
                              onClick={() =>
                                updateBlock(bIdx, b => ({
                                  ...b,
                                  table: { headers: ['Criteria', 'Details'], rows: [['Item 1', 'Value 1']] }
                                }))
                              }
                              className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 px-2.5 py-1 rounded-lg"
                            >
                              + Add Table
                            </button>
                          )}
                          {!(block.stats && block.stats.length > 0) && (
                            <button
                              type="button"
                              onClick={() =>
                                updateBlock(bIdx, b => ({
                                  ...b,
                                  stats: [{ value: '₹25,000', label: 'Key Metric' }]
                                }))
                              }
                              className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 px-2.5 py-1 rounded-lg"
                            >
                              + Add Stat Tiles
                            </button>
                          )}
                        </div>
                      )}

                      {/* Section Image / Visual Uploader */}
                      <SectionImageControl
                        imageSrc={block.imageSrc || block.src || block.imageUrl}
                        alt={block.alt}
                        caption={block.caption}
                        originalImageSrc={block.originalImageSrc}
                        onUpdateImage={(upd) => updateBlock(bIdx, b => ({ ...b, ...upd }))}
                        onUploadFile={(file, isEdited) => handleUploadImageForBlock(bIdx, file, isEdited)}
                        isUploading={uploadingImageBlockIdx === bIdx}
                        title="Section Visual / Placed Image"
                      />

                      {/* Callout Box */}
                      <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-bold text-slate-600">
                            Callout Box
                          </label>
                          <select
                            value={block.callout?.type || 'tip'}
                            onChange={(e) => {
                              const cType = e.target.value as any;
                              updateBlock(bIdx, b => ({
                                ...b,
                                callout: { type: cType, text: b.callout?.text || '' }
                              }));
                            }}
                            className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] text-slate-700 font-bold"
                          >
                            <option value="tip">Tip (Green/Amber)</option>
                            <option value="info">Info (Blue)</option>
                            <option value="warning">Warning (Red)</option>
                          </select>
                        </div>
                        <textarea
                          rows={2}
                          value={block.callout?.text || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateBlock(bIdx, b => ({
                              ...b,
                              callout: { type: b.callout?.type || 'tip', text: val }
                            }));
                          }}
                          placeholder="Optional callout note, key takeaway, or critical alert..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
                        />
                      </div>
                    </div>
                  )}

                  {/* ------------------------------------------------------------- */}
                  {/* SECTION HERO BANNER EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'section_hero' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Eyebrow / Tag
                          </label>
                          <input
                            type="text"
                            value={block.tag || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, tag: e.target.value }))}
                            placeholder="e.g. Section 1"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Hero Headline
                          </label>
                          <input
                            type="text"
                            value={block.heading || block.title || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, heading: e.target.value }))}
                            placeholder="Section headline..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Hero Subtitle / Description
                        </label>
                        <textarea
                          rows={2}
                          value={block.body || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, body: e.target.value }))}
                          placeholder="Section overview..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800"
                        />
                      </div>
                    </div>
                  )}

                  {/* ------------------------------------------------------------- */}
                  {/* STANDALONE TABLE BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'table' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Tag / Badge
                          </label>
                          <input
                            type="text"
                            value={block.tag || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, tag: e.target.value }))}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Table Heading
                          </label>
                          <input
                            type="text"
                            value={block.heading || block.title || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, heading: e.target.value }))}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                          />
                        </div>
                      </div>
                      <TableDataEditor
                        headers={block.headers || block.table?.headers || ['Column 1']}
                        rows={block.rows || block.table?.rows || [['']]}
                        onChange={(nextTable) =>
                          updateBlock(bIdx, b => ({ ...b, headers: nextTable.headers, rows: nextTable.rows }))
                        }
                      />
                    </div>
                  )}

                  {/* ------------------------------------------------------------- */}
                  {/* STANDALONE STATS BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {(block.type === 'stats' || block.type === 'stat_grid') && (
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Metrics Section Heading
                        </label>
                        <input
                          type="text"
                          value={block.heading || block.title || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, heading: e.target.value }))}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                        />
                      </div>
                      <StatsGridEditor
                        stats={block.stats || []}
                        onChange={(nextStats) => updateBlock(bIdx, b => ({ ...b, stats: nextStats }))}
                      />
                    </div>
                  )}

                  {/* ------------------------------------------------------------- */}
                  {/* IMAGE GALLERY BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'image_gallery' && (
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Gallery Tag
                        </label>
                        <input
                          type="text"
                          value={block.tag || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, tag: e.target.value }))}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {(block.images || []).map((img, imIdx) => (
                          <div key={imIdx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                            <img
                              src={getSafeDisplaySrc(img.src)}
                              alt={img.alt || ''}
                              className="max-h-36 w-full object-contain rounded-lg bg-white border border-slate-200"
                            />
                            <input
                              type="text"
                              value={img.alt || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateBlock(bIdx, b => {
                                  const copy = [...(b.images || [])];
                                  copy[imIdx] = { ...copy[imIdx], alt: val };
                                  return { ...b, images: copy };
                                });
                              }}
                              placeholder="Image label / alt text..."
                              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}


                  {/* ------------------------------------------------------------- */}
                  {/* URL REDIRECT / WEB LINK BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'url_redirect' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Card Badge / Tag
                          </label>
                          <input
                            type="text"
                            value={block.tag || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, tag: e.target.value }))}
                            placeholder="e.g. Web Link or External Resource"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Section Heading
                          </label>
                          <input
                            type="text"
                            value={block.heading || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, heading: e.target.value }))}
                            placeholder="e.g. Visit External Resource"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-3">
                        <div>
                          <label className="block text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                            <ExternalLink className="h-4 w-4" />
                            Target Destination URL (Where user will be redirected)
                          </label>
                          <input
                            type="url"
                            className="w-full rounded-lg bg-white border border-emerald-300 px-3.5 py-2.5 text-xs font-mono text-emerald-700 focus:border-emerald-400 focus:outline-none shadow-inner"
                            value={block.url || ''}
                            placeholder="https://example.com or https://your-portal.com"
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, url: e.target.value }))}
                          />
                          <p className="text-[11px] text-slate-600 mt-1">
                            When learners click anywhere on this slide, they will be redirected directly to this URL.
                          </p>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                            Text Displayed on Slide for the URL
                          </label>
                          <input
                            type="text"
                            className="w-full rounded-lg bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
                            value={block.urlText || ''}
                            placeholder="e.g. Click here to open HDFC NetBanking & Account Opening Portal"
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, urlText: e.target.value }))}
                          />
                          <p className="text-[11px] text-slate-600 mt-1">
                            This text is displayed prominently as the main clickable link on the slide.
                          </p>
                        </div>
                      </div>

                      {/* Live In-Editor Preview */}
                      <div className="rounded-xl border border-emerald-200 bg-slate-50 p-5 text-center">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 mb-3 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Eye className="h-3.5 w-3.5" />
                            Live Slide Interactive Preview
                          </span>
                          {block.url && block.url !== 'https://' && (
                            <a
                              href={block.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-emerald-600 hover:text-emerald-700 underline font-semibold"
                            >
                              <span>Test Link Now</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                        <div className="rounded-xl border-2 border-dashed border-emerald-200 bg-emerald-50 p-6 flex flex-col items-center justify-center">
                          <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3 shadow-md">
                            <ExternalLink className="h-7 w-7" />
                          </div>
                          <div className="text-base font-bold text-emerald-700 underline underline-offset-4 mb-2 max-w-md">
                            {block.urlText || 'Click here to visit URL'}
                          </div>
                          <div className="text-xs font-mono text-slate-600 bg-white/95 px-3 py-1 rounded-full border border-slate-200 max-w-sm truncate mb-3">
                            {block.url || 'https://example.com'}
                          </div>
                          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-red-600 text-white text-xs font-bold shadow-sm">
                            <span>Open Link</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </div>
                          <p className="text-[11px] text-slate-600 mt-3">
                            Tap anywhere on this card to be redirected in a new window.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ------------------------------------------------------------- */}
                  {/* REFLECT & THINK BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'think' && (
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-semibold text-yellow-800 block mb-1">
                          Reflection Headline
                        </label>
                        <input
                          type="text"
                          value={block.title || 'Reflect & Think'}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, title: e.target.value }))}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Reflection Question / Thought Prompt
                        </label>
                        <textarea
                          rows={2}
                          value={block.prompt || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, prompt: e.target.value }))}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 font-semibold"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Revealable Mentor Key Takeaway
                        </label>
                        <textarea
                          rows={2}
                          value={block.hint || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, hint: e.target.value }))}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
                        />
                      </div>
                    </div>
                  )}


                  {/* ------------------------------------------------------------- */}
                  {/* ACCORDION GROUP BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'accordion' && (
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-semibold text-blue-700 block mb-1">
                          Accordion Group Heading
                        </label>
                        <input
                          type="text"
                          value={block.heading || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, heading: e.target.value }))}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 font-bold"
                        />
                      </div>

                      {/* Section Image Uploader for Accordion */}
                      <SectionImageControl
                        imageSrc={block.imageSrc || block.src || block.imageUrl}
                        alt={block.alt}
                        caption={block.caption}
                        originalImageSrc={block.originalImageSrc}
                        onUpdateImage={(upd) => updateBlock(bIdx, b => ({ ...b, ...upd }))}
                        onUploadFile={(file, isEdited) => handleUploadImageForBlock(bIdx, file, isEdited)}
                        isUploading={uploadingImageBlockIdx === bIdx}
                        title="Section Visual / Placed Image"
                      />

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-slate-600 block">
                          Collapsible Items:
                        </label>
                        {(block.items || []).map((item, itIdx) => (
                          <div key={itIdx} className="p-3 rounded-xl border border-slate-300 bg-white space-y-2">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={item.title}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateBlock(bIdx, b => {
                                    const copy = [...(b.items || [])];
                                    copy[itIdx] = { ...copy[itIdx], title: val };
                                    return { ...b, items: copy };
                                  });
                                }}
                                placeholder="Accordion title / header"
                                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                              />
                              <button
                                onClick={() => {
                                  updateBlock(bIdx, b => ({
                                    ...b,
                                    items: (b.items || []).filter((_, idx) => idx !== itIdx)
                                  }));
                                }}
                                className="p-1 text-slate-500 hover:text-red-600"
                              >
                                ✕
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              value={item.content}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateBlock(bIdx, b => {
                                  const copy = [...(b.items || [])];
                                  copy[itIdx] = { ...copy[itIdx], content: val };
                                  return { ...b, items: copy };
                                });
                              }}
                              placeholder="Accordion expanded body content (HTML or bullets)..."
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs text-slate-700"
                            />
                          </div>
                        ))}

                        <button
                          onClick={() => {
                            const newItem: AccordionItem = {
                              title: 'New Topic / Privilege',
                              content: '<ul class="rich-list"><li>Key benefit or condition</li></ul>'
                            };
                            updateBlock(bIdx, b => ({
                              ...b,
                              items: [...(b.items || []), newItem]
                            }));
                          }}
                          className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Add Accordion Item</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ------------------------------------------------------------- */}
                  {/* FLIP THE CARDS BLOCK EDITOR (FLASHCARDS) */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'flashcards' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Card Tag / Badge
                          </label>
                          <input
                            type="text"
                            value={block.tag || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, tag: e.target.value }))}
                            placeholder="e.g. Flip Drill"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-xs font-semibold text-indigo-800 block mb-1">
                            Flip Cards Section Title
                          </label>
                          <input
                            type="text"
                            value={block.title || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, title: e.target.value }))}
                            placeholder="e.g. Interactive Flip Cards: Concept Mastery"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Learner Instruction
                        </label>
                        <input
                          type="text"
                          value={block.instruction || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, instruction: e.target.value }))}
                          placeholder="Tap any card below to flip and reveal the key knowledge takeaway:"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
                        />
                      </div>

                      {/* Section Image Uploader for Flip Cards */}
                      <SectionImageControl
                        imageSrc={block.imageSrc || block.src || block.imageUrl}
                        alt={block.alt}
                        caption={block.caption}
                        originalImageSrc={block.originalImageSrc}
                        onUpdateImage={(upd) => updateBlock(bIdx, b => ({ ...b, ...upd }))}
                        onUploadFile={(file, isEdited) => handleUploadImageForBlock(bIdx, file, isEdited)}
                        isUploading={uploadingImageBlockIdx === bIdx}
                        title="Section Visual / Placed Image"
                      />

                      {/* Flip Cards List */}
                      <div className="space-y-3 pt-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-indigo-800 uppercase tracking-wider flex items-center gap-1.5">
                            <RotateCw className="h-3.5 w-3.5" />
                            Flip Cards ({(block.cards || []).length})
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const newCard: FlashcardItemEntry = {
                                q: 'New Concept or Question to Recall',
                                a: 'Key definition, guideline, or takeaway revealed on flip.'
                              };
                              updateBlock(bIdx, b => ({
                                ...b,
                                cards: [...(b.cards || []), newCard]
                              }));
                            }}
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-lg"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add Flip Card</span>
                          </button>
                        </div>

                        {(block.cards || []).map((card, cIdx) => (
                          <div key={cIdx} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                              <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                                Card #{cIdx + 1}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateBlock(bIdx, b => {
                                      const copy = [...(b.cards || [])];
                                      const cloned = JSON.parse(JSON.stringify(copy[cIdx]));
                                      copy.splice(cIdx + 1, 0, cloned);
                                      return { ...b, cards: copy };
                                    });
                                  }}
                                  title="Duplicate Card"
                                  className="p-1 text-slate-600 hover:text-slate-900"
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateBlock(bIdx, b => ({
                                      ...b,
                                      cards: (b.cards || []).filter((_, idx) => idx !== cIdx)
                                    }));
                                  }}
                                  title="Delete Card"
                                  className="p-1 text-slate-500 hover:text-red-600"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {/* Front Side */}
                              <div className="space-y-1.5 rounded-lg border border-blue-200 bg-blue-50 p-3">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                                    Card Front (Question / Prompt)
                                  </span>
                                  <span className="text-[10px] text-blue-600 font-medium">Visible Initially</span>
                                </div>
                                <textarea
                                  rows={2}
                                  value={card.q}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateBlock(bIdx, b => {
                                      const copy = [...(b.cards || [])];
                                      copy[cIdx] = { ...copy[cIdx], q: val };
                                      return { ...b, cards: copy };
                                    });
                                  }}
                                  placeholder="Enter prompt, question, or term to remember..."
                                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
                                />
                              </div>

                              {/* Back Side */}
                              <div className="space-y-1.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                                    Card Back (Answer / Solution)
                                  </span>
                                  <span className="text-[10px] text-emerald-700">Revealed on Flip</span>
                                </div>
                                <textarea
                                  rows={2}
                                  value={card.a}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateBlock(bIdx, b => {
                                      const copy = [...(b.cards || [])];
                                      copy[cIdx] = { ...copy[cIdx], a: val };
                                      return { ...b, cards: copy };
                                    });
                                  }}
                                  placeholder="Enter answer, explanation, or key takeaway..."
                                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Interactive In-Editor 3D Flip Card Test Preview */}
                      {(block.cards || []).length > 0 && (
                        <div className="mt-4 rounded-xl border border-indigo-200 bg-white/95 p-4">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold text-indigo-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Eye className="h-3.5 w-3.5" />
                              Live In-Editor Flip Test (Tap any card to test flip!)
                            </span>
                            <span className="text-[11px] text-slate-600">
                              Interactive Preview
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {(block.cards || []).map((card, cIdx) => {
                              const cardKey = `${bIdx}_${cIdx}`;
                              const isFlipped = Boolean(flippedPreviewCards[cardKey]);
                              return (
                                <div
                                  key={cIdx}
                                  onClick={() => setFlippedPreviewCards(prev => ({ ...prev, [cardKey]: !prev[cardKey] }))}
                                  className="cursor-pointer h-40 select-none group perspective"
                                  title="Click to flip"
                                >
                                  <div className={`relative w-full h-full rounded-xl transition-transform duration-500 [transform-style:preserve-3d] shadow-md ${isFlipped ? '[transform:rotateY(180deg)]' : ''}`}>
                                    {/* Front Side */}
                                    <div className="absolute inset-0 [backface-visibility:hidden] rounded-xl p-4 bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 border border-blue-500/40 text-white flex flex-col justify-between">
                                      <div>
                                        <div className="flex items-center justify-between">
                                          <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-full border border-amber-500/30">
                                            Tap to Flip 🔄
                                          </span>
                                          <span className="text-[10px] text-blue-300 font-semibold">Front</span>
                                        </div>
                                        <p className="mt-2 text-xs font-bold leading-snug line-clamp-3">
                                          {card.q || 'Untitled Question'}
                                        </p>
                                      </div>
                                      <div className="text-[10px] text-blue-300/80 flex items-center gap-1">
                                        <span>💡 Click to flip answer</span>
                                      </div>
                                    </div>

                                    {/* Back Side */}
                                    <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-xl p-4 bg-white text-slate-900 border-2 border-indigo-600 flex flex-col justify-between shadow-lg overflow-y-auto">
                                      <div>
                                        <div className="flex items-center justify-between">
                                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                                            Takeaway ✓
                                          </span>
                                          <span className="text-[10px] text-slate-500 font-semibold">Back</span>
                                        </div>
                                        <p className="mt-2 text-xs text-slate-800 leading-relaxed font-medium">
                                          {card.a || 'No answer provided'}
                                        </p>
                                      </div>
                                      <div className="text-[10px] text-slate-500 text-right mt-1">
                                        Click again to flip back
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ------------------------------------------------------------- */}
                  {/* BOXES GRID BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {(block.type === 'boxes' || block.type === 'card_grid' || block.type === 'box_grid') && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Card Tag / Badge
                          </label>
                          <input
                            type="text"
                            value={block.tag || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, tag: e.target.value }))}
                            placeholder="e.g. Highlights"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-xs font-semibold text-sky-800 block mb-1">
                            Section Heading
                          </label>
                          <input
                            type="text"
                            value={block.heading || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, heading: e.target.value }))}
                            placeholder="e.g. Core Features & Key Value Propositions"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-sky-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Body Description (HTML enabled)
                        </label>
                        <textarea
                          rows={2}
                          value={block.body || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, body: e.target.value }))}
                          placeholder="Introductory text before boxes..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
                        />
                      </div>

                      {/* Section Image Uploader for Boxes */}
                      <SectionImageControl
                        imageSrc={block.imageSrc || block.src || block.imageUrl}
                        alt={block.alt}
                        caption={block.caption}
                        originalImageSrc={block.originalImageSrc}
                        onUpdateImage={(upd) => updateBlock(bIdx, b => ({ ...b, ...upd }))}
                        onUploadFile={(file, isEdited) => handleUploadImageForBlock(bIdx, file, isEdited)}
                        isUploading={uploadingImageBlockIdx === bIdx}
                        title="Section Visual / Placed Image"
                      />

                      <BoxesGridEditor
                        boxes={block.boxes || []}
                        boxGridCols={block.boxGridCols}
                        onChange={(nextBoxes, nextCols) =>
                          updateBlock(bIdx, b => ({ ...b, boxes: nextBoxes, boxGridCols: nextCols }))
                        }
                      />
                    </div>
                  )}

                  {/* ------------------------------------------------------------- */}
                  {/* DROP DOWNS (COLLAPSIBLE BOXES) BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'collapsible_boxes' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Card Tag / Badge
                          </label>
                          <input
                            type="text"
                            value={block.tag || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, tag: e.target.value }))}
                            placeholder="e.g. FAQ or Drill-Down"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-xs font-semibold text-teal-800 block mb-1">
                            Section Heading
                          </label>
                          <input
                            type="text"
                            value={block.heading || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, heading: e.target.value }))}
                            placeholder="e.g. Key Questions & Step-by-Step Drop Downs"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Body Description (HTML enabled)
                        </label>
                        <textarea
                          rows={2}
                          value={block.body || ''}
                          onChange={(e) => updateBlock(bIdx, b => ({ ...b, body: e.target.value }))}
                          placeholder="Introductory text before drop downs..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
                        />
                      </div>

                      {/* Section Image Uploader for Drop Downs */}
                      <SectionImageControl
                        imageSrc={block.imageSrc || block.src || block.imageUrl}
                        alt={block.alt}
                        caption={block.caption}
                        originalImageSrc={block.originalImageSrc}
                        onUpdateImage={(upd) => updateBlock(bIdx, b => ({ ...b, ...upd }))}
                        onUploadFile={(file, isEdited) => handleUploadImageForBlock(bIdx, file, isEdited)}
                        isUploading={uploadingImageBlockIdx === bIdx}
                        title="Section Visual / Placed Image"
                      />

                      {/* Drop Down Items List */}
                      <div className="space-y-3 pt-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-teal-800 uppercase tracking-wider flex items-center gap-1.5">
                            <ChevronDown className="h-3.5 w-3.5" />
                            Drop Down Items ({(block.collapsibles || []).length})
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const newItem: CollapsibleItem = {
                                title: 'New Drop Down Question or Step',
                                badge: 'STEP',
                                badgeColor: 'teal',
                                content: '<p>Detailed description revealed when user taps to open this drop down.</p>',
                                bullets: [
                                  'First requirement or condition',
                                  'Second operational step'
                                ],
                                isOpen: false
                              };
                              updateBlock(bIdx, b => ({
                                ...b,
                                collapsibles: [...(b.collapsibles || []), newItem]
                              }));
                            }}
                            className="text-xs font-bold text-teal-600 hover:text-teal-800 flex items-center gap-1 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-lg"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add Drop Down Item</span>
                          </button>
                        </div>

                        {(block.collapsibles || []).map((item, itIdx) => (
                          <div key={itIdx} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                              <span className="text-[11px] font-bold text-teal-600 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-md">
                                Drop Down #{itIdx + 1}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateBlock(bIdx, b => {
                                      const copy = [...(b.collapsibles || [])];
                                      const cloned = JSON.parse(JSON.stringify(copy[itIdx]));
                                      copy.splice(itIdx + 1, 0, cloned);
                                      return { ...b, collapsibles: copy };
                                    });
                                  }}
                                  title="Duplicate Drop Down"
                                  className="p-1 text-slate-600 hover:text-slate-900"
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateBlock(bIdx, b => ({
                                      ...b,
                                      collapsibles: (b.collapsibles || []).filter((_, idx) => idx !== itIdx)
                                    }));
                                  }}
                                  title="Delete Drop Down"
                                  className="p-1 text-slate-500 hover:text-red-600"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div className="sm:col-span-2">
                                <label className="text-[10px] font-bold text-slate-600 block mb-1 uppercase tracking-wider">
                                  Drop Down Header / Question
                                </label>
                                <input
                                  type="text"
                                  value={item.title || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateBlock(bIdx, b => {
                                      const copy = [...(b.collapsibles || [])];
                                      copy[itIdx] = { ...copy[itIdx], title: val };
                                      return { ...b, collapsibles: copy };
                                    });
                                  }}
                                  placeholder="e.g. 1. What documents are needed?"
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-500 focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] font-bold text-slate-600 block mb-1 uppercase tracking-wider">
                                  Badge / Tag (Optional)
                                </label>
                                <input
                                  type="text"
                                  value={item.badge || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateBlock(bIdx, b => {
                                      const copy = [...(b.collapsibles || [])];
                                      copy[itIdx] = { ...copy[itIdx], badge: val };
                                      return { ...b, collapsibles: copy };
                                    });
                                  }}
                                  placeholder="e.g. STEP 1 or FAQ"
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-600 block mb-1 uppercase tracking-wider">
                                Expanded Body Content (HTML enabled)
                              </label>
                              <textarea
                                rows={2}
                                value={item.content || ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateBlock(bIdx, b => {
                                    const copy = [...(b.collapsibles || [])];
                                    copy[itIdx] = { ...copy[itIdx], content: val };
                                    return { ...b, collapsibles: copy };
                                  });
                                }}
                                placeholder="Detailed explanation revealed when opened..."
                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800"
                              />
                            </div>

                            {/* Bullets List */}
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-600 block uppercase tracking-wider">
                                Bullet Points inside Drop Down:
                              </label>
                              {(item.bullets || []).map((bullet, buIdx) => (
                                <div key={buIdx} className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={bullet}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      updateBlock(bIdx, b => {
                                        const copy = [...(b.collapsibles || [])];
                                        const bCopy = [...(copy[itIdx].bullets || [])];
                                        bCopy[buIdx] = val;
                                        copy[itIdx] = { ...copy[itIdx], bullets: bCopy };
                                        return { ...b, collapsibles: copy };
                                      });
                                    }}
                                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs text-slate-800"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      updateBlock(bIdx, b => {
                                        const copy = [...(b.collapsibles || [])];
                                        copy[itIdx] = {
                                          ...copy[itIdx],
                                          bullets: (copy[itIdx].bullets || []).filter((_, idx) => idx !== buIdx)
                                        };
                                        return { ...b, collapsibles: copy };
                                      });
                                    }}
                                    className="p-1 text-slate-500 hover:text-red-600"
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() => {
                                  updateBlock(bIdx, b => {
                                    const copy = [...(b.collapsibles || [])];
                                    copy[itIdx] = {
                                      ...copy[itIdx],
                                      bullets: [...(copy[itIdx].bullets || []), 'New condition or guideline']
                                    };
                                    return { ...b, collapsibles: copy };
                                  });
                                }}
                                className="text-[11px] font-semibold text-teal-600 hover:underline pt-0.5"
                              >
                                + Add Bullet Point
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Live Drop Downs Preview in Course Architecture */}
                      {(block.collapsibles || []).length > 0 && (
                        <div className="mt-4 rounded-xl border border-teal-200 bg-white/95 p-4">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold text-teal-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Eye className="h-3.5 w-3.5" />
                              Live In-Editor Drop Downs Preview (Tap to toggle expand/collapse!)
                            </span>
                            <span className="text-[11px] text-slate-600">
                              Interactive Test
                            </span>
                          </div>

                          <div className="space-y-2">
                            {(block.collapsibles || []).map((item, itIdx) => {
                              const collKey = `${bIdx}_${itIdx}`;
                              const isOpen = Boolean(openPreviewCollapsibles[collKey]);
                              return (
                                <div
                                  key={itIdx}
                                  className="rounded-xl border border-slate-300 bg-white overflow-hidden transition-all shadow-sm"
                                >
                                  <button
                                    type="button"
                                    onClick={() => setOpenPreviewCollapsibles(prev => ({ ...prev, [collKey]: !prev[collKey] }))}
                                    className="w-full flex items-center justify-between p-3.5 text-left hover:bg-slate-100 transition-colors"
                                  >
                                    <div className="flex items-center gap-2">
                                      {item.badge && (
                                        <span className="text-[10px] font-black uppercase tracking-wider bg-teal-100 text-teal-800 border border-teal-200 px-2 py-0.5 rounded-full">
                                          {item.badge}
                                        </span>
                                      )}
                                      <span className="text-xs font-bold text-slate-900">
                                        {item.title || 'Untitled Drop Down'}
                                      </span>
                                    </div>
                                    <ChevronDown className={`h-4 w-4 text-teal-600 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                                  </button>
                                  {isOpen && (
                                    <div className="p-3.5 pt-0 border-t border-slate-200 bg-white/50 space-y-2 text-xs text-slate-700">
                                      {item.content && (
                                        <div dangerouslySetInnerHTML={{ __html: item.content }} />
                                      )}
                                      {item.bullets && item.bullets.length > 0 && (
                                        <ul className="space-y-1 list-disc list-inside text-slate-700">
                                          {item.bullets.map((b, bi) => (
                                            <li key={bi}>{b}</li>
                                          ))}
                                        </ul>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ------------------------------------------------------------- */}
                  {/* DEDICATED VISUAL IMAGE SECTION BLOCK EDITOR */}
                  {/* ------------------------------------------------------------- */}
                  {block.type === 'image' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Card Tag / Badge
                          </label>
                          <input
                            type="text"
                            value={block.tag || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, tag: e.target.value }))}
                            placeholder="e.g. Visual Diagram"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-xs font-semibold text-pink-800 block mb-1">
                            Visual Section Title / Heading
                          </label>
                          <input
                            type="text"
                            value={block.heading || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, heading: e.target.value }))}
                            placeholder="e.g. Architecture Flowchart & Operational Lifecycle"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-pink-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Section Image Uploader */}
                      <SectionImageControl
                        imageSrc={block.src || block.imageSrc || block.imageUrl}
                        alt={block.alt}
                        caption={block.caption}
                        originalImageSrc={block.originalImageSrc}
                        onUpdateImage={(upd) => updateBlock(bIdx, b => ({ ...b, ...upd }))}
                        onUploadFile={(file, isEdited) => handleUploadImageForBlock(bIdx, file, isEdited)}
                        isUploading={uploadingImageBlockIdx === bIdx}
                        title="Primary Section Image / Diagram"
                      />
                    </div>
                  )}


                  {/* ------------------------------------------------------------- */}
                  {/* DEDICATED CARD AUDIO EMBEDDING & VOICEOVER CONTROL */}
                  {/* ------------------------------------------------------------- */}
                  <div className="mt-4 pt-3 border-t border-slate-200">
                    <div className={`rounded-xl border p-3.5 transition-all ${block.audioUrl
                      ? 'border-blue-200 bg-gradient-to-r from-blue-50 to-white shadow-md shadow-blue-100'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                      }`}>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2">
                          <div className={`p-1 rounded-md ${block.audioUrl ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                            <Volume2 className="h-3.5 w-3.5" />
                          </div>
                          <span className="text-xs font-bold text-slate-800">
                            Card Audio Narration / Voiceover
                          </span>
                          {block.audioUrl ? (
                            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                              Voiceover Active
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-500 italic">
                              Embed an audio file for this card
                            </span>
                          )}
                        </div>

                        {block.audioUrl && (
                          <button
                            onClick={() => updateBlock(bIdx, b => ({ ...b, audioUrl: undefined, audioTitle: undefined }))}
                            className="text-[11px] font-semibold text-red-600 hover:text-red-700 transition-colors"
                            title="Remove audio voiceover from this card"
                          >
                            ✕ Remove Audio
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <div className="sm:col-span-5">
                          <label className="text-[11px] font-medium text-slate-600 block mb-1">
                            Audio Label (Header in player)
                          </label>
                          <input
                            type="text"
                            value={block.audioTitle || ''}
                            onChange={(e) => updateBlock(bIdx, b => ({ ...b, audioTitle: e.target.value }))}
                            placeholder={block.heading ? `Listen: ${block.heading.slice(0, 30)}` : 'e.g. Listen: Card Narration'}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
                          />
                        </div>

                        <div className="sm:col-span-7">
                          <label className="text-[11px] font-medium text-slate-600 block mb-1">
                            Audio File / Path / URL
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={block.audioUrl || ''}
                              onChange={(e) => updateBlock(bIdx, b => ({ ...b, audioUrl: e.target.value }))}
                              placeholder="media/audio1.mp3 or https://..."
                              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 font-mono placeholder-slate-400 focus:border-blue-500 focus:outline-none"
                            />
                            <label className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${uploadingAudioBlockIdx === bIdx
                              ? 'bg-blue-600/50 text-white cursor-wait animate-pulse'
                              : 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm'
                              }`}>
                              <Upload className="h-3 w-3" />
                              <span>{uploadingAudioBlockIdx === bIdx ? 'Uploading...' : 'Upload MP3'}</span>
                              <input
                                type="file"
                                accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
                                className="hidden"
                                disabled={uploadingAudioBlockIdx === bIdx}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    handleUploadAudioForBlock(bIdx, file);
                                    e.target.value = '';
                                  }
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      </div>

                      {/* Live in-editor audio player preview */}
                      {block.audioUrl && (
                        <div className="mt-3 pt-2.5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 shrink-0 flex items-center gap-1">
                            <Headphones className="h-3 w-3" /> In-Editor Audio Preview:
                          </span>
                          <audio
                            controls
                            className="w-full h-8 rounded max-w-lg"
                            src={block.audioUrl.startsWith('http') || block.audioUrl.startsWith('/') ? block.audioUrl : `/${block.audioUrl}`}
                          >
                            Your browser does not support audio playback.
                          </audio>
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              ))
            )}
          </div>

          {/* Instructor / Facilitator Notes Card */}
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-slate-600" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Instructor / Facilitator Speaking Guidance
              </h4>
            </div>
            <textarea
              rows={3}
              value={activeChapter.notes || ''}
              onChange={(e) => updateActiveChapter(c => ({ ...c, notes: e.target.value }))}
              placeholder="Private speaker notes: facilitation cues, questions to ask the branch team, or transition statements..."
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
            />
          </div>

        </div>
      </div>
    </div>
  );
};
