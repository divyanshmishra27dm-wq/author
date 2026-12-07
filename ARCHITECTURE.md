# PPT-to-SCORM 2004 Converter & Interactive Course Studio — Architecture & Project Description

## 1. Project Overview

The **PPT-to-SCORM 2004 Converter & Interactive Course Studio** is a full-stack e-learning authoring and conversion platform. It transforms PowerPoint presentations (`.pptx`) and existing SCORM 2004 packages (`.zip`) into mobile-first, interactive HTML5 & SCORM 2004-compliant courses—complete with AI-assisted instructional enrichment, a live block-based Course Editor, an in-browser Image Editor with original-image caching, and a standalone SCORM 2004 runtime player.

### Key Capabilities
- **PPTX & SCORM Ingestion**: Parses `.pptx` slide decks (`python-pptx`) and existing SCORM 2004 `.zip` packages (`ingest_scorm_zip`), extracting text, speaker notes, embedded images, audio, and video, and rendering full-slide PNGs via **LibreOffice Impress** + **PyMuPDF**.
- **AI Course Enhancement**: Optionally enriches extracted slide content using a LiteLLM-compatible OpenAI endpoint (`ai_enhance_course`) to generate structured learning blocks (MCQs, flashcards, fill-in-the-blanks, match pairs, sorters, accordions, callouts, and stat tiles).
- **Live Interactive Course Editor**: Allows authors to edit chapters/topics and blocks (`CourseEditor.tsx`), reorder content, upload audio/video narration, and crop/rotate/flip/adjust images (`ImageEditorModal.tsx`) with persistent original-image caching (`imageOriginalCache.ts`).
- **Live Preview & Viewport Simulation**: Previews the generated course inside `PlayerPreview.tsx` across desktop, tablet, and mobile viewports with one-click **Save & Sync to Preview**.
- **Multi-Format Export**: Exports courses as **SCORM 2004** `.zip` packages (with `imsmanifest.xml` and `scorm2004.js` LMS API wrapper) or **standalone self-contained HTML5** files (`generate_standalone_html`).

---

## 2. System Architecture Diagram

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 1060" width="1400" height="1060" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">
  <defs>
    <filter id="shadow" x="-4%" y="-4%" width="108%" height="108%">
      <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#0f172a" flood-opacity="0.08"/>
    </filter>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#475569"/>
    </marker>
    <marker id="arrow-blue" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#2563eb"/>
    </marker>
    <marker id="arrow-pink" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#db2777"/>
    </marker>
    <marker id="arrow-orange" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#ea580c"/>
    </marker>
  </defs>
  <!-- Background -->
  <rect width="1400" height="1060" fill="#f8fafc"/>
  <!-- Title -->
  <text x="700" y="38" text-anchor="middle" font-size="22" font-weight="800" fill="#0f172a">PPT-to-SCORM 2004 Converter &amp; Interactive Course Studio — System Architecture</text>
  <text x="700" y="60" text-anchor="middle" font-size="13" fill="#64748b">React 19 + TypeScript + Vite  |  Nginx (:2927)  |  FastAPI (:8000)  |  LibreOffice + PyMuPDF + LiteLLM  |  SCORM 2004 Player</text>
  <!-- ==================== 1. CLIENT BROWSER ==================== -->
  <rect x="40" y="82" width="1320" height="225" rx="14" fill="#eff6ff" stroke="#3b82f6" stroke-width="2" filter="url(#shadow)"/>
  <rect x="40" y="82" width="1320" height="34" rx="14" fill="#2563eb"/>
  <rect x="40" y="102" width="1320" height="14" fill="#2563eb"/>
  <text x="60" y="104" font-size="14" font-weight="700" fill="#ffffff">Client Browser — React 19 + TypeScript + Vite + Tailwind CSS</text>
  <!-- AuthGate & AppShell -->
  <rect x="65" y="135" width="175" height="66" rx="8" fill="#ffffff" stroke="#60a5fa" stroke-width="1.5" filter="url(#shadow)"/>
  <text x="152" y="162" text-anchor="middle" font-size="13" font-weight="700" fill="#1e3a8a">AuthGate.tsx</text>
  <text x="152" y="181" text-anchor="middle" font-size="11" fill="#475569">Access Key Login</text>
  <rect x="65" y="220" width="175" height="68" rx="8" fill="#ffffff" stroke="#3b82f6" stroke-width="2" filter="url(#shadow)"/>
  <text x="152" y="248" text-anchor="middle" font-size="13" font-weight="700" fill="#1e3a8a">App.tsx</text>
  <text x="152" y="267" text-anchor="middle" font-size="11" fill="#475569">State, Undo History, Sync</text>
  <line x1="152" y1="201" x2="152" y2="218" stroke="#2563eb" stroke-width="1.8" marker-end="url(#arrow-blue)"/>
  <!-- Header -->
  <rect x="275" y="135" width="195" height="66" rx="8" fill="#ffffff" stroke="#60a5fa" stroke-width="1.5" filter="url(#shadow)"/>
  <text x="372" y="162" text-anchor="middle" font-size="13" font-weight="700" fill="#1e3a8a">Header.tsx</text>
  <text x="372" y="181" text-anchor="middle" font-size="11" fill="#475569">Nav &amp; Viewport Switcher</text>
  <!-- FileUpload -->
  <rect x="275" y="220" width="195" height="68" rx="8" fill="#ffffff" stroke="#60a5fa" stroke-width="1.5" filter="url(#shadow)"/>
  <text x="372" y="248" text-anchor="middle" font-size="13" font-weight="700" fill="#1e3a8a">FileUpload.tsx</text>
  <text x="372" y="267" text-anchor="middle" font-size="11" fill="#475569">PPTX / SCORM ZIP Upload</text>
  <!-- PlayerPreview -->
  <rect x="500" y="135" width="220" height="66" rx="8" fill="#ffffff" stroke="#60a5fa" stroke-width="1.5" filter="url(#shadow)"/>
  <text x="610" y="162" text-anchor="middle" font-size="13" font-weight="700" fill="#1e3a8a">PlayerPreview.tsx</text>
  <text x="610" y="181" text-anchor="middle" font-size="11" fill="#475569">Iframe Preview &amp; Course Picker</text>
  <!-- CourseEditor -->
  <rect x="500" y="220" width="220" height="68" rx="8" fill="#ffffff" stroke="#60a5fa" stroke-width="1.5" filter="url(#shadow)"/>
  <text x="610" y="248" text-anchor="middle" font-size="13" font-weight="700" fill="#1e3a8a">CourseEditor.tsx</text>
  <text x="610" y="267" text-anchor="middle" font-size="11" fill="#475569">Chapters, Blocks &amp; Media UI</text>
  <!-- ImageEditorModal -->
  <rect x="755" y="135" width="265" height="66" rx="8" fill="#ffffff" stroke="#60a5fa" stroke-width="1.5" filter="url(#shadow)"/>
  <text x="887" y="162" text-anchor="middle" font-size="13" font-weight="700" fill="#1e3a8a">ImageEditorModal.tsx</text>
  <text x="887" y="181" text-anchor="middle" font-size="11" fill="#475569">Canvas Crop, Rotate, Flip &amp; Adjust</text>
  <!-- imageOriginalCache -->
  <rect x="755" y="220" width="265" height="68" rx="8" fill="#ffffff" stroke="#60a5fa" stroke-width="1.5" filter="url(#shadow)"/>
  <text x="887" y="248" text-anchor="middle" font-size="13" font-weight="700" fill="#1e3a8a">imageOriginalCache.ts</text>
  <text x="887" y="267" text-anchor="middle" font-size="11" fill="#475569">localStorage Map + Cache API Blob</text>
  <!-- ExportModal -->
  <rect x="1060" y="172" width="270" height="76" rx="8" fill="#ffffff" stroke="#60a5fa" stroke-width="1.5" filter="url(#shadow)"/>
  <text x="1195" y="203" text-anchor="middle" font-size="13" font-weight="700" fill="#1e3a8a">ExportModal.tsx</text>
  <text x="1195" y="223" text-anchor="middle" font-size="11" fill="#475569">SCORM 2004 .zip &amp; Standalone .html</text>
  <!-- Internal Client Arrows -->
  <line x1="240" y1="240" x2="273" y2="178" stroke="#2563eb" stroke-width="1.5" marker-end="url(#arrow-blue)"/>
  <line x1="240" y1="254" x2="273" y2="254" stroke="#2563eb" stroke-width="1.5" marker-end="url(#arrow-blue)"/>
  <line x1="240" y1="254" x2="498" y2="254" stroke="#2563eb" stroke-width="1.5" marker-end="url(#arrow-blue)"/>
  <line x1="470" y1="168" x2="498" y2="168" stroke="#2563eb" stroke-width="1.5" marker-end="url(#arrow-blue)"/>
  <line x1="720" y1="245" x2="753" y2="175" stroke="#2563eb" stroke-width="1.5" marker-end="url(#arrow-blue)"/>
  <line x1="887" y1="201" x2="887" y2="218" stroke="#2563eb" stroke-width="1.5" marker-end="url(#arrow-blue)"/>
  <line x1="887" y1="220" x2="887" y2="203" stroke="#2563eb" stroke-width="1.5" marker-end="url(#arrow-blue)"/>
  <!-- ==================== 2. DOCKER CONTAINER ==================== -->
  <rect x="40" y="345" width="1020" height="685" rx="14" fill="#ffffff" stroke="#94a3b8" stroke-width="2" stroke-dasharray="8 4" filter="url(#shadow)"/>
  <text x="60" y="370" font-size="14" font-weight="800" fill="#334155">Docker Container (Dockerfile — Node 22 Builder + Python 3.11 Runtime, Port 2927 Exposed)</text>
  <!-- Nginx Reverse Proxy -->
  <rect x="65" y="388" width="970" height="72" rx="10" fill="#f0fdf4" stroke="#22c55e" stroke-width="2" filter="url(#shadow)"/>
  <text x="550" y="416" text-anchor="middle" font-size="14" font-weight="800" fill="#14532d">Nginx Reverse Proxy (nginx.conf :2927)</text>
  <text x="550" y="438" text-anchor="middle" font-size="12" fill="#166534">Serves compiled dist/ SPA  |  /api/* proxy_pass -&gt; 127.0.0.1:8000  |  /media &amp; /slides static + Range support</text>
  <!-- Arrow Browser <-> Nginx -->
  <line x1="550" y1="307" x2="550" y2="385" stroke="#475569" stroke-width="2" marker-end="url(#arrow)" marker-start="url(#arrow)"/>
  <rect x="455" y="328" width="190" height="22" rx="4" fill="#f8fafc"/>
  <text x="550" y="343" text-anchor="middle" font-size="11" font-weight="600" fill="#334155">HTTP / JSON / FormData (X-Access-Key)</text>
  <!-- FastAPI Backend -->
  <rect x="65" y="492" width="460" height="330" rx="12" fill="#fefce8" stroke="#eab308" stroke-width="2" filter="url(#shadow)"/>
  <rect x="65" y="492" width="460" height="32" rx="12" fill="#ca8a04"/>
  <rect x="65" y="510" width="460" height="14" fill="#ca8a04"/>
  <text x="295" y="513" text-anchor="middle" font-size="13" font-weight="700" fill="#ffffff">FastAPI Backend (server.py :8000 via Uvicorn)</text>
  <rect x="85" y="538" width="420" height="48" rx="8" fill="#ffffff" stroke="#eab308" stroke-width="1.5"/>
  <text x="295" y="559" text-anchor="middle" font-size="12" font-weight="700" fill="#713f12">verify_auth_middleware</text>
  <text x="295" y="575" text-anchor="middle" font-size="11" fill="#57534e">Validates X-Access-Key / access_key on /api/* (except /api/health)</text>
  <rect x="85" y="600" width="202" height="64" rx="8" fill="#ffffff" stroke="#eab308" stroke-width="1.5"/>
  <text x="186" y="623" text-anchor="middle" font-size="12" font-weight="700" fill="#713f12">Course &amp; Media API</text>
  <text x="186" y="640" text-anchor="middle" font-size="10.5" fill="#57534e">/api/course, /api/courses,</text>
  <text x="186" y="654" text-anchor="middle" font-size="10.5" fill="#57534e">/api/course/update, /api/media</text>
  <rect x="303" y="600" width="202" height="64" rx="8" fill="#ffffff" stroke="#eab308" stroke-width="1.5"/>
  <text x="404" y="623" text-anchor="middle" font-size="12" font-weight="700" fill="#713f12">Upload &amp; Convert API</text>
  <text x="404" y="640" text-anchor="middle" font-size="10.5" fill="#57534e">/api/convert, /api/upload_scorm,</text>
  <text x="404" y="654" text-anchor="middle" font-size="10.5" fill="#57534e">/api/upload_audio, /api/upload_video</text>
  <rect x="85" y="678" width="202" height="62" rx="8" fill="#ffffff" stroke="#eab308" stroke-width="1.5"/>
  <text x="186" y="700" text-anchor="middle" font-size="12" font-weight="700" fill="#713f12">Export API</text>
  <text x="186" y="716" text-anchor="middle" font-size="10.5" fill="#57534e">/api/course/export_scorm, export_html,</text>
  <text x="186" y="730" text-anchor="middle" font-size="10.5" fill="#57534e">/api/course/download_scorm</text>
  <rect x="303" y="678" width="202" height="62" rx="8" fill="#ffffff" stroke="#eab308" stroke-width="1.5"/>
  <text x="404" y="700" text-anchor="middle" font-size="12" font-weight="700" fill="#713f12">Media &amp; Range Server</text>
  <text x="404" y="716" text-anchor="middle" font-size="10.5" fill="#57534e">/media/*, /slides/*,</text>
  <text x="404" y="730" text-anchor="middle" font-size="10.5" fill="#57534e">/scorm_player/* (HTTP 206)</text>
  <rect x="85" y="754" width="420" height="52" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="1"/>
  <text x="295" y="776" text-anchor="middle" font-size="11.5" font-weight="700" fill="#713f12">Healthcheck &amp; SPA Fallback</text>
  <text x="295" y="793" text-anchor="middle" font-size="10.5" fill="#57534e">GET /api/health  |  GET /{full_path} -&gt; dist/index.html</text>
  <!-- Arrow Nginx -> FastAPI -->
  <line x1="295" y1="460" x2="295" y2="490" stroke="#475569" stroke-width="1.8" marker-end="url(#arrow)"/>
  <!-- Conversion & Packaging Engine -->
  <rect x="555" y="492" width="480" height="330" rx="12" fill="#fff7ed" stroke="#f97316" stroke-width="2" filter="url(#shadow)"/>
  <rect x="555" y="492" width="480" height="32" rx="12" fill="#ea580c"/>
  <rect x="555" y="510" width="480" height="14" fill="#ea580c"/>
  <text x="795" y="513" text-anchor="middle" font-size="13" font-weight="700" fill="#ffffff">Conversion &amp; Packaging Engine (converter.py)</text>
  <rect x="575" y="540" width="212" height="60" rx="8" fill="#ffffff" stroke="#fb923c" stroke-width="1.5"/>
  <text x="681" y="564" text-anchor="middle" font-size="12" font-weight="700" fill="#7c2d12">extract_all_media_from_pptx</text>
  <text x="681" y="582" text-anchor="middle" font-size="11" fill="#57534e">python-pptx (Images, Audio, Video)</text>
  <rect x="803" y="540" width="212" height="60" rx="8" fill="#ffffff" stroke="#fb923c" stroke-width="1.5"/>
  <text x="909" y="564" text-anchor="middle" font-size="12" font-weight="700" fill="#7c2d12">render_full_slide_images</text>
  <text x="909" y="582" text-anchor="middle" font-size="11" fill="#57534e">LibreOffice Impress + PyMuPDF</text>
  <rect x="575" y="616" width="212" height="60" rx="8" fill="#ffffff" stroke="#fb923c" stroke-width="1.5"/>
  <text x="681" y="640" text-anchor="middle" font-size="12" font-weight="700" fill="#7c2d12">parse_pptx_into_course</text>
  <text x="681" y="658" text-anchor="middle" font-size="11" fill="#57534e">Chapters, Blocks &amp; Speaker Notes</text>
  <rect x="803" y="616" width="212" height="60" rx="8" fill="#ffffff" stroke="#ec4899" stroke-width="1.5"/>
  <text x="909" y="640" text-anchor="middle" font-size="12" font-weight="700" fill="#831843">ai_enhance_course</text>
  <text x="909" y="658" text-anchor="middle" font-size="11" fill="#57534e">MCQs, Flashcards, Match, Sorter</text>
  <rect x="575" y="692" width="212" height="58" rx="8" fill="#ffffff" stroke="#fb923c" stroke-width="1.5"/>
  <text x="681" y="715" text-anchor="middle" font-size="12" font-weight="700" fill="#7c2d12">ingest_scorm_zip</text>
  <text x="681" y="733" text-anchor="middle" font-size="11" fill="#57534e">Import Existing SCORM 2004 ZIP</text>
  <rect x="803" y="692" width="212" height="58" rx="8" fill="#ffffff" stroke="#fb923c" stroke-width="1.5"/>
  <text x="909" y="715" text-anchor="middle" font-size="12" font-weight="700" fill="#7c2d12">generate_standalone_html</text>
  <text x="909" y="733" text-anchor="middle" font-size="11" fill="#57534e">Single-File HTML5 Course</text>
  <rect x="575" y="762" width="440" height="46" rx="8" fill="#ffedd5" stroke="#ea580c" stroke-width="1.5"/>
  <text x="795" y="783" text-anchor="middle" font-size="12" font-weight="700" fill="#7c2d12">build_scorm2004_zip</text>
  <text x="795" y="799" text-anchor="middle" font-size="10.5" fill="#57534e">Bundles imsmanifest.xml + scorm_player + courseData + media into SCORM 2004 .zip</text>
  <!-- Arrow FastAPI -> Converter -->
  <line x1="525" y1="632" x2="553" y2="632" stroke="#ea580c" stroke-width="2" marker-end="url(#arrow-orange)"/>
  <line x1="525" y1="709" x2="553" y2="709" stroke="#ea580c" stroke-width="2" marker-end="url(#arrow-orange)"/>
  <!-- Filesystem Storage -->
  <rect x="65" y="852" width="970" height="158" rx="12" fill="#faf5ff" stroke="#a855f7" stroke-width="2" filter="url(#shadow)"/>
  <rect x="65" y="852" width="970" height="30" rx="12" fill="#9333ea"/>
  <rect x="65" y="868" width="970" height="14" fill="#9333ea"/>
  <text x="550" y="872" text-anchor="middle" font-size="13" font-weight="700" fill="#ffffff">Filesystem Storage (public/ &amp; dist/)</text>
  <rect x="85" y="898" width="175" height="94" rx="8" fill="#ffffff" stroke="#c084fc" stroke-width="1.5"/>
  <text x="172" y="925" text-anchor="middle" font-size="12" font-weight="700" fill="#581c87">public/courses/</text>
  <text x="172" y="945" text-anchor="middle" font-size="11" fill="#475569">Course JSON, HTML</text>
  <text x="172" y="962" text-anchor="middle" font-size="11" fill="#475569">&amp; SCORM .zip files</text>
  <rect x="276" y="898" width="175" height="94" rx="8" fill="#ffffff" stroke="#c084fc" stroke-width="1.5"/>
  <text x="363" y="925" text-anchor="middle" font-size="12" font-weight="700" fill="#581c87">public/media/</text>
  <text x="363" y="945" text-anchor="middle" font-size="11" fill="#475569">Extracted &amp; Uploaded</text>
  <text x="363" y="962" text-anchor="middle" font-size="11" fill="#475569">Images, Audio, Video</text>
  <rect x="467" y="898" width="175" height="94" rx="8" fill="#ffffff" stroke="#c084fc" stroke-width="1.5"/>
  <text x="554" y="925" text-anchor="middle" font-size="12" font-weight="700" fill="#581c87">public/slides/</text>
  <text x="554" y="945" text-anchor="middle" font-size="11" fill="#475569">Rendered Full-Slide</text>
  <text x="554" y="962" text-anchor="middle" font-size="11" fill="#475569">PNGs (LibreOffice)</text>
  <rect x="658" y="898" width="185" height="94" rx="8" fill="#ffffff" stroke="#c084fc" stroke-width="1.5"/>
  <text x="750" y="925" text-anchor="middle" font-size="12" font-weight="700" fill="#581c87">public/scorm_player/</text>
  <text x="750" y="945" text-anchor="middle" font-size="11" fill="#475569">app.js, scorm2004.js,</text>
  <text x="750" y="962" text-anchor="middle" font-size="11" fill="#475569">style.css, index.html</text>
  <rect x="859" y="898" width="156" height="94" rx="8" fill="#ffffff" stroke="#c084fc" stroke-width="1.5"/>
  <text x="937" y="925" text-anchor="middle" font-size="12" font-weight="700" fill="#581c87">ref_scorm/</text>
  <text x="937" y="945" text-anchor="middle" font-size="11" fill="#475569">Base SCORM 2004</text>
  <text x="937" y="962" text-anchor="middle" font-size="11" fill="#475569">Manifest Templates</text>
  <!-- Arrows to Storage -->
  <line x1="295" y1="822" x2="295" y2="850" stroke="#475569" stroke-width="1.8" marker-end="url(#arrow)"/>
  <line x1="795" y1="822" x2="795" y2="850" stroke="#475569" stroke-width="1.8" marker-end="url(#arrow)"/>
  <!-- ==================== 3. EXTERNAL SYSTEMS ==================== -->
  <!-- LiteLLM -->
  <rect x="1095" y="590" width="265" height="115" rx="12" fill="#fdf2f8" stroke="#ec4899" stroke-width="2" filter="url(#shadow)"/>
  <rect x="1095" y="590" width="265" height="30" rx="12" fill="#db2777"/>
  <rect x="1095" y="606" width="265" height="14" fill="#db2777"/>
  <text x="1227" y="610" text-anchor="middle" font-size="13" font-weight="700" fill="#ffffff">LiteLLM / Azure GPT API</text>
  <text x="1227" y="646" text-anchor="middle" font-size="12" font-weight="600" fill="#831843">AI Content Enrichment</text>
  <text x="1227" y="666" text-anchor="middle" font-size="11" fill="#64748b">LITELLM_URL &amp; LITELLM_API_KEY</text>
  <text x="1227" y="684" text-anchor="middle" font-size="11" fill="#64748b">HTTPS Chat Completions</text>
  <line x1="1015" y1="646" x2="1093" y2="646" stroke="#db2777" stroke-width="2" marker-end="url(#arrow-pink)" marker-start="url(#arrow-pink)"/>
  <!-- External LMS -->
  <rect x="1095" y="370" width="265" height="115" rx="12" fill="#fdf2f8" stroke="#ec4899" stroke-width="2" filter="url(#shadow)"/>
  <rect x="1095" y="370" width="265" height="30" rx="12" fill="#db2777"/>
  <rect x="1095" y="386" width="265" height="14" fill="#db2777"/>
  <text x="1227" y="390" text-anchor="middle" font-size="13" font-weight="700" fill="#ffffff">External LMS</text>
  <text x="1227" y="426" text-anchor="middle" font-size="12" font-weight="600" fill="#831843">SCORM 2004 Runtime</text>
  <text x="1227" y="446" text-anchor="middle" font-size="11" fill="#64748b">Imports exported .zip / .html</text>
  <text x="1227" y="464" text-anchor="middle" font-size="11" fill="#64748b">Tracks completion &amp; quiz scores</text>
  <line x1="1227" y1="248" x2="1227" y2="368" stroke="#db2777" stroke-width="2" marker-end="url(#arrow-pink)"/>
  <rect x="1155" y="315" width="144" height="20" rx="4" fill="#f8fafc"/>
  <text x="1227" y="329" text-anchor="middle" font-size="11" font-weight="600" fill="#831843">Downloads .zip / .html</text>
</svg>

<details>
<summary>View Editable Mermaid Source</summary>

```mermaid
flowchart TB
    %% Styling
    classDef client fill:#eff6ff,stroke:#3b82f6,stroke-width:1.5px,color:#1e3a8a
    classDef proxy fill:#f0fdf4,stroke:#22c55e,stroke-width:1.5px,color:#14532d
    classDef backend fill:#fefce8,stroke:#eab308,stroke-width:1.5px,color:#713f12
    classDef engine fill:#fff7ed,stroke:#f97316,stroke-width:1.5px,color:#7c2d12
    classDef storage fill:#faf5ff,stroke:#a855f7,stroke-width:1.5px,color:#581c87
    classDef external fill:#fdf2f8,stroke:#ec4899,stroke-width:1.5px,color:#831843

    subgraph Browser["Client Browser (React 19 + TypeScript + Vite + Tailwind CSS)"]
        direction TB
        AuthGate["AuthGate.tsx\n(Access Key Login)"]:::client
        AppShell["App.tsx\n(State, Undo History, Sync)"]:::client
        Header["Header.tsx\n(Nav, Viewport Switcher)"]:::client
        FileUpload["FileUpload.tsx\n(PPTX / SCORM Upload)"]:::client
        PlayerPreview["PlayerPreview.tsx\n(Iframe Preview + Course Switcher)"]:::client
        CourseEditor["CourseEditor.tsx\n(Chapters, Blocks, Media Controls)"]:::client
        ImageEditor["ImageEditorModal.tsx\n(HTML5 Canvas Crop / Rotate / Adjust)"]:::client
        OrigCache["imageOriginalCache.ts\n(localStorage Map + Cache API Blob)"]:::client
        ExportModal["ExportModal.tsx\n(SCORM 2004 ZIP / HTML Export)"]:::client

        AuthGate --> AppShell
        AppShell --> Header
        AppShell --> FileUpload
        AppShell --> PlayerPreview
        AppShell --> CourseEditor
        AppShell --> ExportModal
        CourseEditor --> ImageEditor
        ImageEditor <--> OrigCache
    end

    subgraph Container["Docker Container (Port 2927 Exposed)"]
        direction TB
        Nginx["Nginx Reverse Proxy\n(nginx.conf :2927)\nStatic dist/ + /media + /slides + /api Proxy"]:::proxy

        subgraph FastAPI["FastAPI Backend (server.py :8000 via Uvicorn)"]
            direction TB
            AuthMW["verify_auth_middleware\n(X-Access-Key / access_key)"]:::backend
            MediaRouter["Media & Range Server\n/media/*, /slides/*, /scorm_player/*"]:::backend
            CourseAPI["Course API\n/api/course, /api/courses,\n/api/course/update, /api/media"]:::backend
            UploadAPI["Upload & Convert API\n/api/convert, /api/upload_scorm,\n/api/upload_audio, /api/upload_video"]:::backend
            ExportAPI["Export API\n/api/course/export_scorm,\n/api/course/export_html,\n/api/course/download_scorm"]:::backend

            AuthMW --> CourseAPI
            AuthMW --> UploadAPI
            AuthMW --> ExportAPI
        end

        subgraph Converter["Conversion & Packaging Engine (converter.py)"]
            direction TB
            MediaExtract["extract_all_media_from_pptx\n(python-pptx)"]:::engine
            SlideRender["render_full_slide_images\n(LibreOffice Impress + PyMuPDF)"]:::engine
            CourseParse["parse_pptx_into_course /\nparse_day3_vo_course"]:::engine
            AIEnhance["ai_enhance_course\n(Structured Interactive Blocks)"]:::engine
            ScormIngest["ingest_scorm_zip\n(Parse Existing SCORM ZIP)"]:::engine
            HtmlGen["generate_standalone_html\n(Single-File HTML5 Course)"]:::engine
            ScormZip["build_scorm2004_zip\n(imsmanifest.xml + Media + Player)"]:::engine
        end

        subgraph Storage["Filesystem Storage (public/ & dist/)"]
            direction LR
            CoursesDir[("public/courses/\nJSON & Course HTML")]:::storage
            MediaDir[("public/media/\nImages, Audio, Video")]:::storage
            SlidesDir[("public/slides/\nRendered Slide PNGs")]:::storage
            PlayerDir[("public/scorm_player/\napp.js, scorm2004.js, style.css")]:::storage
            RefScorm[("ref_scorm/\nBase SCORM Templates")]:::storage
        end
    end

    LiteLLM["LiteLLM / Azure GPT API\n(LITELLM_URL & LITELLM_API_KEY)"]:::external
    LMS["External LMS\n(SCORM 2004 Runtime)"]:::external

    %% Connections
    Browser <-->|"HTTP / JSON / FormData\n(X-Access-Key)"| Nginx
    Nginx -->|"/api/* proxy_pass"| FastAPI
    Nginx -->|"Static files & Range requests"| Storage

    UploadAPI --> MediaExtract
    UploadAPI --> SlideRender
    UploadAPI --> CourseParse
    UploadAPI --> AIEnhance
    UploadAPI --> ScormIngest
    AIEnhance <-->|"HTTPS Chat Completions"| LiteLLM

    CourseAPI <--> CoursesDir
    CourseAPI --> MediaDir
    MediaRouter --> MediaDir
    MediaRouter --> SlidesDir

    ExportAPI --> HtmlGen
    ExportAPI --> ScormZip
    HtmlGen --> PlayerDir
    ScormZip --> PlayerDir
    ScormZip --> RefScorm
    ScormZip --> MediaDir

    ExportModal -->|"Downloads .zip / .html"| LMS
```

</details>

---

## 3. Core Workflows & Data Flows

### 3.1 PPTX-to-Course Conversion Pipeline
1. **Upload**: The user uploads a `.pptx` file in `FileUpload.tsx`, which sends a `POST /api/convert` multipart request.
2. **Slide Rendering**: `render_full_slide_images` converts the deck to PDF via `libreoffice-impress` and rasterizes slides to PNGs using `PyMuPDF` (`fitz`).
3. **Media & Text Extraction**: `extract_all_media_from_pptx` extracts embedded images, audio, and video into `public/media/`. `parse_pptx_into_course` (or `parse_day3_vo_course`) structures slides, titles, bullets, and speaker notes into `CourseChapter` and `ChapterBlock` objects.
4. **AI Enrichment**: `ai_enhance_course` calls the configured LiteLLM endpoint (`LITELLM_URL` / `LITELLM_MODEL`) to enrich content with interactive widgets (MCQs, flashcards, match pairs, sorters, fill-in-the-blanks, callouts).
5. **Persistence**: The backend writes the generated HTML, course data JS/JSON, and media assets to `public/` and returns the `previewUrl` and structured `RichCourseData`.

### 3.2 Course Editing & Image Cache Flow
1. **Editing**: `CourseEditor.tsx` manages chapter/block editing with undo history tracked in `App.tsx`.
2. **Audio/Video Uploads**: Audio (`POST /api/upload_audio`) and video (`POST /api/upload_video`) files are saved to `public/media/` and streamed with HTTP `206 Partial Content` range support.
3. **Image Crop, Rotate & Original Cache**:
   - Clicking **Crop & Rotate** on any placed image opens `ImageEditorModal.tsx`, which renders the image on an HTML5 `<canvas>` with interactive drag/resize crop handles, aspect ratio presets (`Free`, `16:9`, `4:3`, `3:2`, `1:1`), `±90°` + fine (`-45°` to `+45°`) rotation, horizontal/vertical flip, and brightness/contrast/saturation sliders.
   - Before saving an edited image, `imageOriginalCache.ts` stores the root original image URL mapping in `localStorage` (`course_editor_original_image_map`) and caches the original `Blob` in the browser Cache API (`course-editor-original-images-v1`), alongside `originalImageSrc` on the `ChapterBlock`.
   - Clicking **Restore Original** (in `SectionImageControl` or **Revert to Original** in `ImageEditorModal`) restores the uncropped original image.
4. **Sync to Preview**: Clicking **Save & Sync to Preview** posts the updated `RichCourseData` to `POST /api/course/update`, regenerating the preview HTML and refreshing the `PlayerPreview.tsx` iframe.

### 3.3 SCORM 2004 & HTML5 Export
- **SCORM 2004 ZIP (`POST /api/course/export_scorm`)**: `build_scorm2004_zip` bundles `public/scorm_player/` (`index.html`, `css/style.css`, `js/app.js`, `js/scorm2004.js`), `imsmanifest.xml`, the serialized course data, and referenced media into a `.zip` ready for any SCORM 2004 LMS.
- **Standalone HTML (`POST /api/course/export_html`)**: `generate_standalone_html` inlines styles, scripts, and course data into a portable `.html` file.

---

## 4. Directory & Module Reference

| Path | Role |
| :--- | :--- |
| `src/App.tsx` | Root React application state, tab switching (`preview` / `editor`), undo history, and API sync. |
| `src/components/AuthGate.tsx` | Password/access-key gate storing auth headers for `/api/*` requests. |
| `src/components/Header.tsx` | Top navigation bar, upload/export triggers, and desktop/tablet/mobile viewport toggles. |
| `src/components/FileUpload.tsx` | Drag-and-drop uploader for `.pptx` presentations and `.zip` SCORM packages. |
| `src/components/PlayerPreview.tsx` | Responsive iframe previewer and course selector backed by `/api/courses`. |
| `src/components/CourseEditor.tsx` | Full block-level editor (text, headings, lists, stats, callouts, quizzes, flashcards, audio, video, images). |
| `src/components/ImageEditorModal.tsx` | Canvas-based image crop, rotation, flip, and color adjustment modal. |
| `src/utils/imageOriginalCache.ts` | Persistent `localStorage` + browser Cache API store for restoring original uncropped images. |
| `src/components/ExportModal.tsx` | Export dialog for downloading SCORM 2004 `.zip` or standalone `.html`. |
| `src/types/course.ts` | TypeScript interfaces (`RichCourseData`, `CourseChapter`, `ChapterBlock`, interactive block types). |
| `src/utils/apiConfig.ts` | API base URL resolution and `X-Access-Key` header helper. |
| `server.py` | FastAPI server with auth middleware, media range streaming, upload, conversion, and export endpoints. |
| `converter.py` | Core Python engine for PPTX parsing, LibreOffice slide rendering, LiteLLM AI enhancement, HTML generation, and SCORM 2004 packaging/ingestion. |
| `public/scorm_player/` | Mobile-first HTML5/JS SCORM 2004 runtime player (`app.js`, `scorm2004.js`, `style.css`, `imsmanifest.xml`). |
| `Dockerfile` & `docker-compose.yml` | Multi-stage build (Node 22 frontend build + Python 3.11 runtime with LibreOffice Impress, Nginx on `2927`, and Uvicorn on `8000`). |
| `nginx.conf` | Reverse proxy routing `/api/*` to FastAPI (`8000`), serving `dist/` static assets, and handling `/media` and `/slides`. |

---

## 5. Tech Stack Summary

- **Frontend**: React 19, TypeScript 5.7, Vite 6, Tailwind CSS 4, Lucide React, JSZip
- **Backend**: Python 3.11, FastAPI, Uvicorn, `python-pptx`, PyMuPDF (`fitz`), `python-multipart`, Requests
- **Document & AI Tooling**: LibreOffice Impress (headless slide rendering), LiteLLM / Azure OpenAI-compatible API
- **Infrastructure**: Docker (multi-stage), Nginx (`2927`), FastAPI (`8000`), SCORM 2004 (`API_1484_11`)
