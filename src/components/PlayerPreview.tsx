import React, { useState, useEffect, useRef } from 'react';
import { Smartphone, Monitor, RotateCcw, Activity, ChevronDown, ChevronUp, Sparkles, BookOpen, FileCheck, Download, FileCode, Check, Upload } from 'lucide-react';
import { CourseData, ViewportMode } from '../types/course';
import { UploadedCourseInfo } from './FileUpload';
import { BACKEND_URL, getApiUrl } from '../utils/apiConfig';

export interface AvailableCourse {
  name: string;
  title: string;
  total_chapters: number;
  preview_url: string;
  scorm_zip_url: string;
  mtime?: number;
}

interface PlayerPreviewProps {
  course: CourseData;
  uploadedCourse?: UploadedCourseInfo | null;
  currentPreviewUrl: string;
  onSelectPreviewUrl: (url: string) => void;
  viewportMode: ViewportMode;
  onViewportChange: (mode: ViewportMode) => void;
  onOpenEditor: () => void;
  onOpenUpload?: () => void;
  availableCourses?: AvailableCourse[];
}

interface ScormLogEntry {
  timestamp: string;
  action: string;
  element: string;
  value: string;
}

export const PlayerPreview: React.FC<PlayerPreviewProps> = ({
  course,
  uploadedCourse,
  currentPreviewUrl,
  onSelectPreviewUrl,
  viewportMode,
  onViewportChange,
  onOpenUpload,
  availableCourses = []
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [scormLogs, setScormLogs] = useState<ScormLogEntry[]>([]);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [scormState, setScormState] = useState({
    completionStatus: 'unknown',
    successStatus: 'unknown',
    scoreRaw: '0',
    scoreScaled: '0.00',
    progressMeasure: '0.00',
    location: 'Topic 1'
  });

  const safePreviewUrl = currentPreviewUrl
    ? currentPreviewUrl.replace(/[:]/g, '_')
    : (uploadedCourse?.previewUrl || '');
  const cleanPath = safePreviewUrl.split('?')[0].replace(/^\//, '');
  const existingQuery = safePreviewUrl.includes('?') ? safePreviewUrl.split('?')[1] : '';
  const effectivePath = cleanPath || (availableCourses?.[0]?.preview_url?.replace(/^\//, '') || '');
  const safeFilename = effectivePath
    .split('/')
    .map(segment => encodeURIComponent(decodeURIComponent(segment)))
    .join('/');
  const queryParams = new URLSearchParams(existingQuery);
  queryParams.set('_t', String(reloadKey || Date.now()));
  if (reloadKey > 0) {
    queryParams.set('_r', String(reloadKey));
  }
  const qStr = queryParams.toString();
  const basePath = BACKEND_URL ? `${BACKEND_URL}/` : '/';
  const fullIframeSrc = `${basePath}${safeFilename}${qStr ? '?' + qStr : `?t=${reloadKey}`}`;

  useEffect(() => {
    setReloadKey(Date.now());
  }, [uploadedCourse, currentPreviewUrl]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const handleIframeLoad = () => {
      try {
        const win = iframe.contentWindow as any;
        if (!win) return;

        // If iframe mistakenly loaded SPA host index, log warning without hijacking current course
        if (win.document && win.document.getElementById('root') && !win.document.querySelector('.app-shell')) {
          console.warn('Iframe loaded SPA host index instead of course HTML:', fullIframeSrc);
          return;
        }

        // Provide standard SCORM 2004 4th Edition API to iframe
        win.API_1484_11 = {
          Initialize: () => {
            logScorm('Initialize', 'API_1484_11.Initialize', '""');
            setScormState(prev => ({ ...prev, completionStatus: 'incomplete' }));
            return 'true';
          },
          Terminate: () => {
            logScorm('Terminate', 'API_1484_11.Terminate', '""');
            return 'true';
          },
          GetValue: (elem: string) => {
            if (elem === 'cmi.completion_status') return scormState.completionStatus;
            if (elem === 'cmi.score.raw') return scormState.scoreRaw;
            return '';
          },
          SetValue: (elem: string, val: string) => {
            logScorm('SetValue', elem, val);
            setScormState(prev => {
              const updated = { ...prev };
              if (elem === 'cmi.completion_status') updated.completionStatus = val;
              if (elem === 'cmi.success_status') updated.successStatus = val;
              if (elem === 'cmi.score.raw') updated.scoreRaw = val;
              if (elem === 'cmi.score.scaled') updated.scoreScaled = val;
              if (elem === 'cmi.progress_measure') updated.progressMeasure = val;
              if (elem === 'cmi.location') updated.location = val;
              return updated;
            });
            return 'true';
          },
          Commit: () => 'true',
          GetLastError: () => '0',
          GetErrorString: () => 'No error',
          GetDiagnostic: () => 'OK'
        };
      } catch (e) {
        console.warn('Could not inject mock SCORM API:', e);
      }
    };

    iframe.addEventListener('load', handleIframeLoad);

    const handleMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'SCORM_COMPLETION') {
        logScorm('Complete', 'cmi.completion_status', 'completed');
        logScorm('Score', 'cmi.score.raw', String(e.data.score || '100'));
        logScorm('Progress', 'cmi.progress_measure', '1.00');
        setScormState(prev => ({
          ...prev,
          completionStatus: 'completed',
          successStatus: e.data.successStatus || 'passed',
          scoreRaw: String(e.data.score || '100'),
          progressMeasure: '1.00',
          location: 'Topic 1'
        }));
      }
    };
    window.addEventListener('message', handleMessage);

    return () => {
      iframe.removeEventListener('load', handleIframeLoad);
      window.removeEventListener('message', handleMessage);
    };
  }, [reloadKey, currentPreviewUrl]);

  const logScorm = (action: string, element: string, value: string) => {
    const timeStr = new Date().toLocaleTimeString();
    setScormLogs(prev => [
      { timestamp: timeStr, action, element, value },
      ...prev.slice(0, 24)
    ]);
  };

  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  // Identify current previewed course
  const currentCourse = availableCourses?.find(c =>
    (safePreviewUrl && (c.preview_url === safePreviewUrl || safePreviewUrl.includes(encodeURIComponent(c.name)) || safePreviewUrl.includes(c.name))) ||
    (c.name && cleanPath.includes(c.name))
  ) || availableCourses?.[0];

  const handleDownloadCurrentScorm = () => {
    setIsDownloading(true);
    try {
      const courseName = currentCourse?.name || cleanPath.replace(/\.html$/, '');
      const zipUrl = currentCourse?.scorm_zip_url || `/${encodeURIComponent(courseName)}_SCORM2004.zip`;
      const cleanTitle = (currentCourse?.title || courseName).replace(/[^a-zA-Z0-9_\- ]/g, '_').trim();
      const zipName = `${cleanTitle}_SCORM2004.zip`;

      const fullUrl = getApiUrl(zipUrl);
      const a = document.createElement('a');
      a.href = fullUrl;
      a.download = zipName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setDownloadMsg(`✓ Downloaded SCORM 2004 Package: ${zipName}`);
      setTimeout(() => setDownloadMsg(null), 4000);
    } catch (e) {
      console.error('Download error:', e);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadCurrentHtml = () => {
    try {
      const courseName = currentCourse?.name || cleanPath.replace(/\.html$/, '');
      const htmlUrl = currentCourse?.preview_url || `/${encodeURIComponent(courseName)}.html`;
      const cleanTitle = (currentCourse?.title || courseName).replace(/[^a-zA-Z0-9_\- ]/g, '_').trim();
      const htmlName = `${cleanTitle}.html`;

      const fullUrl = getApiUrl(htmlUrl);
      const a = document.createElement('a');
      a.href = fullUrl;
      a.download = htmlName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setDownloadMsg(`✓ Downloaded Standalone HTML: ${htmlName}`);
      setTimeout(() => setDownloadMsg(null), 4000);
    } catch (e) {
      console.error('Download error:', e);
    }
  };

  return (
    <div className="flex flex-col items-center w-full min-h-[calc(100vh-4rem)] p-3 sm:p-5 bg-slate-100">
      {/* Top Toolbar: Viewport & Course Switcher */}
      <div className="w-full max-w-6xl flex flex-wrap items-center justify-between gap-3 mb-4 bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-xs">
        {/* Module Switcher - Dynamically populated from available converted courses */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-700">Course Preview:</span>
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200 flex-wrap gap-1">
            {availableCourses && availableCourses.length > 0 ? (
              availableCourses.map((c) => {
                const isSelected = safePreviewUrl.includes(encodeURIComponent(c.name)) || safePreviewUrl === c.preview_url || safePreviewUrl.includes(c.name);
                return (
                  <button
                    key={c.name}
                    onClick={() => onSelectPreviewUrl(c.preview_url)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${isSelected
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                      }`}
                  >
                    <FileCheck className="h-3.5 w-3.5" />
                    <span>{c.title} ({c.total_chapters} Topics)</span>
                  </button>
                );
              })
            ) : (
              <span className="text-xs text-slate-600 px-3 py-1">
                {uploadedCourse?.title ? `${uploadedCourse.title} (${uploadedCourse.totalChapters} Topics)` : 'No course loaded'}
              </span>
            )}
          </div>
        </div>

        {/* Viewport & Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
            <button
              onClick={() => onViewportChange('mobile')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${viewportMode === 'mobile'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Mobile Phone</span>
            </button>
            <button
              onClick={() => onViewportChange('desktop')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${viewportMode === 'desktop'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Desktop / Tablet</span>
            </button>
          </div>

          <button
            onClick={() => { setReloadKey(k => k + 1); setScormLogs([]); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restart</span>
          </button>

          <button
            onClick={() => setInspectorOpen(v => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${inspectorOpen
              ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
          >
            <Activity className="h-3.5 w-3.5 text-emerald-600" />
            <span>SCORM 2004 Inspector</span>
            {inspectorOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {scormState.completionStatus === 'completed' ? (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-700 shadow-2xs animate-pulse">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>SCORM: Completed ✓</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600">
              <span>Status: {scormState.completionStatus}</span>
            </span>
          )}

          <button
            onClick={handleDownloadCurrentScorm}
            disabled={isDownloading}
            title="Download certified SCORM 2004 4th Edition package for the PPT being previewed"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-emerald-600 text-xs font-bold text-white shadow-md hover:from-blue-500 hover:to-emerald-500 transition-all cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isDownloading ? 'Downloading...' : 'Download SCORM 2004'}</span>
          </button>
        </div>
      </div>

      {/* Success Notification Banner */}
      {downloadMsg && (
        <div className="w-full max-w-6xl mb-3 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-2 text-xs font-semibold text-emerald-800 shadow-sm animate-fadeIn">
          <Check className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{downloadMsg}</span>
        </div>
      )}

      {/* SCORM Inspector Drawer */}
      {inspectorOpen && (
        <div className="w-full max-w-6xl mb-4 rounded-xl border border-emerald-200 bg-white p-4 shadow-md">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                SCORM 2004 4th Edition LMS Telemetry
              </h4>
            </div>
            <span className="text-[11px] text-slate-500">
              Live CMI Telemetry (Synchronized with learner interactions)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-3">
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200">
              <div className="text-[10px] uppercase font-bold text-slate-500">cmi.completion_status</div>
              <div className={`text-xs font-bold mt-0.5 ${scormState.completionStatus === 'completed' ? 'text-emerald-600' : 'text-amber-600'}`}>
                {scormState.completionStatus}
              </div>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200">
              <div className="text-[10px] uppercase font-bold text-slate-500">cmi.success_status</div>
              <div className="text-xs font-bold text-slate-800 mt-0.5">{scormState.successStatus}</div>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200">
              <div className="text-[10px] uppercase font-bold text-slate-500">cmi.progress_measure</div>
              <div className={`text-xs font-bold mt-0.5 ${scormState.progressMeasure === '1.00' || scormState.completionStatus === 'completed' ? 'text-emerald-600' : 'text-blue-600'}`}>
                {scormState.progressMeasure === '1.00' || scormState.completionStatus === 'completed' ? '1.00 (100%)' : `${(parseFloat(scormState.progressMeasure || '0') * 100).toFixed(0)}%`}
              </div>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200">
              <div className="text-[10px] uppercase font-bold text-slate-500">cmi.score.raw</div>
              <div className="text-xs font-bold text-blue-600 mt-0.5">{scormState.scoreRaw}%</div>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200">
              <div className="text-[10px] uppercase font-bold text-slate-500">cmi.location</div>
              <div className="text-xs font-bold text-slate-800 mt-0.5">{scormState.location}</div>
            </div>
          </div>

          <div className="max-h-28 overflow-y-auto rounded-lg bg-slate-50 border border-slate-200 p-2 text-[11px] font-mono">
            {scormLogs.length === 0 ? (
              <div className="text-slate-500 py-1 text-center">
                Waiting for LMS interaction... (Navigate topics, open accordions, or answer quizzes)
              </div>
            ) : (
              scormLogs.map((log, i) => (
                <div key={i} className="flex items-center gap-2 py-0.5 text-slate-700">
                  <span className="text-slate-400">[{log.timestamp}]</span>
                  <span className="font-bold text-blue-600">{log.action}</span>
                  <span className="text-emerald-700">{log.element}</span>
                  <span className="text-slate-400">=</span>
                  <span className="text-amber-700 truncate max-w-xs">{log.value}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Main Preview Container */}
      {!effectivePath ? (
        <div className="w-full max-w-4xl h-[620px] rounded-2xl border-2 border-dashed border-slate-300 bg-white p-8 flex flex-col items-center justify-center text-center shadow-xs">
          <div className="h-16 w-16 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center mb-4 shadow-sm">
            <Upload className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">No Presentation Loaded</h3>
          <p className="text-sm text-slate-600 max-w-md mb-6 leading-relaxed">
            Upload any PowerPoint presentation (.pptx) or SCORM package (.zip) to automatically convert it into an interactive, mobile-first course with full SCORM 2004 telemetry.
          </p>
          {onOpenUpload && (
            <button
              onClick={onOpenUpload}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white font-bold text-sm shadow-lg shadow-blue-600/20 transition-all"
            >
              <Upload className="h-4 w-4" />
              <span>Upload PPTX / SCORM</span>
            </button>
          )}
        </div>
      ) : viewportMode === 'mobile' ? (
        <div className="flex flex-col items-center">
          <div className="mobile-device-frame relative shadow-2xl">
            <div className="mobile-notch">
              <div className="mobile-camera" />
            </div>
            <iframe
              key={`${currentPreviewUrl}_${reloadKey}`}
              ref={iframeRef}
              src={fullIframeSrc}
              title="Mobile Responsive Course Player"
              className="w-full h-full border-none pt-2"
              sandbox="allow-scripts allow-same-origin allow-modals allow-popups allow-popups-to-escape-sandbox allow-forms"
            />
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1 text-xs font-medium text-blue-700">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            <span>Mobile Re-imagination: Fluid micro-learning cards, sticky header, drawer navigation &amp; interactive quizzes.</span>
          </div>
        </div>
      ) : (
        /* Full Desktop Frame */
        <div className="w-full max-w-4xl h-[780px] rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden flex flex-col">
          <iframe
            key={`${currentPreviewUrl}_${reloadKey}_desk`}
            ref={iframeRef}
            src={fullIframeSrc}
            title="Desktop Presentation Deck Player"
            className="w-full h-full border-none"
            sandbox="allow-scripts allow-same-origin allow-modals allow-popups allow-popups-to-escape-sandbox allow-forms"
          />
        </div>
      )}
    </div>
  );
};
