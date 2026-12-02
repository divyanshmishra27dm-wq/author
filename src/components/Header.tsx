import React from 'react';
import { Layers, Download, Sparkles, Smartphone, Monitor, Upload, ShieldCheck, BookOpen, Lock } from 'lucide-react';
import { CourseData, ViewportMode } from '../types/course';
import { UploadedCourseInfo } from './FileUpload';

interface HeaderProps {
  course: CourseData;
  uploadedCourse?: UploadedCourseInfo | null;
  availableCourses?: { name: string; title: string; total_chapters: number }[];
  viewportMode: ViewportMode;
  onViewportChange: (mode: ViewportMode) => void;
  onOpenExport: () => void;
  onUploadClick: () => void;
  onLoadSample: () => void;
  activeTab: 'preview' | 'editor';
  onTabChange: (tab: 'preview' | 'editor') => void;
  onLock?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  course,
  uploadedCourse,
  availableCourses = [],
  viewportMode,
  onViewportChange,
  onOpenExport,
  onUploadClick,
  activeTab,
  onTabChange,
  onLock
}) => {
  const displayTitle = uploadedCourse ? uploadedCourse.title : (availableCourses && availableCourses.length > 0 ? availableCourses[0].title : 'No presentation loaded');

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-emerald-500 shadow-md shadow-blue-500/20">
            <Layers className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-slate-900">
                PPTX to SCORM 2004 Converter
              </span>
              <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-extrabold text-blue-700 border border-blue-200">
                SCORM 2004 4th Ed.
              </span>
              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 hidden md:inline-flex">
                Mobile Micro-Learning
              </span>
            </div>
            <p className="text-xs font-medium text-slate-600 truncate max-w-[200px] sm:max-w-[340px]">
              {displayTitle}
            </p>
          </div>
        </div>

        {/* Center Mode Switcher */}
        <div className="flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            onClick={() => onTabChange('preview')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${activeTab === 'preview'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Interactive Preview</span>
          </button>
          <button
            onClick={() => onTabChange('editor')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${activeTab === 'editor'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Course Architecture</span>
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {activeTab === 'preview' && (
            <div className="hidden sm:flex items-center bg-slate-100 rounded-lg p-1 border border-slate-200">
              <button
                onClick={() => onViewportChange('mobile')}
                title="Mobile Viewport (Responsive Micro-learning Cards)"
                className={`p-1.5 rounded-md text-xs font-medium transition-all ${viewportMode === 'mobile'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                <Smartphone className="h-4 w-4" />
              </button>
              <button
                onClick={() => onViewportChange('desktop')}
                title="Desktop / Tablet Viewport"
                className={`p-1.5 rounded-md text-xs font-medium transition-all ${viewportMode === 'desktop'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                <Monitor className="h-4 w-4" />
              </button>
            </div>
          )}

          <button
            onClick={onUploadClick}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shadow-2xs"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload PPT / SCORM</span>
          </button>

          <button
            onClick={onOpenExport}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 hover:from-blue-500 hover:to-emerald-500 transition-all"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export SCORM / HTML</span>
          </button>

          {onLock && (
            <button
              onClick={onLock}
              title="Lock Studio (Require Password)"
              className="flex items-center gap-1 p-2 rounded-lg border border-slate-300 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors ml-1"
            >
              <Lock className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
