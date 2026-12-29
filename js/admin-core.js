/**
 * PixKit Fleet HQ — Master Admin Command Center Logic
 * Controls state persistence, REST API synchronization, PIN lock, kill switches,
 * feature flags, and supporter moderation.
 */

(function () {
  'use strict';

  const DEFAULT_PIN = '7492';
  const PIN_STORAGE_KEY = 'pixkit_admin_pin_hash';
  const SESSION_AUTH_KEY = 'pixkit_admin_authenticated';
  const API_ENDPOINT = '/api/status';
  const SUPPORTERS_API = '/api/supporters';

  // Global Firebase Realtime Database Configuration
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDCueyN5HjZWuCFuXbVcV5v27QhM3jC0vw",
    authDomain: "pixkit-a7862.firebaseapp.com",
    databaseURL: "https://pixkit-a7862-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "pixkit-a7862",
    storageBucket: "pixkit-a7862.firebasestorage.app",
    messagingSenderId: "704646920606",
    appId: "1:704646920606:web:f50077d6ab0a913bb2fe8f"
  };

  let rtdbInstance = null;
  function getRTDB() {
    if (rtdbInstance) return rtdbInstance;
    try {
      if (typeof firebase !== 'undefined') {
        if (!firebase.apps || !firebase.apps.length) {
          firebase.initializeApp(FIREBASE_CONFIG);
        }
        rtdbInstance = firebase.database();
        return rtdbInstance;
      }
    } catch (_) {}
    return null;
  }

  let currentEnteredPin = '';
  let ecosystemState = null;
  window.__getEcosystemState = () => ecosystemState;
  let supportersData = [];

  // =========================================================================
  // 0. Theme Management (PixKit Light / Dark System & View Transition Ripple)
  // =========================================================================
  const THEME_STORAGE_KEY = 'pixkit_admin_theme';

  function applyAdminTheme(theme) {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (_) {}
    updateThemeIcon(theme);
  }

  function updateThemeIcon(theme) {
    const btn = document.getElementById('adminThemeToggleBtn');
    if (!btn) return;
    if (theme === 'dark') {
      btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
      btn.title = "Switch to Light Mode (Press 'T')";
      btn.setAttribute('aria-label', 'Switch to Light Mode');
    } else {
      btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
      btn.title = "Switch to Dark Mode (Press 'T')";
      btn.setAttribute('aria-label', 'Switch to Dark Mode');
    }
  }

  window.toggleAdminTheme = function (event) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const nextTheme = isDark ? 'light' : 'dark';

    const btn = document.getElementById('adminThemeToggleBtn');
    const rect = btn?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : (event?.clientX ?? window.innerWidth / 2);
    const y = rect ? rect.top + rect.height / 2 : (event?.clientY ?? window.innerHeight / 2);

    if (!document.startViewTransition) {
      applyAdminTheme(nextTheme);
      return;
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => {
      applyAdminTheme(nextTheme);
    });

    transition.ready.then(() => {
      const clipPath = [
        `circle(0px at ${x}px ${y}px)`,
        `circle(${endRadius}px at ${x}px ${y}px)`
      ];
      document.documentElement.animate(
        { clipPath: clipPath },
        {
          duration: 350,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    });
  };

  // Keyboard shortcut: Press 'T' to toggle theme anytime
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 't' || e.key === 'T') {
      window.toggleAdminTheme();
    }
  });

  // Apply saved theme immediately on script execution (defaults to Antigravity Dark)
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
    applyAdminTheme(savedTheme);
  } catch (_) {}

  // =========================================================================
  // 1. PIN Security & Lock Screen
  // =========================================================================

  function getStoredPin() {
    try {
      return localStorage.getItem(PIN_STORAGE_KEY) || DEFAULT_PIN;
    } catch (_) {
      return DEFAULT_PIN;
    }
  }

  function checkSessionAuth() {
    try {
      return sessionStorage.getItem(SESSION_AUTH_KEY) === 'true';
    } catch (_) {
      return false;
    }
  }

  window.handleNumpadPress = function (val) {
    if (val === 'C') {
      currentEnteredPin = '';
    } else if (val === 'DEL') {
      currentEnteredPin = currentEnteredPin.slice(0, -1);
    } else if (currentEnteredPin.length < 4) {
      currentEnteredPin += val;
    }

    updatePinDots();

    if (currentEnteredPin.length === 4) {
      setTimeout(verifyPin, 150);
    }
  };

  function updatePinDots() {
    const dots = document.querySelectorAll('.pin-dot');
    dots.forEach((dot, idx) => {
      if (idx < currentEnteredPin.length) {
        dot.classList.add('filled');
      } else {
        dot.classList.remove('filled');
      }
    });
  }

  function verifyPin() {
    const correctPin = getStoredPin();
    if (currentEnteredPin === correctPin) {
      try {
        sessionStorage.setItem(SESSION_AUTH_KEY, 'true');
      } catch (_) {}
      const lockScreen = document.getElementById('adminLockScreen');
      if (lockScreen) {
        lockScreen.style.display = 'none';
      }
      currentEnteredPin = '';
      updatePinDots();
      showToast('Welcome to PixKit Admin', 'success');
      initDashboard();
    } else {
      const lockBox = document.querySelector('.admin-lock-box');
      if (lockBox) {
        lockBox.style.animation = 'shake 0.3s ease';
        setTimeout(() => { lockBox.style.animation = ''; }, 350);
      }
      currentEnteredPin = '';
      updatePinDots();
      alert('Incorrect PIN. (Default is 7492)');
    }
  }

  window.lockAdminSession = function () {
    try {
      sessionStorage.removeItem(SESSION_AUTH_KEY);
    } catch (_) {}
    const lockScreen = document.getElementById('adminLockScreen');
    if (lockScreen) {
      lockScreen.style.display = 'flex';
    }
    currentEnteredPin = '';
    updatePinDots();
  };

  window.saveNewPin = function () {
    const input = document.getElementById('newPinInput');
    const newPin = input?.value?.trim();
    if (!newPin || !/^\d{4}$/.test(newPin)) {
      alert('Please enter a valid 4-digit numeric PIN (e.g. 1234).');
      return;
    }
    try {
      localStorage.setItem(PIN_STORAGE_KEY, newPin);
      if (input) input.value = '';
      showToast('Master Security PIN updated successfully.', 'success');
    } catch (e) {
      alert('Could not save PIN to storage: ' + e.message);
    }
  };

  window.resetDefaultPin = function () {
    if (confirm('Reset master security PIN back to default (7492)?')) {
      try {
        localStorage.removeItem(PIN_STORAGE_KEY);
        const input = document.getElementById('newPinInput');
        if (input) input.value = '';
        showToast('Security PIN reset to default (7492).', 'info');
      } catch (e) {
        alert('Could not reset PIN: ' + e.message);
      }
    }
  };

  window.copySdkSnippet = function () {
    const snippet = `<script src="https://pixkit.site/js/pixkit-remote.js"><\/script>\n<script>\n  PixKitRemote.init({\n    platform: window.Capacitor ? 'mobile' : 'web'\n  });\n<\/script>`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(snippet).then(() => {
        showToast('SDK integration snippet copied to clipboard.', 'success');
      });
    } else {
      showToast('Copied!', 'info');
    }
  };

  // =========================================================================
  // 2. Tab Navigation
  // =========================================================================

  const TAB_TITLES = {
    'fleet': 'Overview',
    'flags': 'Tool Controls',
    'tool-analytics': 'Tool Analytics',
    'leaderboard': 'Supporters',
    'broadcast': 'Announcements',
    'versions': 'App Versions',
    'bug-reports': 'Bug Reports',
    'settings': 'Settings & Security',
    'mobile-sim': 'Mobile Preview',
    'visual-inspector': 'Visual Control Inspector'
  };

  window.switchTab = function (tabId, btn) {
    document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

    const target = document.getElementById('tab-' + tabId);
    if (target) target.classList.add('active');
    if (btn) btn.classList.add('active');
    const crumbEl = document.getElementById('adminTopbarSection');
    if (crumbEl) {
      crumbEl.textContent = TAB_TITLES[tabId] || (btn && btn.querySelector('span') ? btn.querySelector('span').textContent : tabId);
    }
    if (tabId === 'tool-analytics' && typeof window.loadToolAnalytics === 'function') {
      window.loadToolAnalytics();
    }
    if (tabId === 'bug-reports' && typeof window.loadBugReports === 'function') {
      window.loadBugReports();
    }
  };

  // =========================================================================
  // 3. Ecosystem State Management (Load & Save)
  // =========================================================================

  async function loadEcosystemState() {
    let loaded = false;

    // 1. Try Firebase RTDB (Realtime ecosystem state shared globally)
    try {
      const rtdb = getRTDB();
      if (rtdb) {
        const snap = await rtdb.ref('ecosystem').once('value');
        const cloudState = snap.val();
        if (cloudState && typeof cloudState === 'object') {
          ecosystemState = cloudState;
          loaded = true;
        }

        // Realtime listener for cross-admin or multi-device updates
        rtdb.ref('ecosystem').on('value', s => {
          const val = s.val();
          if (val && typeof val === 'object') {
            ecosystemState = val;
            renderDashboardData();
          }
        });
      }
    } catch (_) {}

    // 2. Try REST API endpoint (when running dedicated local server)
    if (!loaded) {
      try {
        const res = await fetch(API_ENDPOINT + '?t=' + Date.now());
        if (res.ok) {
          ecosystemState = await res.json();
          loaded = true;
        }
      } catch (_) {}
    }

    // 3. Fallback to static config/ecosystem-state.json (for GitHub Pages hosting)
    if (!loaded) {
      try {
        const staticRes = await fetch('config/ecosystem-state.json?t=' + Date.now());
        if (staticRes.ok) {
          ecosystemState = await staticRes.json();
          loaded = true;
        }
      } catch (_) {}
    }

    // 4. Fallback to local storage cache
    if (!loaded) {
      try {
        const cached = localStorage.getItem('pixkit_admin_state_cache');
        if (cached) ecosystemState = JSON.parse(cached);
      } catch (_) {}
    }

    if (!ecosystemState) {
      ecosystemState = getDefaultState();
    }

    // If Firebase RTDB was empty, seed it with current ecosystemState
    if (!loaded) {
      try {
        const rtdb = getRTDB();
        if (rtdb) rtdb.ref('ecosystem').set(ecosystemState);
      } catch (_) {}
    }

    ensureFeatureFlagsStructure();
    renderDashboardData();
  }

  async function saveEcosystemState() {
    if (!ecosystemState) return;

    try {
      ecosystemState.system = ecosystemState.system || {};
      ecosystemState.system.lastUpdated = new Date().toISOString();
      // 1. Save locally in browser
      localStorage.setItem('pixkit_admin_state_cache', JSON.stringify(ecosystemState));
      localStorage.setItem('pixkit_ecosystem_cache', JSON.stringify(ecosystemState));

      // 2. Broadcast LIVE across tabs via BroadcastChannel
      try {
        const bc = new BroadcastChannel('pixkit_fleet_channel');
        bc.postMessage({ type: 'ECOSYSTEM_UPDATE', state: ecosystemState, payload: ecosystemState });
        bc.close();
      } catch (_) {}

      // 3. Broadcast LIVE to Firebase Realtime Database (instantly triggers on pixkit.site & mobile app within 50ms)
      const rtdb = getRTDB();
      if (rtdb) {
        await rtdb.ref('ecosystem').set(ecosystemState);
      }

      // 4. Post to local admin server
      fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ecosystemState)
      }).catch(() => {});

      // 5. Also sync to local studio server on port 3000 if running locally
      if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
        fetch('http://localhost:3000/api/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(ecosystemState)
        }).catch(() => {});
      }

      showToast('Ecosystem changes synced live to all clients!', 'success');
    } catch (err) {
      showToast('Saved locally in browser cache', 'info');
    }

    renderDashboardData();
  }
  window.saveEcosystemState = saveEcosystemState;

  // =========================================================================
  // Granular All-Tools Ecosystem Schema (25 Ready Tools Across 4 Categories)
  // =========================================================================
  const ALL_TOOLS_SCHEMA = [
    {
      categoryKey: 'editTools',
      title: 'Image Edit Tools',
      icon: '',
      description: 'Standard client-side canvas manipulation, tone tuning, filters, and layer tools',
      tools: [
        { id: 'adjust', name: 'Lighting & Tone Calibration', desc: 'Brightness, Contrast, Saturation, & Vibrance controls' },
        { id: 'filters', name: 'Preset Styles & Filters', desc: 'Mono, Warm, Cool, Vintage, Cyberpunk, Film presets' },
        { id: 'crop', name: 'Crop & Aspect Ratio', desc: 'Freeform selection & social media preset ratios' },
        { id: 'resize', name: 'Resize & Dimensions', desc: 'Pixel width/height scaling & DPI preservation' },
        { id: 'rotateFlip', name: 'Rotate & Flip', desc: '90° step rotation, horizontal & vertical mirror' },
        { id: 'compress', name: 'Compress Image', desc: 'Client-side JPEG/PNG/WebP compression engine' },
        { id: 'drawShapes', name: 'Draw & Shapes', desc: 'Freehand brush, rectangles, circles, arrows, highlighter' },
        { id: 'addText', name: 'Add Text & Typography', desc: 'Custom text overlays, system fonts, styling & watermarks' },
        { id: 'blur', name: 'Focus & Depth (Blur)', desc: 'Selective Gaussian blur, depth of field and radial vignette' },
        { id: 'canvas', name: 'Canvas & Framing', desc: 'Expand canvas boundaries, solid color framing & custom padding' },
        { id: 'watermark', name: 'Watermark Overlay', desc: 'Custom text/logo watermarking with opacity and tiled presets' },
        { id: 'batchEdit', name: 'Batch Image Processor', desc: 'Process multiple images concurrently with saved editing presets' },
        { id: 'upscale', name: 'AI Image Upscaler', desc: '2×, 3× & 4× offline AI super-resolution (WebGPU / NCNN Vulkan)' },
        { id: 'videoUpscale', name: 'AI Video Upscaler', desc: '4× native ffmpeg & Real-ESRGAN video upscaling', platforms: ['web', 'pc'] }
      ]
    },
    {
      categoryKey: 'convertTools',
      title: 'Format Conversion Tools',
      icon: '',
      description: 'Zero-cloud image and document format conversion routines running directly in client',
      tools: [
        { id: 'formatConverter', name: 'Target Format & Quality', desc: 'Batch PNG, JPG, WebP, AVIF, BMP converter' },
        { id: 'heicToJpg', name: 'Apple HEIC Decoder', desc: 'Apple HEIC/HEIF client decoding into JPG' },
        { id: 'svgToPng', name: 'SVG Vector Rasterizer', desc: 'High-res vector to raster image client rendering' },
        { id: 'imageToPdf', name: 'Images to PDF Document', desc: 'Bundle one or more photos into multi-page PDF documents' },
        { id: 'imageToIco', name: 'Favicon & ICO Package', desc: 'Multi-resolution website favicon generator' },
        { id: 'imageToBase64', name: 'Base64 & Data URLs', desc: 'Convert image files to direct Data URI strings for web devs' },
        { id: 'batchConvert', name: 'Batch Convert Processor', desc: 'Bulk format conversion and quality scaling across multiple files' }
      ]
    },
    {
      categoryKey: 'pdfTools',
      title: 'PDF Document Tools',
      icon: '',
      description: 'Client-side PDF-Lib document assembly, extraction, page manipulation, and compression',
      tools: [
        { id: 'convertPdf', name: 'Convert to PDF Document', desc: 'Universal document/image to PDF compiler' },
        { id: 'pdfToImages', name: 'PDF to Images Rasterizer', desc: 'Render PDF pages into crisp PNG/JPG image files' },
        { id: 'mergePdf', name: 'Merge PDF Documents', desc: 'Concatenate multiple PDF documents in custom order' },
        { id: 'splitPdf', name: 'Split & Extract PDF Pages', desc: 'Extract individual pages or range splits into separate files' },
        { id: 'compressPdf', name: 'Compress PDF', desc: 'Stream optimization, DPI reduction and embedded image resampling' },
        { id: 'rotatePdf', name: 'Rotate PDF Pages', desc: 'Permanent 90°/180° page rotation per page or document' },
        { id: 'deletePdfPages', name: 'Delete PDF Pages', desc: 'Selectively remove pages and download cleaned document' },
        { id: 'batchPdf', name: 'Batch PDF Processor', desc: 'Compress, rotate, extract, or convert multiple PDFs at once' }
      ]
    },
    {
      categoryKey: 'community',
      title: 'Community & Ecosystem Features',
      icon: '',
      description: 'Ecosystem modals, contribution banners, user leaderboard, and local edit history',
      tools: [
        { id: 'leaderboard', name: 'Public Leaderboard', desc: 'Show contributor hall of fame & top supporters modal (Web Studio only)', platforms: ['web'] },
        { id: 'supportModal', name: 'Support / Donate Modal', desc: 'Allow Buy Me a Coffee & voluntary contribution navigation' },
        { id: 'recentFiles', name: 'Recent Files & History', desc: 'Local browser storage for recent edits and quick re-opens' }
      ]
    }
  ];

  let currentFlagsPlatform = 'web';
  window.currentFlagsPlatform = currentFlagsPlatform;

  function ensureFeatureFlagsStructure() {
    if (!ecosystemState.featureFlags || typeof ecosystemState.featureFlags !== 'object') {
      ecosystemState.featureFlags = {};
    }

    const legacyFlags = {
      editTools: ecosystemState.featureFlags.editTools,
      convertTools: ecosystemState.featureFlags.convertTools,
      pdfTools: ecosystemState.featureFlags.pdfTools,
      community: ecosystemState.featureFlags.community
    };

    ['web', 'mobile', 'pc'].forEach(plat => {
      if (!ecosystemState.featureFlags[plat] || typeof ecosystemState.featureFlags[plat] !== 'object') {
        ecosystemState.featureFlags[plat] = {};
      }
      ALL_TOOLS_SCHEMA.forEach(cat => {
        if (!ecosystemState.featureFlags[plat][cat.categoryKey]) {
          ecosystemState.featureFlags[plat][cat.categoryKey] = {};
        }
        cat.tools.forEach(tool => {
          if (tool.platforms && !tool.platforms.includes(plat)) {
            ecosystemState.featureFlags[plat][cat.categoryKey][tool.id] = false;
            return;
          }
          if (ecosystemState.featureFlags[plat][cat.categoryKey][tool.id] === undefined) {
            // Check legacy migration
            if (legacyFlags[cat.categoryKey] && legacyFlags[cat.categoryKey][tool.id] !== undefined) {
              ecosystemState.featureFlags[plat][cat.categoryKey][tool.id] = legacyFlags[cat.categoryKey][tool.id];
            } else {
              ecosystemState.featureFlags[plat][cat.categoryKey][tool.id] = true;
            }
          }
        });
      });
    });

    // Cleanup legacy top-level keys if any
    delete ecosystemState.featureFlags.editTools;
    delete ecosystemState.featureFlags.convertTools;
    delete ecosystemState.featureFlags.pdfTools;
    delete ecosystemState.featureFlags.community;
  }

  function updatePlatformFlagsCounters() {
    if (!ecosystemState || !ecosystemState.featureFlags) return;

    ['web', 'mobile', 'pc'].forEach(plat => {
      const platFlags = ecosystemState.featureFlags[plat] || {};
      let activeCount = 0;
      let totalCount = 0;

      ALL_TOOLS_SCHEMA.forEach(cat => {
        const catFlags = platFlags[cat.categoryKey] || {};
        cat.tools.forEach(tool => {
          if (tool.platforms && !tool.platforms.includes(plat)) return;
          totalCount++;
          if (catFlags[tool.id] !== false) {
            activeCount++;
          }
        });
      });

      const badge = document.getElementById(`badge-flags-count-${plat}`);
      if (badge) {
        badge.textContent = `${activeCount}/${totalCount} Active`;
      }

      const capPlat = plat === 'web' ? 'Web' : plat === 'mobile' ? 'Mobile' : 'Pc';
      const bentoCount = document.getElementById(`bento${capPlat}ToolsCount`);
      const bentoBar = document.getElementById(`bento${capPlat}ToolsBar`);
      if (bentoCount) bentoCount.textContent = `${activeCount} / ${totalCount}`;
      if (bentoBar) bentoBar.style.width = `${totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 100}%`;
    });

    const updatedEl = document.getElementById('bentoLastUpdated');
    if (updatedEl && ecosystemState.system && ecosystemState.system.lastUpdated) {
      try {
        const dt = new Date(ecosystemState.system.lastUpdated);
        updatedEl.textContent = 'Synced: ' + dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      } catch (_) {}
    }
    if (window.updateMaintLivePreview) window.updateMaintLivePreview();
  }

  window.updateMaintLivePreview = function () {
    const h = document.getElementById('maintHeadlineInput');
    const b = document.getElementById('maintBodyInput');
    const u = document.getElementById('maintUptimeInput');
    const ph = document.getElementById('maintPreviewHeadline');
    const pb = document.getElementById('maintPreviewBody');
    const pe = document.getElementById('maintPreviewEta');
    if (ph && h) ph.textContent = h.value || 'PixKit is undergoing scheduled maintenance';
    if (pb && b) pb.textContent = b.value || 'Our studio is currently undergoing a quick upgrade.';
    if (pe && u) pe.textContent = 'Est. return: ' + (u.value || '15 minutes');
  };

  window.applyAdminPreset = function (preset) {
    if (!ecosystemState) return;
    ensureFeatureFlagsStructure();
    if (preset === 'all_live') {
      ecosystemState.maintenance.global = false;
      ecosystemState.maintenance.platforms.web = false;
      ecosystemState.maintenance.platforms.mobile = false;
      ecosystemState.maintenance.platforms.pc = false;
      ['web', 'mobile', 'pc'].forEach(p => {
        ALL_TOOLS_SCHEMA.forEach(cat => {
          cat.tools.forEach(t => {
            ecosystemState.featureFlags[p][cat.categoryKey][t.id] = true;
          });
        });
      });
    } else if (preset === 'pause_beta') {
      ['web', 'mobile', 'pc'].forEach(p => {
        ecosystemState.featureFlags[p].editTools.upscale = false;
        ecosystemState.featureFlags[p].editTools.batchEdit = false;
        ecosystemState.featureFlags[p].convertTools.batchConvert = false;
        ecosystemState.featureFlags[p].pdfTools.batchPdf = false;
      });
    } else if (preset === 'maint_drill') {
      ecosystemState.maintenance.global = true;
    }
    saveEcosystemState();
  };

  function renderFeatureFlagsUI(searchQuery = '') {
    const container = document.getElementById('featureFlagsCategoriesContainer');
    if (!container || !ecosystemState || !ecosystemState.featureFlags) return;

    ensureFeatureFlagsStructure();
    updatePlatformFlagsCounters();

    const plat = currentFlagsPlatform || 'web';
    const platFlags = ecosystemState.featureFlags[plat] || {};
    const query = (searchQuery || '').trim().toLowerCase();

    let renderedCategoriesCount = 0;
    let html = '';

    ALL_TOOLS_SCHEMA.forEach(cat => {
      const catFlags = platFlags[cat.categoryKey] || {};

      // Filter tools based on search query and platform applicability
      const matchingTools = cat.tools.filter(t => {
        if (t.platforms && !t.platforms.includes(plat)) return false;
        if (!query) return true;
        return t.name.toLowerCase().includes(query) ||
               t.desc.toLowerCase().includes(query) ||
               t.id.toLowerCase().includes(query);
      });

      if (matchingTools.length === 0 && (query || cat.tools.some(t => t.platforms && !t.platforms.includes(plat)))) {
        if (matchingTools.length === 0) return;
      }

      renderedCategoriesCount++;

      // Count active tools in this category for current platform
      let catActiveCount = 0;
      let catTotalCount = 0;
      cat.tools.forEach(t => {
        if (t.platforms && !t.platforms.includes(plat)) return;
        catTotalCount++;
        if (catFlags[t.id] !== false) catActiveCount++;
      });

      const toolsHtml = matchingTools.map(tool => {
        const isEnabled = catFlags[tool.id] !== false;
        const canInspect = window.hasVisualInspector && window.hasVisualInspector(tool.id);
        const blockedCount = canInspect && window.getBlockedSubFlagCount ? window.getBlockedSubFlagCount(plat, tool.id) : 0;
        return `
          <div class="flag-row ${canInspect ? 'flag-row-inspectable' : ''}" ${canInspect ? `onclick="openVisualInspector('${tool.id}')"` : ''}>
            <div class="flag-row-top">
              <div class="flag-label-col">
                <h5>${escapeHtml(tool.name)}</h5>
                <p>${escapeHtml(tool.desc)}</p>
              </div>
              <label class="switch-box mini-switch" onclick="event.stopPropagation()">
                <input type="checkbox"
                       id="flag-${plat}-${cat.categoryKey}-${tool.id}"
                       ${isEnabled ? 'checked' : ''}
                       onchange="togglePlatformFeatureFlag('${plat}', '${cat.categoryKey}', '${tool.id}', this.checked)">
                <span class="slider-round"></span>
              </label>
            </div>
            ${canInspect ? `
              <div class="flag-row-footer">
                <span class="vi-inspect-pill ${blockedCount > 0 ? 'has-blocked' : ''}">${blockedCount > 0 ? `${blockedCount} Blocked` : 'Inspect UI'}</span>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');

      html += `
        <div class="flags-category-box">
          <div class="category-header-row">
            <h3>
              <span>${escapeHtml(cat.title)}</span>
            </h3>
            <span class="category-count-badge" id="cat-badge-${cat.categoryKey}">${catActiveCount}/${catTotalCount} Active</span>
          </div>
          <p style="font-size: 12.5px; color: var(--admin-muted); margin-bottom: 14px;">${escapeHtml(cat.description)}</p>
          <div class="flags-items-list">
            ${toolsHtml}
          </div>
        </div>
      `;
    });

    if (renderedCategoriesCount === 0 && query) {
      container.innerHTML = `
        <div class="flags-category-box" style="text-align: center; padding: 36px 24px;">
          <h3 style="justify-content: center; margin-bottom: 6px;">No tools found matching "${escapeHtml(query)}"</h3>
          <p style="color: var(--admin-muted); font-size: 13px;">Try searching for "PDF", "crop", "resize", "filters", or "converter".</p>
        </div>
      `;
    } else {
      container.innerHTML = html;
    }
  }

  window.setFlagsPlatform = function (platKey) {
    currentFlagsPlatform = platKey;
    window.currentFlagsPlatform = platKey;

    document.querySelectorAll('.platform-pill-btn').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.getElementById(`btn-flags-plat-${platKey}`);
    if (activeBtn) activeBtn.classList.add('active');

    const searchInput = document.getElementById('flagsToolSearchInput');
    const query = searchInput ? searchInput.value : '';
    renderFeatureFlagsUI(query);
  };

  window.togglePlatformFeatureFlag = function (plat, category, toolId, isChecked) {
    if (!ecosystemState.featureFlags[plat]) ecosystemState.featureFlags[plat] = {};
    if (!ecosystemState.featureFlags[plat][category]) ecosystemState.featureFlags[plat][category] = {};
    ecosystemState.featureFlags[plat][category][toolId] = isChecked;

    updatePlatformFlagsCounters();

    const cat = ALL_TOOLS_SCHEMA.find(c => c.categoryKey === category);
    if (cat) {
      let activeCount = 0;
      let totalCount = 0;
      cat.tools.forEach(t => {
        if (t.platforms && !t.platforms.includes(plat)) return;
        totalCount++;
        if (ecosystemState.featureFlags[plat][category][t.id] !== false) activeCount++;
      });
      const badge = document.getElementById(`cat-badge-${category}`);
      if (badge) badge.textContent = `${activeCount}/${totalCount} Active`;
    }

    if (category === 'community' && toolId === 'leaderboard') {
      updateLeaderboardMetricStatus();
    }

    saveEcosystemState();
  };

  window.batchTogglePlatformFlags = function (plat, isEnabled) {
    if (!ecosystemState.featureFlags[plat]) ecosystemState.featureFlags[plat] = {};
    ALL_TOOLS_SCHEMA.forEach(cat => {
      if (!ecosystemState.featureFlags[plat][cat.categoryKey]) ecosystemState.featureFlags[plat][cat.categoryKey] = {};
      cat.tools.forEach(tool => {
        if (tool.platforms && !tool.platforms.includes(plat)) return;
        ecosystemState.featureFlags[plat][cat.categoryKey][tool.id] = isEnabled;
      });
    });

    saveEcosystemState();
    const searchInput = document.getElementById('flagsToolSearchInput');
    renderFeatureFlagsUI(searchInput ? searchInput.value : '');
    const platLabel = plat === 'web' ? 'Web Studio' : plat === 'mobile' ? 'Mobile App' : 'Desktop App (PC)';
    showToast(`${platLabel}: All tools ${isEnabled ? 'enabled' : 'disabled'}!`, 'info');
  };

  window.filterFeatureFlags = function (query) {
    renderFeatureFlagsUI(query);
  };

  function getDefaultState() {
    const makeFlags = () => ({
      editTools: {
        adjust: true, filters: true, crop: true, resize: true,
        rotateFlip: true, compress: true, drawShapes: true, addText: true
      },
      convertTools: {
        formatConverter: true, heicToJpg: true, svgToPng: true,
        imageToPdf: true, imageToIco: true, imageToBase64: true
      },
      pdfTools: {
        mergePdf: true, splitPdf: true, compressPdf: true,
        pdfToImages: true, imagesToPdf: true, rotatePdf: true, deletePdfPages: true
      },
      community: {
        leaderboard: true, supportModal: true, recentFiles: true
      }
    });

    return {
      system: { version: '1.0.0', lastUpdated: new Date().toISOString() },
      maintenance: {
        global: false,
        platforms: { web: false, mobile: false, pc: false },
        message: {
          headline: 'PixKit is undergoing scheduled maintenance',
          body: 'Our studio is undergoing a quick engine upgrade. All local browser files remain 100% safe. Back shortly!',
          estimatedUptime: '15 minutes'
        }
      },
      featureFlags: {
        web: makeFlags(),
        mobile: makeFlags(),
        pc: makeFlags()
      },
      broadcast: { enabled: false, headline: 'Welcome to PixKit Studio', message: '', actionUrl: '', dismissible: true },
      versionControl: {
        mobile: { minSupportedVersion: '1.0.0', latestVersion: '1.2.0', forceUpdate: false },
        desktop: { minSupportedVersion: '1.0.0', latestVersion: '1.0.4', forceUpdate: false }
      }
    };
  }

  // =========================================================================
  // 4. Render Dashboard Controls
  // =========================================================================

  function renderDashboardData() {
    if (!ecosystemState) return;

    // 1. Topbar Fleet Pill
    const isGlobalShutdown = ecosystemState.maintenance.global;
    const pill = document.getElementById('fleetStatusPill');
    if (pill) {
      if (isGlobalShutdown) {
        pill.className = 'fleet-status-pill maintenance';
        pill.innerHTML = '<span class="pulse-dot"></span> EMERGENCY SHUTDOWN ACTIVE';
      } else {
        pill.className = 'fleet-status-pill operational';
        pill.innerHTML = '<span class="pulse-dot"></span> ALL FLEET OPERATIONAL';
      }
    }

    // 2. Master Kill Switch Hero
    const masterKillCheckbox = document.getElementById('masterKillToggle');
    const heroCard = document.getElementById('heroKillCard');
    if (masterKillCheckbox) {
      masterKillCheckbox.checked = isGlobalShutdown;
      if (heroCard) {
        if (isGlobalShutdown) {
          heroCard.classList.add('is-active-shutdown');
        } else {
          heroCard.classList.remove('is-active-shutdown');
        }
      }
    }

    // 3. Platform Toggles (Active Ready Builds: Web Studio & Mobile App)
    const plats = ecosystemState.maintenance.platforms || {};
    ['web', 'mobile', 'pc'].forEach(plat => {
      const toggle = document.getElementById('plat-toggle-' + plat);
      const tag = document.getElementById('plat-tag-' + plat);
      const isDown = isGlobalShutdown || plats[plat];

      if (toggle) toggle.checked = !plats[plat];
      if (tag) {
        if (isDown) {
          tag.className = 'platform-status-tag status-down';
          tag.textContent = 'Not Live';
        } else {
          tag.className = 'platform-status-tag status-live';
          tag.textContent = 'Live';
        }
      }
    });

    // 4. Maintenance Message inputs
    const msg = ecosystemState.maintenance.message || {};
    const inputHeadline = document.getElementById('maintHeadlineInput');
    const inputBody = document.getElementById('maintBodyInput');
    const inputUptime = document.getElementById('maintUptimeInput');
    if (inputHeadline && document.activeElement !== inputHeadline) inputHeadline.value = msg.headline || '';
    if (inputBody && document.activeElement !== inputBody) inputBody.value = msg.body || '';
    if (inputUptime && document.activeElement !== inputUptime) inputUptime.value = msg.estimatedUptime || '';

    // 5. Feature Flags (Granular Platform-Specific UI)
    renderFeatureFlagsUI();

    // 6. Broadcast Fields
    const bc = ecosystemState.broadcast || {};
    const bcToggle = document.getElementById('broadcastToggle');
    const bcHeadline = document.getElementById('broadcastHeadline');
    const bcMessage = document.getElementById('broadcastMessage');
    const bcUrl = document.getElementById('broadcastUrl');
    const bcLabel = document.getElementById('broadcastLabel');
    const bcType = document.getElementById('broadcastType');
    const bcPlatform = document.getElementById('broadcastPlatform');
    const bcIcon = document.getElementById('broadcastIcon');
    const bcDismissible = document.getElementById('broadcastDismissible');

    if (bcToggle) bcToggle.checked = !!bc.enabled;
    if (bcHeadline && document.activeElement !== bcHeadline) bcHeadline.value = bc.headline || '';
    if (bcMessage && document.activeElement !== bcMessage) bcMessage.value = bc.message || '';
    if (bcUrl && document.activeElement !== bcUrl) bcUrl.value = bc.actionUrl || '';
    if (bcLabel && document.activeElement !== bcLabel) bcLabel.value = bc.actionLabel || '';
    if (bcType && document.activeElement !== bcType) bcType.value = bc.type || 'announcement';
    if (bcPlatform && document.activeElement !== bcPlatform) bcPlatform.value = bc.targetPlatform || 'all';
    if (bcIcon && document.activeElement !== bcIcon) bcIcon.value = bc.icon || (THEME_DEFAULT_ICONS[bc.type] || '✨');
    if (bcDismissible) bcDismissible.checked = bc.dismissible !== false;

    updateBroadcastPreview();

    // 7. Version Control Fields
    initVersionControlUI();

    // 8. Public Leaderboard status in Supporters card
    updateLeaderboardMetricStatus();
  }

  // =========================================================================
  // 5. Interactive Event Handlers
  // =========================================================================

  window.toggleMasterKillSwitch = function (isChecked) {
    if (isChecked) {
      const confirmKill = confirm('⚠️ EMERGENCY WARNING:\n\nAre you sure you want to SHUT DOWN ALL PIXKIT APPS?\n\nThis will instantly show a maintenance screen to every active visitor on Web, Android, iOS, and Desktop.');
      if (!confirmKill) {
        document.getElementById('masterKillToggle').checked = false;
        return;
      }
    }
    ecosystemState.maintenance.global = isChecked;
    saveEcosystemState();
  };

  window.togglePlatformStatus = function (platformKey, isOnline) {
    if (!ecosystemState.maintenance.platforms) {
      ecosystemState.maintenance.platforms = {};
    }
    // isOnline checkbox is checked = platform is ONLINE (maintenance = false)
    ecosystemState.maintenance.platforms[platformKey] = !isOnline;
    saveEcosystemState();
  };

  window.updateMaintenanceMessage = function () {
    ecosystemState.maintenance.message = {
      headline: document.getElementById('maintHeadlineInput')?.value || '',
      body: document.getElementById('maintBodyInput')?.value || '',
      estimatedUptime: document.getElementById('maintUptimeInput')?.value || ''
    };
    saveEcosystemState();
  };

  window.toggleFeatureFlag = function (cat, key, isEnabled) {
    window.togglePlatformFeatureFlag(currentFlagsPlatform, cat, key, isEnabled);
  };

  // =========================================================================
  // Broadcast Alerts Engine & Customization
  // =========================================================================

  const THEME_DEFAULT_ICONS = {
    announcement: '✨',
    info: 'ℹ️',
    warning: '🛠️',
    urgent: '🚨',
    purple: '💜'
  };

  function updateBroadcastPreview() {
    const banner = document.getElementById('broadcastPreviewBanner');
    if (!banner) return;

    const type = document.getElementById('broadcastType')?.value || 'announcement';
    const icon = document.getElementById('broadcastIcon')?.value || THEME_DEFAULT_ICONS[type] || '✨';
    const headline = document.getElementById('broadcastHeadline')?.value || '';
    const message = document.getElementById('broadcastMessage')?.value || '';
    const url = document.getElementById('broadcastUrl')?.value || '';
    const label = document.getElementById('broadcastLabel')?.value || 'Try Now';
    const dismissible = document.getElementById('broadcastDismissible')?.checked !== false;
    const isLive = document.getElementById('broadcastToggle')?.checked || false;
    const platform = document.getElementById('broadcastPlatform')?.value || 'all';

    // 1. Update theme class
    banner.className = `broadcast-banner-mock theme-${type}`;

    // 2. Update content
    const iconEl = document.getElementById('previewBannerIcon');
    const headlineEl = document.getElementById('previewBannerHeadline');
    const messageEl = document.getElementById('previewBannerMessage');
    const btnEl = document.getElementById('previewBannerBtn');
    const btnLabelEl = document.getElementById('previewBannerBtnLabel');
    const dismissEl = document.getElementById('previewBannerDismiss');
    const platformTag = document.getElementById('previewPlatformTag');

    if (iconEl) iconEl.textContent = icon;
    if (headlineEl) {
      headlineEl.textContent = headline ? `${headline}:` : '';
      headlineEl.style.display = headline ? 'inline' : 'none';
    }
    if (messageEl) messageEl.textContent = message || 'Broadcast alert message preview...';

    if (btnEl) {
      if (url && url.trim()) {
        btnEl.style.display = 'inline-flex';
        if (btnLabelEl) btnLabelEl.textContent = label || 'Learn More';
      } else {
        btnEl.style.display = 'none';
      }
    }

    if (dismissEl) {
      dismissEl.style.display = dismissible ? 'inline-block' : 'none';
    }

    if (platformTag) {
      const platNames = { all: 'All Platforms (Web & Mobile)', web: 'Web Studio Only', mobile: 'Mobile App Only' };
      platformTag.textContent = platNames[platform] || 'All Platforms';
    }

    // 3. Status indicator
    const statusIndicator = document.getElementById('broadcastStatusIndicator');
    const statusSubtext = document.getElementById('broadcastStatusSubtext');

    if (statusIndicator) {
      if (isLive) {
        statusIndicator.innerHTML = '<span style="color: var(--admin-emerald); font-weight:700; display:inline-flex; align-items:center; gap:6px;"><span class="status-dot-sm emerald"></span> Active &amp; Streaming Worldwide</span>';
      } else {
        statusIndicator.innerHTML = '<span style="color: var(--admin-amber); font-weight:700; display:inline-flex; align-items:center; gap:6px;"><span class="status-dot-sm amber"></span> Inactive (Draft Mode)</span>';
      }
    }
    if (statusSubtext) {
      statusSubtext.textContent = isLive
        ? 'Currently streaming in real-time to active visitors across ' + (platform === 'all' ? 'Web & Mobile' : platform.toUpperCase()) + '.'
        : 'Saved as draft. Toggle switch on or click "Push Live Broadcast" to stream live.';
    }
  }
  window.updateBroadcastPreview = updateBroadcastPreview;

  window.updateBroadcastPreviewAndState = function () {
    const isLive = document.getElementById('broadcastToggle')?.checked || false;
    const headline = document.getElementById('broadcastHeadline')?.value || '';
    const message = document.getElementById('broadcastMessage')?.value || '';
    const url = document.getElementById('broadcastUrl')?.value || '';
    const label = document.getElementById('broadcastLabel')?.value || 'Learn More';
    const type = document.getElementById('broadcastType')?.value || 'announcement';
    const platform = document.getElementById('broadcastPlatform')?.value || 'all';
    const icon = document.getElementById('broadcastIcon')?.value || THEME_DEFAULT_ICONS[type] || '✨';
    const dismissible = document.getElementById('broadcastDismissible')?.checked !== false;

    if (!ecosystemState.broadcast) ecosystemState.broadcast = {};

    ecosystemState.broadcast.enabled = isLive;
    ecosystemState.broadcast.headline = headline;
    ecosystemState.broadcast.message = message;
    ecosystemState.broadcast.actionUrl = url;
    ecosystemState.broadcast.actionLabel = label;
    ecosystemState.broadcast.type = type;
    ecosystemState.broadcast.targetPlatform = platform;
    ecosystemState.broadcast.icon = icon;
    ecosystemState.broadcast.dismissible = dismissible;

    updateBroadcastPreview();
    saveEcosystemState();
  };
  window.updateBroadcast = window.updateBroadcastPreviewAndState;

  window.toggleBroadcastActive = function (isChecked) {
    if (!ecosystemState.broadcast) ecosystemState.broadcast = {};
    ecosystemState.broadcast.enabled = isChecked;
    if (isChecked) {
      ecosystemState.broadcast.id = 'broadcast_' + Date.now();
    }
    window.updateBroadcastPreviewAndState();
    showToast(isChecked ? '🚀 Broadcast alert is now LIVE worldwide!' : 'Broadcast alert turned off.', isChecked ? 'success' : 'info');
  };

  window.pushBroadcastLiveNow = function () {
    const headline = document.getElementById('broadcastHeadline')?.value?.trim();
    const message = document.getElementById('broadcastMessage')?.value?.trim();
    if (!headline && !message) {
      alert('Please enter at least a Notice Headline or Message Body before publishing.');
      return;
    }

    const toggle = document.getElementById('broadcastToggle');
    if (toggle) toggle.checked = true;

    if (!ecosystemState.broadcast) ecosystemState.broadcast = {};
    ecosystemState.broadcast.enabled = true;
    ecosystemState.broadcast.id = 'broadcast_' + Date.now();

    window.updateBroadcastPreviewAndState();
    showToast('🚀 Broadcast alert published live worldwide!', 'success');
  };

  window.resetBroadcastToDraft = function () {
    const toggle = document.getElementById('broadcastToggle');
    if (toggle) toggle.checked = false;

    if (!ecosystemState.broadcast) ecosystemState.broadcast = {};
    ecosystemState.broadcast.enabled = false;

    window.updateBroadcastPreviewAndState();
    showToast('Broadcast deactivated and saved as draft.', 'info');
  };

  window.applyBroadcastPreset = function (presetKey) {
    const presets = {
      feature: {
        type: 'announcement',
        icon: '✨',
        headline: 'New Tools Live in Studio',
        message: 'Explore brand new client-side image editing and format converter tools with zero upload limits.',
        url: '#/convert',
        label: 'Try Now'
      },
      maintenance: {
        type: 'warning',
        icon: '🛠️',
        headline: 'Scheduled Engine Maintenance',
        message: 'PixKit cloud services will undergo a brief 10-minute upgrade tonight. Local in-browser editing remains 100% safe.',
        url: '',
        label: 'Learn More'
      },
      community: {
        type: 'purple',
        icon: '📢',
        headline: 'Keep PixKit 100% Free & Open',
        message: 'We are completely serverless and private. Voluntary contributions keep our studio alive for thousands of users.',
        url: 'support',
        label: 'Support Studio'
      },
      urgent: {
        type: 'urgent',
        icon: '🚨',
        headline: 'Critical Infrastructure Advisory',
        message: 'Cloud sync is currently experiencing brief latency. All your active edits are safely preserved in local browser memory.',
        url: '',
        label: 'Status Details'
      }
    };

    const p = presets[presetKey];
    if (!p) return;

    document.getElementById('broadcastType').value = p.type;
    document.getElementById('broadcastIcon').value = p.icon;
    document.getElementById('broadcastHeadline').value = p.headline;
    document.getElementById('broadcastMessage').value = p.message;
    document.getElementById('broadcastUrl').value = p.url;
    document.getElementById('broadcastLabel').value = p.label;

    window.updateBroadcastPreviewAndState();
    showToast(`Preset "${p.headline}" applied! Review preview and click Push Live.`, 'info');
  };

  // =========================================================================
  // Version Control & Fleet Enforcement Engine
  // =========================================================================

  let currentVersionPlatform = 'mobile';

  function semverCompare(v1, v2) {
    if (!v1 || !v2) return 0;
    const p1 = String(v1).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const p2 = String(v2).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const len = Math.max(p1.length, p2.length);
    for (let i = 0; i < len; i++) {
      const a = p1[i] || 0;
      const b = p2[i] || 0;
      if (a > b) return 1;
      if (a < b) return -1;
    }
    return 0;
  }

  function getActiveVersionPolicy() {
    if (!ecosystemState.versionControl) ecosystemState.versionControl = {};
    if (!ecosystemState.versionControl[currentVersionPlatform]) {
      ecosystemState.versionControl[currentVersionPlatform] = {
        minSupportedVersion: '1.0.0',
        latestVersion: '1.2.0',
        forceUpdate: false,
        updateUrl: currentVersionPlatform === 'mobile'
          ? 'https://play.google.com/store/apps/details?id=com.pixkit.studio'
          : 'https://pixkit.studio/download',
        notes: 'Performance improvements and new dark mode support.'
      };
    }
    return ecosystemState.versionControl[currentVersionPlatform];
  }

  function initVersionControlUI() {
    updateVersionPreview();
    renderVersionRegistryTable();
  }
  window.initVersionControlUI = initVersionControlUI;

  function updateVersionPreview() {
    const list = getVersionRegistryList();
    const latestItem = list.find(v => v.status === 'latest') || list[0] || {};
    const latestVer = latestItem.versionName || '1.0.2';
    const totalCount = list.length;

    const heroLatest = document.getElementById('heroLatestPill');
    const heroTotal = document.getElementById('heroTotalReleasesPill');
    const statusIndicator = document.getElementById('versionStatusIndicator');
    const statusSubtext = document.getElementById('versionStatusSubtext');

    if (heroLatest) heroLatest.textContent = `Latest: v${latestVer}`;
    if (heroTotal) heroTotal.textContent = `${totalCount} Official Releases`;

    if (statusIndicator) {
      statusIndicator.innerHTML = '<span style="color: var(--admin-emerald); font-weight:800;">● Live &amp; Protecting Fleet</span>';
    }
    if (statusSubtext) {
      statusSubtext.textContent = `Connected mobile clients are checked in real-time on launch. All versions managed below.`;
    }
  }
  window.updateVersionPreview = updateVersionPreview;

  window.updateVersionPreviewAndState = function () {
    const policy = getActiveVersionPolicy();
    policy.minSupportedVersion = document.getElementById('mobileMinVersion')?.value || '1.0.0';
    policy.latestVersion = document.getElementById('mobileLatestVersion')?.value || '1.2.0';
    policy.forceUpdate = document.getElementById('mobileForceUpdate')?.checked || false;
    policy.updateUrl = document.getElementById('mobileUpdateUrl')?.value || '';
    policy.notes = document.getElementById('mobileReleaseNotes')?.value || '';

    updateVersionPreview();
    saveEcosystemState();
  };
  window.updateVersionControl = window.updateVersionPreviewAndState;

  window.toggleVersionForceUpdate = function (isChecked) {
    const policy = getActiveVersionPolicy();
    policy.forceUpdate = isChecked;
    const forceToggle = document.getElementById('mobileForceUpdate');
    if (forceToggle) forceToggle.checked = isChecked;

    window.updateVersionPreviewAndState();
    showToast(isChecked ? '🚨 Force update enabled! Outdated versions will be hard-gated.' : 'Force update disabled. Updates are now recommended/soft.', isChecked ? 'warning' : 'info');
  };

  window.switchVersionPlatform = function (platformKey) {
    currentVersionPlatform = platformKey;
    initVersionControlUI();
    showToast(`Switched view to ${platformKey === 'mobile' ? 'Mobile App (Android / iOS)' : 'Desktop & Web Standalone'} policy`, 'info');
  };

  window.applyVersionPreset = function (presetKey) {
    const presets = {
      baseline: {
        min: '1.0.0',
        latest: '1.0.0',
        force: false,
        notes: 'Initial production release. All client-side tools fully operational.',
        url: 'https://play.google.com/store/apps/details?id=com.pixkit.studio'
      },
      soft_upgrade: {
        min: '1.0.0',
        latest: '1.2.0',
        force: false,
        notes: '⚡ Performance improvements, new dark mode support, and PDF rotation.',
        url: 'https://play.google.com/store/apps/details?id=com.pixkit.studio'
      },
      hard_force: {
        min: '1.2.0',
        latest: '1.2.0',
        force: true,
        notes: '🔒 Critical security update & native engine upgrade. Required to continue.',
        url: 'https://play.google.com/store/apps/details?id=com.pixkit.studio'
      }
    };

    const p = presets[presetKey];
    if (!p) return;

    const minInput = document.getElementById('mobileMinVersion');
    const latestInput = document.getElementById('mobileLatestVersion');
    const forceToggle = document.getElementById('mobileForceUpdate');
    const urlInput = document.getElementById('mobileUpdateUrl');
    const notesInput = document.getElementById('mobileReleaseNotes');

    if (minInput) minInput.value = p.min;
    if (latestInput) latestInput.value = p.latest;
    if (forceToggle) forceToggle.checked = p.force;
    if (urlInput) urlInput.value = p.url;
    if (notesInput) notesInput.value = p.notes;

    window.updateVersionPreviewAndState();
    showToast(`Applied "${presetKey.replace('_', ' ').toUpperCase()}" preset! Review preview and click Save & Publish.`, 'info');
  };

  window.saveAndPublishVersionPolicy = function () {
    window.updateVersionPreviewAndState();
    showToast('🚀 Version Policy successfully published live worldwide!', 'success');
  };

  window.runVersionSimulation = function () {
    const testVer = document.getElementById('simTestVersion')?.value?.trim() || '1.0.0';
    const policy = getActiveVersionPolicy();
    const minVer = policy.minSupportedVersion || '1.0.0';
    const latestVer = policy.latestVersion || '1.2.0';
    const force = policy.forceUpdate;

    const cmpMin = semverCompare(testVer, minVer);
    const cmpLatest = semverCompare(testVer, latestVer);

    const resultBox = document.getElementById('simResultBox');
    if (!resultBox) return;

    resultBox.style.display = 'flex';

    if (cmpMin < 0 && force) {
      resultBox.style.background = 'rgba(239, 68, 68, 0.15)';
      resultBox.style.border = '1px solid #EF4444';
      resultBox.style.color = '#EF4444';
      resultBox.innerHTML = `
        <span style="font-size: 20px;">🚨</span>
        <div>
          <strong style="display: block;">OUTCOME: HARD-LOCKED (Force Update Gate)</strong>
          <span style="font-size: 12px; color: #FCA5A5;">User on v${testVer} is strictly blocked from the app until they update to v${latestVer}. No bypass possible.</span>
        </div>
      `;
    } else if (cmpLatest < 0) {
      resultBox.style.background = 'rgba(56, 189, 248, 0.15)';
      resultBox.style.border = '1px solid #38BDF8';
      resultBox.style.color = '#38BDF8';
      resultBox.innerHTML = `
        <span style="font-size: 20px;">💡</span>
        <div>
          <strong style="display: block;">OUTCOME: SOFT UPDATE PROMPT</strong>
          <span style="font-size: 12px; color: #BAE6FD;">User on v${testVer} sees a friendly "New Update Available (v${latestVer})" prompt with an option to update or continue.</span>
        </div>
      `;
    } else {
      resultBox.style.background = 'rgba(16, 185, 129, 0.15)';
      resultBox.style.border = '1px solid #10B981';
      resultBox.style.color = '#10B981';
      resultBox.innerHTML = `
        <span style="font-size: 20px;">✅</span>
        <div>
          <strong style="display: block;">OUTCOME: FULL ACCESS (Compliant Build)</strong>
          <span style="font-size: 12px; color: #A7F3D0;">User on v${testVer} is completely up to date. App launches cleanly without any interruptions.</span>
        </div>
      `;
    }
  };

  // =========================================================================
  // 5.1 Official Releases Registry & Dedicated Per-Version Controls
  // =========================================================================

  function getVersionRegistryList() {
    if (!ecosystemState.versionRegistry) ecosystemState.versionRegistry = {};
    if (!Array.isArray(ecosystemState.versionRegistry.mobile)) {
      ecosystemState.versionRegistry.mobile = [
        {
          versionName: '1.0.6',
          versionCode: 9,
          releaseDate: '2026-11-29',
          status: 'latest',
          disabled: false,
          disabledMessage: 'This version is no longer supported.',
          updatePrompt: {
            enabled: false,
            type: 'optional',
            allowSkip: true,
            title: 'PixKit Studio is Up to Date',
            notes: [
              '1px Crop Edge Controls & Pixel Lock',
              'Batch Image Processor, Batch Convert & Batch PDF',
              'Performance & stability improvements'
            ],
            targetVersion: '1.0.6',
            updateUrl: 'https://play.google.com/store/apps/details?id=com.pixkit.studio'
          },
          customMessage: { enabled: false, text: '' },
          featureOverrides: {}
        },
        {
          versionName: '1.0.5',
          versionCode: 8,
          releaseDate: '2026-11-21',
          status: 'active',
          disabled: false,
          disabledMessage: 'This version is no longer supported.',
          updatePrompt: {
            enabled: false,
            type: 'optional',
            allowSkip: true,
            title: 'PixKit 1.0.6 is Available',
            notes: ['Bug fixes and crop precision improvements'],
            targetVersion: '1.0.6',
            updateUrl: 'https://play.google.com/store/apps/details?id=com.pixkit.studio'
          },
          customMessage: { enabled: false, text: '' },
          featureOverrides: {}
        },
        {
          versionName: '1.0.4',
          versionCode: 7,
          releaseDate: '2026-11-16',
          status: 'active',
          disabled: false,
          disabledMessage: 'This version is no longer supported.',
          updatePrompt: {
            enabled: false,
            type: 'optional',
            allowSkip: true,
            title: 'PixKit Studio is Up to Date',
            notes: [
              'Pixel-Perfect Crop Zoom System with interactive magnifying loupe',
              '1-pixel precision D-pad nudger',
              'Stage zoom controls (1x, 1.5x, 2x, 3x)',
              'Pinch-to-zoom support for fine framing'
            ],
            targetVersion: '1.0.4',
            updateUrl: 'https://play.google.com/store/apps/details?id=com.pixkit.studio'
          },
          customMessage: { enabled: false, text: '' },
          featureOverrides: {}
        },
        {
          versionName: '1.0.3',
          versionCode: 4,
          releaseDate: '2026-11-13',
          status: 'active',
          disabled: false,
          disabledMessage: 'This version is no longer supported. Please update on Google Play.',
          updatePrompt: {
            enabled: true,
            type: 'optional',
            allowSkip: true,
            title: 'PixKit 1.0.4 is Now Available',
            notes: [
              'Precision 1px Crop with live 3x magnifying loupe',
              'Universal Undo/Redo in top bar',
              'Direct WhatsApp sharing and export',
              'Haptic feedback toggle and performance optimizations'
            ],
            targetVersion: '1.0.4',
            updateUrl: 'https://play.google.com/store/apps/details?id=com.pixkit.studio'
          },
          customMessage: { enabled: false, text: '' },
          featureOverrides: {}
        },
        {
          versionName: '1.0.2',
          versionCode: 3,
          releaseDate: '2026-11-13',
          status: 'active',
          disabled: false,
          disabledMessage: 'This version (1.0.2) is no longer supported. Please update on Google Play.',
          updatePrompt: {
            enabled: true,
            type: 'optional',
            allowSkip: true,
            title: 'PixKit 1.0.4 is Now Available',
            notes: [
              'Precision 1px Crop with live 3x magnifying loupe',
              'Universal Undo/Redo in top bar',
              'Direct WhatsApp sharing and export',
              'Haptic feedback toggle and performance optimizations'
            ],
            targetVersion: '1.0.4',
            updateUrl: 'https://play.google.com/store/apps/details?id=com.pixkit.studio'
          },
          customMessage: { enabled: false, text: '' },
          featureOverrides: {}
        },
        {
          versionName: '1.0.0',
          versionCode: 1,
          releaseDate: '2026-11-01',
          status: 'legacy',
          disabled: false,
          disabledMessage: 'Version 1.0.0 is an offline legacy release without remote connectivity.',
          updatePrompt: {
            enabled: true,
            type: 'optional',
            allowSkip: true,
            title: 'PixKit 1.0.4 is Now Available',
            notes: [
              'Precision 1px Crop with live 3x magnifying loupe',
              'Universal Undo/Redo in top bar',
              'Direct WhatsApp sharing and export',
              'Haptic feedback toggle and performance optimizations'
            ],
            targetVersion: '1.0.4',
            updateUrl: 'https://play.google.com/store/apps/details?id=com.pixkit.studio'
          },
          customMessage: { enabled: false, text: '' },
          featureOverrides: {}
        }
      ];
    }
    return ecosystemState.versionRegistry.mobile;
  }

  function renderVersionRegistryTable() {
    const list = getVersionRegistryList();
    const tbody = document.getElementById('versionRegistryTableBody');
    if (!tbody) return;

    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--admin-muted); padding: 24px;">No official releases registered yet. Click "+ Register New Official Release" to add one.</td></tr>`;
      return;
    }

    // Sort by versionCode descending (latest on top)
    list.sort((a, b) => (b.versionCode || 0) - (a.versionCode || 0));

    // Filter out internal backwards-compat alias builds (e.g. 1.0.1) so only official Play Store releases show in UI
    const visibleList = list.filter(item => item.versionName !== '1.0.1');

    const heroReleasesPill = document.getElementById('heroTotalReleasesPill');
    if (heroReleasesPill) {
      heroReleasesPill.textContent = `${visibleList.length} Official Releases`;
    }

    if (!visibleList.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--admin-muted); padding: 24px;">No official releases registered yet. Click "+ Register New Official Release" to add one.</td></tr>`;
      return;
    }

    tbody.innerHTML = visibleList.map(item => {
      let statusPill = '';
      if (item.disabled) {
        statusPill = `<span class="version-tag-pill pill-force" style="font-size: 11px; padding: 3px 8px;">Disabled (Killed)</span>`;
      } else if (item.status === 'latest') {
        statusPill = `<span class="version-tag-pill pill-recommended" style="font-size: 11px; padding: 3px 8px;">Latest Release</span>`;
      } else if (item.status === 'active') {
        statusPill = `<span class="version-tag-pill pill-clean" style="font-size: 11px; padding: 3px 8px;">Active</span>`;
      } else if (item.status === 'legacy') {
        statusPill = `<span class="version-tag-pill" style="font-size: 11px; padding: 3px 8px; background: rgba(148, 163, 184, 0.15); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.3);">Legacy (Offline)</span>`;
      } else {
        statusPill = `<span class="version-tag-pill" style="font-size: 11px; padding: 3px 8px; background: rgba(255,255,255,0.06); color: var(--admin-muted);">Deprecated</span>`;
      }

      const updatePrompt = item.updatePrompt || {};
      const updateBadge = updatePrompt.enabled
        ? `<span style="color: var(--admin-lime); font-size: 12px; font-weight: 700;">Active (${updatePrompt.type === 'force' ? 'Mandatory' : 'Soft'})</span>`
        : `<span style="color: var(--admin-muted); font-size: 12px;">Off</span>`;

      const killBadge = item.disabled
        ? `<span style="color: #ef4444; font-weight: 700; font-size: 12px;">Locked</span>`
        : `<span style="color: var(--admin-emerald); font-weight: 700; font-size: 12px;">Allowed</span>`;

      return `
        <tr>
          <td>
            <div style="display: flex; align-items: center; gap: 8px;">
              <strong style="color: var(--admin-ink); font-size: 14px;">v${escapeHtml(item.versionName)}</strong>
              ${item.status === 'latest' ? '<span style="font-size: 9.5px; background: var(--admin-lime-dim); color: var(--admin-accent); border: 1px solid var(--admin-lime-border); border-radius: 4px; padding: 1px 6px; font-weight: 700;">LATEST</span>' : ''}
            </div>
          </td>
          <td><span style="font-family: monospace; color: var(--admin-muted); font-size: 12px;">Build ${item.versionCode || 1}</span></td>
          <td style="color: var(--admin-muted); font-size: 12.5px;">${escapeHtml(item.releaseDate || 'N/A')}</td>
          <td>${statusPill}</td>
          <td>${updateBadge}</td>
          <td>${killBadge}</td>
          <td style="text-align: right;">
            <div style="display: flex; gap: 6px; justify-content: flex-end;">
              <button type="button" class="table-btn" onclick="openManageVersionModal('${escapeHtml(item.versionName)}')" style="font-size: 12px; padding: 5px 12px; font-weight: 600;" title="Configure kill-switch, update prompt, and feature flags">
                Manage
              </button>
              ${item.status !== 'latest' ? `
                <button type="button" class="table-btn danger" onclick="deleteVersionRelease('${escapeHtml(item.versionName)}')" style="font-size: 12px; padding: 5px 8px;" title="Delete this version entry">
                  Delete
                </button>
              ` : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }
  window.renderVersionRegistryTable = renderVersionRegistryTable;

  window.openNewReleaseModal = function () {
    const modal = document.getElementById('modalNewRelease');
    if (!modal) return;
    const dateInput = document.getElementById('newReleaseDate');
    if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];

    // Compute next suggested version
    const list = getVersionRegistryList();
    const highestBuild = list.reduce((max, cur) => Math.max(max, cur.versionCode || 0), 0);
    const codeInput = document.getElementById('newReleaseVersionCode');
    if (codeInput) codeInput.value = highestBuild + 1;

    modal.style.display = 'flex';
  };

  window.closeNewReleaseModal = function () {
    const modal = document.getElementById('modalNewRelease');
    if (modal) modal.style.display = 'none';
  };

  window.handleSaveNewRelease = function (event) {
    if (event) event.preventDefault();
    const versionName = document.getElementById('newReleaseVersionName')?.value?.trim();
    const versionCode = parseInt(document.getElementById('newReleaseVersionCode')?.value || '1', 10);
    const releaseDate = document.getElementById('newReleaseDate')?.value || new Date().toISOString().split('T')[0];
    const notesText = document.getElementById('newReleaseNotes')?.value?.trim() || '';
    const storeUrl = document.getElementById('newReleaseStoreUrl')?.value?.trim() || 'https://play.google.com/store/apps/details?id=com.pixkit.studio';
    const setLatest = document.getElementById('newReleaseSetLatest')?.checked;

    if (!versionName) {
      showToast('Version name is required.', 'warning');
      return;
    }

    const list = getVersionRegistryList();

    // Check if duplicate
    const existingIndex = list.findIndex(v => v.versionName === versionName);
    if (existingIndex >= 0) {
      showToast(`Version ${versionName} already exists. Click "Manage" on its row to edit it.`, 'warning');
      return;
    }

    // Split notes by newline
    const notesArray = notesText.split('\n').map(s => s.trim().replace(/^[-•*]\s*/, '')).filter(Boolean);

    if (setLatest) {
      // Demote current latest to active
      list.forEach(v => {
        if (v.status === 'latest') v.status = 'active';
      });
      // Also update general version policy
      if (ecosystemState.versionControl && ecosystemState.versionControl.mobile) {
        ecosystemState.versionControl.mobile.latestVersion = versionName;
        ecosystemState.versionControl.mobile.updateUrl = storeUrl;
        ecosystemState.versionControl.mobile.notes = notesText;
      }
    }

    const newRelease = {
      versionName: versionName,
      versionCode: versionCode,
      releaseDate: releaseDate,
      status: setLatest ? 'latest' : 'active',
      disabled: false,
      disabledMessage: `This version (${versionName}) is no longer supported. Please update on Google Play.`,
      updatePrompt: {
        enabled: false,
        type: 'optional',
        title: `PixKit ${versionName} is Available!`,
        notes: notesArray,
        targetVersion: versionName,
        updateUrl: storeUrl
      },
      customMessage: { enabled: false, text: '' },
      featureOverrides: {}
    };

    list.unshift(newRelease);

    saveEcosystemState();
    renderVersionRegistryTable();
    initVersionControlUI();
    closeNewReleaseModal();
    showToast(`✓ Official Release v${versionName} (Build ${versionCode}) successfully registered!`, 'success');
  };

  window.toggleVersionCategoryTools = function (categoryKey, isEnabled) {
    const checks = document.querySelectorAll(`.version-tool-override-check[data-cat="${categoryKey}"]`);
    checks.forEach(cb => { cb.checked = isEnabled; });
  };

  window.toggleAllVersionOverrides = function (isEnabled) {
    const checks = document.querySelectorAll('.version-tool-override-check');
    checks.forEach(cb => { cb.checked = isEnabled; });
  };

  window.openManageVersionModal = function (versionName) {
    const list = getVersionRegistryList();
    const item = list.find(v => v.versionName === versionName);
    if (!item) return;

    const modal = document.getElementById('modalManageVersion');
    if (!modal) return;

    document.getElementById('manageVersionModalHeading').textContent = `Managing Release: v${item.versionName} (Build ${item.versionCode || 1})`;
    document.getElementById('manageVersionOriginalName').value = item.versionName;

    // 1. Kill-Switch
    const disabledToggle = document.getElementById('manageVersionDisabled');
    const disabledMsgWrap = document.getElementById('manageVersionDisabledMsgWrap');
    const disabledMsg = document.getElementById('manageVersionDisabledMsg');
    if (disabledToggle) disabledToggle.checked = !!item.disabled;
    if (disabledMsgWrap) disabledMsgWrap.style.display = item.disabled ? 'block' : 'none';
    if (disabledMsg) disabledMsg.value = item.disabledMessage || `Version ${item.versionName} has been retired. Please update to continue creating.`;

    // 2. Update Pop-up
    const updatePrompt = item.updatePrompt || {};
    const promptToggle = document.getElementById('manageVersionUpdatePromptEnabled');
    const promptType = document.getElementById('manageVersionUpdateType');
    const promptTarget = document.getElementById('manageVersionTargetVer');
    const promptTitle = document.getElementById('manageVersionUpdateTitle');
    const promptNotes = document.getElementById('manageVersionUpdateNotes');
    const promptUrl = document.getElementById('manageVersionUpdateUrl');

    if (promptToggle) promptToggle.checked = !!updatePrompt.enabled;
    if (promptType) promptType.value = updatePrompt.type || 'optional';
    if (promptTarget) promptTarget.value = updatePrompt.targetVersion || ecosystemState.versionControl?.mobile?.latestVersion || '1.0.3';
    if (promptTitle) promptTitle.value = updatePrompt.title || `PixKit Update Available!`;
    if (promptNotes) promptNotes.value = Array.isArray(updatePrompt.notes) ? updatePrompt.notes.join('\n') : (updatePrompt.notes || '');
    if (promptUrl) promptUrl.value = updatePrompt.updateUrl || 'https://play.google.com/store/apps/details?id=com.pixkit.studio';

    // Allow Skip Toggle
    const allowSkipToggle = document.getElementById('manageVersionAllowSkip');
    const isAllowSkip = updatePrompt.allowSkip !== false && updatePrompt.type !== 'force';
    if (allowSkipToggle) {
      allowSkipToggle.checked = isAllowSkip;
      window.handleAllowSkipToggle(isAllowSkip);
    }

    // 3. Render All 24 Tools Categorized Overrides
    const overrides = item.featureOverrides || {};
    const container = document.getElementById('manageVersionToolsCategoriesContainer');
    if (container) {
      container.innerHTML = ALL_TOOLS_SCHEMA.map(cat => {
        const catToolsHtml = cat.tools.map(tool => {
          const isAllowed = overrides[tool.id] !== false; // enabled by default unless explicitly false
          return `
            <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 11.5px; color: var(--admin-ink); background: var(--admin-stage); border: 1px solid var(--admin-border); border-radius: 8px; padding: 8px 10px; cursor: pointer; transition: border-color 0.15s ease;">
              <input type="checkbox"
                     class="version-tool-override-check"
                     data-cat="${cat.categoryKey}"
                     data-tool="${tool.id}"
                     ${isAllowed ? 'checked' : ''}
                     style="accent-color: var(--admin-lime); width: 15px; height: 15px; margin-top: 1px; flex-shrink: 0;">
              <div style="flex: 1; min-width: 0;">
                <b style="display: block; font-size: 12px; color: var(--admin-ink); line-height: 1.3;">${escapeHtml(tool.name)}</b>
                <span style="display: block; font-size: 10.5px; color: var(--admin-muted); line-height: 1.25; margin-top: 2px;">${escapeHtml(tool.desc)}</span>
              </div>
            </label>
          `;
        }).join('');

        return `
          <div class="version-tool-category-group" style="margin-bottom: 14px; background: rgba(0,0,0,0.18); border: 1px solid var(--admin-border); border-radius: 10px; padding: 12px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
              <span style="font-weight: 800; font-size: 12.5px; color: var(--admin-ink);">
                ${cat.icon} ${escapeHtml(cat.title)}
              </span>
              <div style="display: flex; gap: 6px;">
                <button type="button" onclick="toggleVersionCategoryTools('${cat.categoryKey}', true)" style="background: none; border: none; font-size: 11px; font-weight: 700; color: var(--admin-lime); cursor: pointer; text-decoration: underline;">Enable</button>
                <span style="color: var(--admin-muted); font-size: 11px;">|</span>
                <button type="button" onclick="toggleVersionCategoryTools('${cat.categoryKey}', false)" style="background: none; border: none; font-size: 11px; font-weight: 700; color: #ef4444; cursor: pointer; text-decoration: underline;">Disable</button>
              </div>
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px;">
              ${catToolsHtml}
            </div>
          </div>
        `;
      }).join('');
    }

    // 4. Custom Message
    const customMsg = item.customMessage || {};
    const customToggle = document.getElementById('manageVersionCustomMsgEnabled');
    const customText = document.getElementById('manageVersionCustomMsgText');
    if (customToggle) customToggle.checked = !!customMsg.enabled;
    if (customText) customText.value = customMsg.text || '';

    modal.style.display = 'flex';
  };

  window.closeManageVersionModal = function () {
    const modal = document.getElementById('modalManageVersion');
    if (modal) modal.style.display = 'none';
  };

  window.toggleManageVersionKillSwitch = function (checked) {
    const wrap = document.getElementById('manageVersionDisabledMsgWrap');
    if (wrap) wrap.style.display = checked ? 'block' : 'none';
  };

  window.handleAllowSkipToggle = function (isChecked) {
    const badge = document.getElementById('allowSkipBadge');
    const typeSelect = document.getElementById('manageVersionUpdateType');
    if (typeSelect) typeSelect.value = isChecked ? 'optional' : 'force';
    if (badge) {
      if (isChecked) {
        badge.textContent = 'SKIPPABLE ("LATER" BUTTON)';
        badge.style.background = 'rgba(215,243,106,0.15)';
        badge.style.color = 'var(--admin-lime)';
        badge.style.borderColor = 'rgba(215,243,106,0.3)';
      } else {
        badge.textContent = 'MANDATORY (NO SKIP)';
        badge.style.background = 'rgba(239,68,68,0.15)';
        badge.style.color = '#ef4444';
        badge.style.borderColor = 'rgba(239,68,68,0.3)';
      }
    }
  };

  window.handleSaveManageVersion = function (event) {
    if (event) event.preventDefault();
    const versionName = document.getElementById('manageVersionOriginalName')?.value;
    const list = getVersionRegistryList();
    const item = list.find(v => v.versionName === versionName);
    if (!item) return;

    // 1. Kill-Switch
    item.disabled = !!document.getElementById('manageVersionDisabled')?.checked;
    item.disabledMessage = document.getElementById('manageVersionDisabledMsg')?.value?.trim() || '';

    // 2. Update Prompt
    const notesStr = document.getElementById('manageVersionUpdateNotes')?.value?.trim() || '';
    const notesArray = notesStr.split('\n').map(s => s.trim().replace(/^[-•*]\s*/, '')).filter(Boolean);
    const allowSkip = !!document.getElementById('manageVersionAllowSkip')?.checked;

    item.updatePrompt = {
      enabled: !!document.getElementById('manageVersionUpdatePromptEnabled')?.checked,
      type: allowSkip ? 'optional' : 'force',
      allowSkip: allowSkip,
      targetVersion: document.getElementById('manageVersionTargetVer')?.value?.trim() || '',
      title: document.getElementById('manageVersionUpdateTitle')?.value?.trim() || '',
      notes: notesArray,
      updateUrl: document.getElementById('manageVersionUpdateUrl')?.value?.trim() || ''
    };

    // 3. Tool Overrides
    const newOverrides = {};
    const checkboxes = document.querySelectorAll('.version-tool-override-check');
    checkboxes.forEach(cb => {
      const toolKey = cb.getAttribute('data-tool');
      if (toolKey) {
        newOverrides[toolKey] = cb.checked;
      }
    });
    item.featureOverrides = newOverrides;

    // 4. Custom Banner
    item.customMessage = {
      enabled: !!document.getElementById('manageVersionCustomMsgEnabled')?.checked,
      text: document.getElementById('manageVersionCustomMsgText')?.value?.trim() || ''
    };

    // Seamless legacy mirror: if managing 1.0.2, sync exact rules to legacy 1.0.1 (the APK currently on users' phones)
    if (item.versionName === '1.0.2') {
      let v101 = list.find(v => v.versionName === '1.0.1');
      if (!v101) {
        v101 = { versionName: '1.0.1', versionCode: 2, releaseDate: '2026-11-10', status: 'active' };
        list.push(v101);
      }
      v101.disabled = item.disabled;
      v101.disabledMessage = item.disabledMessage;
      v101.updatePrompt = JSON.parse(JSON.stringify(item.updatePrompt));
      v101.featureOverrides = JSON.parse(JSON.stringify(item.featureOverrides));
      v101.customMessage = JSON.parse(JSON.stringify(item.customMessage));

      // Also sync general fallback policy so both per-version checks and fleetwide fallback pass
      if (ecosystemState.versionControl && ecosystemState.versionControl.mobile) {
        ecosystemState.versionControl.mobile.latestVersion = item.updatePrompt.targetVersion || '1.0.3';
        ecosystemState.versionControl.mobile.updatePrompt = item.updatePrompt.enabled;
        ecosystemState.versionControl.mobile.allowSkip = allowSkip;
        ecosystemState.versionControl.mobile.updateTitle = item.updatePrompt.title || 'PixKit Update Available';
        ecosystemState.versionControl.mobile.updateUrl = item.updatePrompt.updateUrl;
        ecosystemState.versionControl.mobile.notes = Array.isArray(item.updatePrompt.notes) ? item.updatePrompt.notes.join('\n') : (item.updatePrompt.notes || '');

        if (item.updatePrompt.enabled) {
          // If allowSkip is true (checked), update is optional & skippable (forceUpdate = false).
          // If allowSkip is false (unchecked), update is mandatory (forceUpdate = true, no skip).
          ecosystemState.versionControl.mobile.forceUpdate = !allowSkip;
          ecosystemState.versionControl.mobile.minSupportedVersion = allowSkip ? '1.0.0' : (item.updatePrompt.targetVersion || '1.0.4');

          // Broadcast Announcement Banner (visible across all pages in installed mobile app)
          if (!ecosystemState.broadcast) ecosystemState.broadcast = {};
          ecosystemState.broadcast.enabled = true;
          ecosystemState.broadcast.type = 'announcement';
          ecosystemState.broadcast.headline = item.updatePrompt.title || 'PixKit 1.0.4 is Now Available';
          ecosystemState.broadcast.message = 'A newer build of PixKit is ready. Update now on Google Play for new features and bug fixes.';
          ecosystemState.broadcast.actionLabel = 'Update via Google Play';
          ecosystemState.broadcast.actionUrl = item.updatePrompt.updateUrl || 'https://play.google.com/store/apps/details?id=com.pixkit.studio';
          ecosystemState.broadcast.targetPlatform = 'all';
          ecosystemState.broadcast.dismissible = allowSkip;
        } else {
          ecosystemState.versionControl.mobile.forceUpdate = false;
          ecosystemState.versionControl.mobile.minSupportedVersion = '1.0.0';
          if (ecosystemState.broadcast) ecosystemState.broadcast.enabled = false;
        }
      }

    }

    // Sync tool overrides into featureFlags.mobile for active/latest versions so connected phones respect toggles immediately
    if (item.status === 'latest' || item.versionName === '1.0.4' || item.versionName === '1.0.3' || item.versionName === '1.0.2') {
      if (!ecosystemState.featureFlags) ecosystemState.featureFlags = {};
      if (!ecosystemState.featureFlags.mobile) ecosystemState.featureFlags.mobile = {};
      ALL_TOOLS_SCHEMA.forEach(cat => {
        if (!ecosystemState.featureFlags.mobile[cat.categoryKey]) ecosystemState.featureFlags.mobile[cat.categoryKey] = {};
        cat.tools.forEach(tool => {
          if (item.featureOverrides && item.featureOverrides[tool.id] === false) {
            ecosystemState.featureFlags.mobile[cat.categoryKey][tool.id] = false;
          } else if (item.featureOverrides && item.featureOverrides[tool.id] === true) {
            ecosystemState.featureFlags.mobile[cat.categoryKey][tool.id] = true;
          }
        });
      });
    }

    saveEcosystemState();
    renderVersionRegistryTable();
    closeManageVersionModal();
    showToast(`✓ Controls saved for Release v${versionName}!`, 'success');
  };

  window.deleteVersionRelease = function (versionName) {
    if (!confirm(`Are you sure you want to remove Release v${versionName} from the registry?`)) return;
    const list = getVersionRegistryList();
    const index = list.findIndex(v => v.versionName === versionName);
    if (index >= 0) {
      list.splice(index, 1);
      saveEcosystemState();
      renderVersionRegistryTable();
      showToast(`Release v${versionName} removed.`, 'info');
    }
  };

  // =========================================================================
  // 6. Supporter & Leaderboard Moderation (Real-Time Cloud & 1-Min Auto-Refresh)
  // =========================================================================

  let supportersRef = null;
  let lastSyncTimestamp = Date.now();
  let refreshSecondsRemaining = 60;
  let autoRefreshTimer = null;
  let countdownTimer = null;

  function updateSyncUIStatus(statusText, isOnline = true) {
    const textEl = document.getElementById('supportersSyncStatusText');
    const dotEl = document.getElementById('supportersPulseDot');
    if (textEl) textEl.textContent = statusText;
    if (dotEl) {
      if (isOnline) {
        dotEl.style.background = 'var(--admin-emerald)';
        dotEl.style.boxShadow = '0 0 10px var(--admin-emerald)';
      } else {
        dotEl.style.background = 'var(--admin-amber)';
        dotEl.style.boxShadow = '0 0 10px var(--admin-amber)';
      }
    }
  }

  function initFirebaseSupportersSync() {
    try {
      const rtdb = getRTDB();
      if (rtdb) {
        supportersRef = rtdb.ref('supporters');

        // Real-Time listener for any donation worldwide
        supportersRef.on('value', snapshot => {
          const val = snapshot.val();
          if (val) {
            let list = Array.isArray(val) ? val : Object.values(val);
            // Purge dummy mockups like Marcus Vance or sup_initial_01
            supportersData = list.filter(s => s && s.id !== 'sup_initial_01' && s.name !== 'Marcus Vance');
            if (supportersData.length !== list.length) {
              supportersRef.set(supportersData);
            }
          } else {
            supportersData = [];
          }
          lastSyncTimestamp = Date.now();
          updateSyncUIStatus('Firebase Real-Time Stream Active', true);
          renderSupportersTable();
        }, error => {
          console.warn('Firebase RTDB error:', error);
          updateSyncUIStatus('Local Cache / Polling Active', false);
        });
      }
    } catch (err) {
      console.warn('Firebase init error:', err);
      updateSyncUIStatus('Local Cache Mode', false);
    }
  }

  let currentSupportersTimeframe = 'all'; // 'all' (All-Time) | 'yearly' | 'monthly' | 'weekly'
  window.currentSupportersTimeframe = currentSupportersTimeframe;

  window.setSupportersTimeframe = function (tf) {
    currentSupportersTimeframe = tf;
    window.currentSupportersTimeframe = tf;

    ['all', 'yearly', 'monthly', 'weekly'].forEach(k => {
      const btnId = `btn-tf-${k === 'all' ? 'all' : (k === 'yearly' ? 'year' : (k === 'monthly' ? 'month' : 'week'))}`;
      const btn = document.getElementById(btnId);
      if (btn) btn.classList.toggle('active', k === tf);
    });

    renderSupportersTable();
  };

  function isWithinTimeframe(timestamp, timeframe) {
    if (!timestamp || timeframe === 'all') return true;
    const ts = typeof timestamp === 'number' ? timestamp : new Date(timestamp).getTime();
    if (isNaN(ts) || ts <= 0) return true;

    const now = new Date();

    if (timeframe === 'weekly') {
      // Current Calendar Week (Monday 00:00:00 to now, refreshes every Monday)
      const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const day = startOfWeek.getDay();
      const diffToMonday = (day === 0 ? -6 : 1) - day;
      startOfWeek.setDate(startOfWeek.getDate() + diffToMonday);
      startOfWeek.setHours(0, 0, 0, 0);
      return ts >= startOfWeek.getTime();
    }

    if (timeframe === 'monthly') {
      // Current Calendar Month (1st of this month 00:00:00 to now, refreshes on 1st of each month)
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      return ts >= startOfMonth.getTime();
    }

    if (timeframe === 'yearly') {
      // Current Calendar Year (Jan 1 of this year 00:00:00 to now, refreshes on Jan 1)
      const startOfYear = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      return ts >= startOfYear.getTime();
    }

    return true;
  }

  function updateLeaderboardMetricStatus() {
    const statusEl = document.getElementById('metricLeaderboardStatus');
    const subtextEl = document.getElementById('metricLeaderboardSubtext');
    if (!statusEl || !subtextEl) return;

    const isLive = ecosystemState?.featureFlags?.web?.community?.leaderboard !== false;

    if (isLive) {
      statusEl.innerHTML = '<span style="color: var(--admin-emerald); font-weight: 800;">● Active &amp; Visible</span>';
      subtextEl.innerHTML = `Live on pixkit.site &nbsp;•&nbsp; <button type="button" onclick="quickToggleLeaderboard()" style="background:none; border:none; color:var(--admin-lime); text-decoration:underline; font-weight:700; cursor:pointer; font-size:12px; padding:0;">Pause</button>`;
    } else {
      statusEl.innerHTML = '<span style="color: var(--admin-amber); font-weight: 800;">○ Hidden / Paused</span>';
      subtextEl.innerHTML = `Disabled on pixkit.site &nbsp;•&nbsp; <button type="button" onclick="quickToggleLeaderboard()" style="background:none; border:none; color:var(--admin-lime); text-decoration:underline; font-weight:700; cursor:pointer; font-size:12px; padding:0;">Turn On</button>`;
    }
  }
  window.updateLeaderboardMetricStatus = updateLeaderboardMetricStatus;

  window.quickToggleLeaderboard = async function () {
    if (!ecosystemState) return;
    ensureFeatureFlagsStructure();
    const current = ecosystemState?.featureFlags?.web?.community?.leaderboard !== false;
    ecosystemState.featureFlags.web.community.leaderboard = !current;
    await saveEcosystemState();
    updateLeaderboardMetricStatus();
    renderFeatureFlagsUI();
    showToast(`Public Leaderboard is now ${!current ? 'ENABLED' : 'PAUSED'} on pixkit.site!`, 'success');
  };

  async function loadSupportersData() {
    let loaded = false;

    // 1. Try Firebase RTDB
    if (supportersRef) {
      try {
        const snap = await supportersRef.once('value');
        const val = snap.val();
        if (val) {
          let list = Array.isArray(val) ? val : Object.values(val);
          supportersData = list.filter(s => s && s.id !== 'sup_initial_01' && s.name !== 'Marcus Vance');
          if (supportersData.length !== list.length) {
            supportersRef.set(supportersData);
          }
          loaded = true;
          updateSyncUIStatus('Firebase Real-Time Stream Active', true);
        }
      } catch (_) {}
    }

    // 2. Try Local Dedicated REST API (/api/supporters)
    if (!loaded) {
      try {
        const res = await fetch(SUPPORTERS_API + '?t=' + Date.now());
        if (res.ok) {
          const apiData = await res.json();
          if (Array.isArray(apiData)) {
            supportersData = apiData.filter(s => s && s.id !== 'sup_initial_01' && s.name !== 'Marcus Vance');
            loaded = true;
            updateSyncUIStatus('Dedicated Admin Server Connected', true);
          }
        }
      } catch (_) {}
    }

    // 3. Try Static Config File (config/supporters.json for GitHub Pages)
    if (!loaded) {
      try {
        const staticRes = await fetch('config/supporters.json?t=' + Date.now());
        if (staticRes.ok) {
          const staticData = await staticRes.json();
          if (Array.isArray(staticData)) {
            supportersData = staticData.filter(s => s && s.id !== 'sup_initial_01' && s.name !== 'Marcus Vance');
            loaded = true;
            updateSyncUIStatus('Static Cloud Config Loaded', true);
          }
        }
      } catch (_) {}
    }

    // 4. Try Browser LocalStorage Cache
    if (!loaded) {
      try {
        const local = localStorage.getItem('pixkit_leaderboard_supporters_v2');
        if (local) {
          const parsed = JSON.parse(local);
          if (Array.isArray(parsed)) {
            supportersData = parsed.filter(s => s && s.id !== 'sup_initial_01' && s.name !== 'Marcus Vance');
            localStorage.setItem('pixkit_leaderboard_supporters_v2', JSON.stringify(supportersData));
            loaded = true;
            updateSyncUIStatus('Local Storage Loaded', true);
          }
        }
      } catch (_) {}
    }

    // 5. Final fallback: If still empty, keep as empty array (0 mockups)
    if (!loaded || !Array.isArray(supportersData)) {
      supportersData = [];
    }

    lastSyncTimestamp = Date.now();
    renderSupportersTable();
  }

  async function saveSupportersData() {
    try {
      supportersData = supportersData.filter(s => s && s.id !== 'sup_initial_01' && s.name !== 'Marcus Vance');
      localStorage.setItem('pixkit_leaderboard_supporters_v2', JSON.stringify(supportersData));

      // 1. Save to Firebase RTDB in real time
      if (supportersRef) {
        await supportersRef.set(supportersData);
      }

      // 2. Save to local REST API if available
      await fetch(SUPPORTERS_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(supportersData)
      });
    } catch (_) {}

    lastSyncTimestamp = Date.now();
    renderSupportersTable();
  }

  window.clearAllSupportersMockups = async function () {
    if (!confirm('Clear all mockup and test supporter records? Total collection will be reset to $0.00.')) {
      return;
    }
    supportersData = [];
    try {
      localStorage.removeItem('pixkit_leaderboard_supporters_v2');
      localStorage.setItem('pixkit_leaderboard_supporters_v2', JSON.stringify([]));
    } catch (_) {}

    if (supportersRef) {
      try {
        await supportersRef.set([]);
      } catch (_) {}
    }

    try {
      await fetch(SUPPORTERS_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([])
      });
    } catch (_) {}

    renderSupportersTable();
    showToast('Mockup data completely cleared! Collection reset to $0.00.', 'success');
  };

  window.refreshSupportersData = async function (isAuto = false) {
    const btn = document.getElementById('btnManualRefreshSupporters');
    if (btn) btn.classList.add('is-spinning');

    await loadSupportersData();

    refreshSecondsRemaining = 60;
    const badge = document.getElementById('supportersRefreshTimerBadge');
    if (badge) badge.textContent = 'Auto-refreshes in 60s';

    if (btn) {
      setTimeout(() => { btn.classList.remove('is-spinning'); }, 500);
    }

    if (!isAuto) {
      showToast('Supporters & finance data refreshed live!', 'success');
    }
  };

  function startSupportersAutoRefreshEngine() {
    if (autoRefreshTimer) clearInterval(autoRefreshTimer);
    if (countdownTimer) clearInterval(countdownTimer);

    refreshSecondsRemaining = 60;

    // 1-minute recurring poll
    autoRefreshTimer = setInterval(() => {
      window.refreshSupportersData(true);
    }, 60000);

    // 1-second countdown display updater
    countdownTimer = setInterval(() => {
      refreshSecondsRemaining--;
      if (refreshSecondsRemaining < 0) refreshSecondsRemaining = 60;

      const badge = document.getElementById('supportersRefreshTimerBadge');
      if (badge) {
        badge.textContent = `Auto-refreshes in ${refreshSecondsRemaining}s`;
      }

      const timeTag = document.getElementById('supportersLastSyncBadge');
      if (timeTag) {
        const secAgo = Math.floor((Date.now() - lastSyncTimestamp) / 1000);
        if (secAgo < 5) {
          timeTag.textContent = 'Last synced: Just now';
        } else if (secAgo < 60) {
          timeTag.textContent = `Last synced: ${secAgo}s ago`;
        } else {
          timeTag.textContent = `Last synced: ${Math.floor(secAgo / 60)}m ago`;
        }
      }
    }, 1000);
  }

  function renderSupportersTable() {
    const tbody = document.getElementById('supportersTableBody');
    if (!tbody) return;

    if (!Array.isArray(supportersData)) supportersData = [];
    supportersData = supportersData.filter(s => s && s.id !== 'sup_initial_01' && s.name !== 'Marcus Vance');

    // 1. Timeframe filter
    const timeframeSupporters = supportersData.filter(s => isWithinTimeframe(s.timestamp, currentSupportersTimeframe));

    // 2. Metrics calculation based on selected timeframe
    let totalUSD = 0;
    const uniqueBackers = new Set();
    let visibleBackersCount = 0;

    timeframeSupporters.forEach(s => {
      const amt = Number(s.amount) || 0;
      const usdVal = adminToUSD(amt, s.currency);

      totalUSD += usdVal;

      const idKey = (s.name || '').trim().toLowerCase() || s.id;
      uniqueBackers.add(idKey);
      if (s.hidden !== true) {
        visibleBackersCount++;
      }
    });

    const totalEl = document.getElementById('metricTotalCollection');
    const countEl = document.getElementById('metricSupportersCount');
    const breakdownEl = document.getElementById('metricTotalBreakdown');
    const backersSubtext = document.getElementById('metricBackersSubtext');

    if (totalEl) totalEl.textContent = '$' + totalUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (countEl) countEl.textContent = uniqueBackers.size;

    const now = new Date();
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const tfLabels = {
      weekly: 'This week (Refreshes Mondays)',
      monthly: `This month (${monthNames[now.getMonth()]}) • Refreshes 1st`,
      yearly: `This year (${now.getFullYear()}) • Refreshes Jan 1`,
      all: 'All-time cumulative'
    };
    const tfLabel = tfLabels[currentSupportersTimeframe] || 'All-time';

    const anonymousCount = timeframeSupporters.length - visibleBackersCount;
    if (breakdownEl) {
      breakdownEl.textContent = `${tfLabel} • ${timeframeSupporters.length} contribution${timeframeSupporters.length === 1 ? '' : 's'}${anonymousCount > 0 ? ` (${visibleBackersCount} visible on board, ${anonymousCount} anonymous)` : ''}`;
    }
    if (backersSubtext) {
      backersSubtext.textContent = `${uniqueBackers.size} unique donor${uniqueBackers.size === 1 ? '' : 's'} (${visibleBackersCount} visible on leaderboard)`;
    }

    updateLeaderboardMetricStatus();

    // 3. Search query filter
    const searchVal = (document.getElementById('supporterSearchInput')?.value || '').toLowerCase().trim();
    let filtered = timeframeSupporters.filter(s => {
      if (!searchVal) return true;
      const name = (s.name || '').toLowerCase();
      const note = (s.note || '').toLowerCase();
      return name.includes(searchVal) || note.includes(searchVal);
    });

    // 4. Sort by amount descending (highest sponsor first)
    filtered.sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));

    if (filtered.length === 0) {
      if (supportersData.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; color: var(--admin-muted); padding: 44px 20px;">
              <div style="font-size: 26px; margin-bottom: 8px;">🌱</div>
              <strong style="color: var(--admin-ink); font-size: 14.5px;">No supporters recorded yet</strong>
              <p style="margin: 6px 0 0; font-size: 12.5px;">Real donor contributions will appear here live as they arrive.</p>
            </td>
          </tr>`;
      } else {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; color: var(--admin-muted); padding: 36px 20px;">
              No supporter records found matching "${escapeHtml(searchVal || tfLabel)}".
            </td>
          </tr>`;
      }
      return;
    }

    tbody.innerHTML = filtered.map((s, idx) => {
      const isHidden = s.hidden === true;
      const currencySymbol = s.currency === 'INR' ? '₹' : (s.currency === 'EUR' ? '€' : (s.currency === 'GBP' ? '£' : '$'));
      const formattedAmt = Number(s.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const dateStr = new Date(s.timestamp || Date.now()).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

      return `
        <tr style="${isHidden ? 'opacity: 0.75; background: rgba(245, 158, 11, 0.03);' : ''}">
          <td><strong>#${idx + 1}</strong></td>
          <td>
            <strong>${escapeHtml(s.name || 'Anonymous Supporter')}</strong>
            ${isHidden ? '<span class="platform-status-tag" style="margin-left: 8px; font-size: 10px; background: rgba(245, 158, 11, 0.15); color: var(--admin-amber); border-color: rgba(245, 158, 11, 0.3);">Anonymous (Unlisted)</span>' : ''}
            ${s.note ? `<br><small style="color:var(--admin-muted);font-style:italic;">"${escapeHtml(s.note)}"</small>` : ''}
          </td>
          <td>
            <span style="font-weight: 800; color: var(--admin-lime);">
              ${currencySymbol}${formattedAmt} <small style="font-size:10.5px; opacity:0.8;">${s.currency || 'USD'}</small>
            </span>
          </td>
          <td><span class="platform-status-tag status-live">${escapeHtml(s.badge || 'Supporter')}</span></td>
          <td>${dateStr}</td>
          <td>
            <button class="table-btn" onclick="openEditSupporterModal(${escapeHtml(JSON.stringify(String(s.id || '')))})" title="Edit supporter name, amount, badge, or note">
              Edit
            </button>
            <button class="table-btn" onclick="toggleHideSupporter(${escapeHtml(JSON.stringify(String(s.id || '')))})" title="${isHidden ? 'Show on public leaderboard' : 'Hide from public leaderboard'}">
              ${isHidden ? 'Unhide' : 'Hide'}
            </button>
            <button class="table-btn danger" onclick="deleteSupporter(${escapeHtml(JSON.stringify(String(s.id || '')))})" title="Delete permanently">
              Delete
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // Live 24h cached FX rates for admin USD normalization
  const ADMIN_FX_CACHE_KEY = 'pixkit_admin_fx_rates_v1';
  let adminLiveRates = { INR: 85, EUR: 0.92, GBP: 0.78 };
  (function initAdminFxRates() {
    try {
      const cached = localStorage.getItem(ADMIN_FX_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.rates && parsed.rates.INR) {
          adminLiveRates = Object.assign({}, adminLiveRates, parsed.rates);
          if (parsed.ts && (Date.now() - parsed.ts) < 24 * 60 * 60 * 1000) return;
        }
      }
    } catch (_) {}
    if (typeof fetch !== 'function') return;
    fetch('https://open.er-api.com/v6/latest/USD')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (!data || !data.rates || !data.rates.INR) return;
        adminLiveRates = {
          INR: data.rates.INR,
          EUR: data.rates.EUR || adminLiveRates.EUR,
          GBP: data.rates.GBP || adminLiveRates.GBP
        };
        try {
          localStorage.setItem(ADMIN_FX_CACHE_KEY, JSON.stringify({ ts: Date.now(), rates: adminLiveRates }));
        } catch (_) {}
        if (typeof renderSupportersTable === 'function') renderSupportersTable();
      })
      .catch(() => {});
  })();

  function adminToUSD(amount, currency) {
    const num = Number(amount) || 0;
    if (!currency || currency === 'USD') return num;
    const rate = adminLiveRates[currency];
    return rate ? num / rate : num;
  }

  // Calculate supporter badge based on normalized USD
  function calculateSupporterBadge(amount, currency) {
    const usd = adminToUSD(amount, currency);

    if (usd >= 50) return 'Patron';
    if (usd >= 15) return 'Backer';
    return 'Supporter';
  }

  window.openAddSupporterModal = function () {
    const overlay = document.getElementById('supporterModalOverlay');
    const form = document.getElementById('supporterModalForm');
    const title = document.getElementById('supporterModalTitle');
    if (!overlay || !form) return;

    form.reset();
    document.getElementById('modalSupporterId').value = '';
    if (title) title.textContent = '+ Add Manual Sponsor';
    document.getElementById('modalSupporterAmount').value = '25.00';
    document.getElementById('modalSupporterCurrency').value = 'USD';
    document.getElementById('modalSupporterBadge').value = 'Auto';
    document.getElementById('modalSupporterHidden').checked = false;

    overlay.style.display = 'flex';
    setTimeout(() => {
      document.getElementById('modalSupporterName')?.focus();
    }, 50);
  };
  window.addManualSupporter = window.openAddSupporterModal;

  window.openEditSupporterModal = function (id) {
    const sup = supportersData.find(s => s.id === id);
    if (!sup) return;

    const overlay = document.getElementById('supporterModalOverlay');
    const title = document.getElementById('supporterModalTitle');
    if (!overlay) return;

    document.getElementById('modalSupporterId').value = sup.id;
    if (title) title.textContent = `Edit Supporter — ${sup.name || 'Anonymous'}`;

    document.getElementById('modalSupporterName').value = sup.name || '';
    document.getElementById('modalSupporterAmount').value = Number(sup.amount) || '';
    document.getElementById('modalSupporterCurrency').value = sup.currency || 'USD';
    document.getElementById('modalSupporterBadge').value = sup.badge || 'Auto';
    document.getElementById('modalSupporterNote').value = sup.note || '';
    document.getElementById('modalSupporterHidden').checked = sup.hidden === true;

    overlay.style.display = 'flex';
    setTimeout(() => {
      document.getElementById('modalSupporterName')?.focus();
    }, 50);
  };

  window.closeSupporterModal = function () {
    const overlay = document.getElementById('supporterModalOverlay');
    if (overlay) overlay.style.display = 'none';
  };

  window.handleSupporterModalBackdrop = function (e) {
    if (e.target.id === 'supporterModalOverlay') {
      window.closeSupporterModal();
    }
  };

  window.handleSaveSupporterModal = async function (e) {
    e.preventDefault();
    const id = document.getElementById('modalSupporterId').value;
    const name = (document.getElementById('modalSupporterName').value || '').trim() || 'Anonymous Supporter';
    const amount = parseFloat(document.getElementById('modalSupporterAmount').value) || 0;
    const currency = document.getElementById('modalSupporterCurrency').value || 'USD';
    let badge = document.getElementById('modalSupporterBadge').value || 'Auto';
    if (badge === 'Auto') {
      badge = calculateSupporterBadge(amount, currency);
    }
    const note = (document.getElementById('modalSupporterNote').value || '').trim();
    const hidden = document.getElementById('modalSupporterHidden').checked;

    if (id) {
      // Editing existing supporter
      const existing = supportersData.find(s => s.id === id);
      if (existing) {
        existing.name = name;
        existing.amount = amount;
        existing.currency = currency;
        existing.badge = badge;
        existing.note = note;
        existing.hidden = hidden;
        await saveSupportersData();
        showToast(`Supporter "${name}" updated successfully!`, 'success');
      }
    } else {
      // Adding new supporter
      const newSup = {
        id: 'sup_manual_' + Date.now(),
        name: name,
        amount: amount,
        currency: currency,
        badge: badge,
        note: note,
        timestamp: Date.now(),
        platform: 'web',
        verified: true,
        hidden: hidden
      };
      supportersData.unshift(newSup);
      await saveSupportersData();
      showToast(`Added supporter "${name}" ($${amount})!`, 'success');
    }

    window.closeSupporterModal();
    renderSupportersTable();
  };

  window.toggleHideSupporter = function (id) {
    const item = supportersData.find(s => s.id === id);
    if (item) {
      item.hidden = !item.hidden;
      saveSupportersData();
      showToast(item.hidden ? 'Supporter hidden from public board' : 'Supporter unhidden', 'info');
    }
  };

  window.deleteSupporter = function (id) {
    if (confirm('Delete this supporter record permanently?')) {
      supportersData = supportersData.filter(s => s.id !== id);
      saveSupportersData();
      showToast('Record deleted', 'info');
    }
  };

  window.exportSupportersCSV = function () {
    if (!supportersData || supportersData.length === 0) {
      alert('No supporter records to export.');
      return;
    }
    let csv = 'ID,Name,Amount,Currency,Badge,Date,Note,Hidden\n';
    supportersData.forEach(s => {
      const d = s.timestamp ? new Date(s.timestamp).toISOString() : '';
      csv += `"${s.id}","${(s.name||'').replace(/"/g, '""')}",${s.amount},"${s.currency||'USD'}","${s.badge||'Supporter'}","${d}","${(s.note||'').replace(/"/g, '""')}",${s.hidden ? 'true' : 'false'}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pixkit_supporters_${Date.now()}.csv`;
    a.click();
    showToast('Supporters CSV exported!', 'success');
  };

  window.filterSupportersTable = function () {
    renderSupportersTable();
  };

  // =========================================================================
  // 7. Utilities & Toast Notifications
  // =========================================================================

  function showToast(msg, type = 'info') {
    let toast = document.getElementById('adminToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'adminToast';
      toast.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 9999999;
        background: #D7F36A;
        color: #121310;
        padding: 12px 22px;
        border-radius: 12px;
        font-weight: 800;
        font-size: 13.5px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        transition: opacity 0.3s ease;
      `;
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.opacity = '1';
    setTimeout(() => { toast.style.opacity = '0'; }, 3000);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag));
  }

  // =========================================================================
  // Admin Diagnostics Suite Integration (25 In-Memory Client Engines)
  // =========================================================================

  let adminDiagResults = [];
  let currentAdminDiagFilter = 'all';

  window.filterAdminDiag = function (filter, btn) {
    currentAdminDiagFilter = filter;
    if (btn && btn.parentElement) {
      btn.parentElement.querySelectorAll('.diag-filter-pill').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
    }

    const rows = document.querySelectorAll('.admin-diag-row');
    rows.forEach(row => {
      const cat = row.getAttribute('data-category');
      const status = row.getAttribute('data-status');
      if (filter === 'all') {
        row.style.display = '';
      } else if (filter === 'failed') {
        row.style.display = status === 'fail' ? '' : 'none';
      } else if (filter === cat) {
        row.style.display = '';
      } else {
        row.style.display = 'none';
      }
    });
  };

  window.runAdminDiagnostics = async function () {
    if (!window.PixKitDiagnostics) {
      showToast('Diagnostics engine not loaded. Please refresh.', 'error');
      return;
    }

    const runBtn = document.getElementById('admin-diag-run-btn');
    const progressBar = document.getElementById('admin-diag-progress-fill');
    const progressText = document.getElementById('admin-diag-progress-text');
    const container = document.getElementById('admin-diag-results-container');
    const metricPassed = document.getElementById('admin-diag-stat-passed');
    const metricFailed = document.getElementById('admin-diag-stat-failed');
    const metricDuration = document.getElementById('admin-diag-stat-duration');
    const metricStatus = document.getElementById('admin-diag-stat-status');

    if (runBtn) {
      runBtn.disabled = true;
      runBtn.innerHTML = `
        <svg class="spin-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
        <span>Running Synthetic Tests...</span>
      `;
    }

    if (progressBar) progressBar.style.width = '0%';
    if (progressText) progressText.textContent = 'Initializing test harness...';
    if (metricStatus) {
      metricStatus.textContent = 'Executing...';
      metricStatus.style.color = 'var(--admin-amber)';
    }

    if (container) container.innerHTML = '';
    adminDiagResults = [];

    try {
      const suiteResults = await window.PixKitDiagnostics.run(e => {
        if (e.phase === 'running') {
          const pct = Math.round(((e.index - 1) / e.total) * 100);
          if (progressBar) progressBar.style.width = `${pct}%`;
          if (progressText) progressText.textContent = `Testing [${e.currentTest.category}] ${e.currentTest.name}... (${e.index}/${e.total})`;
        } else if (e.phase === 'progress') {
          const pct = Math.round((e.index / e.total) * 100);
          if (progressBar) progressBar.style.width = `${pct}%`;
          if (progressText) progressText.textContent = `Completed ${e.index}/${e.total} tests (${e.passedCount} passed, ${e.failedCount} failed)`;
          if (metricPassed) metricPassed.textContent = e.passedCount;
          if (metricFailed) metricFailed.textContent = e.failedCount;

          adminDiagResults.push(e.result);
          renderAdminDiagRow(e.result, container);
        } else if (e.phase === 'completed') {
          if (progressBar) progressBar.style.width = '100%';
          if (progressText) progressText.textContent = `Completed all ${e.summary.total} tests in ${e.summary.durationSeconds}s!`;
          if (metricDuration) metricDuration.textContent = `${e.summary.durationSeconds}s`;
          if (metricStatus) {
            if (e.summary.failed === 0) {
              metricStatus.textContent = '100% Operational';
              metricStatus.style.color = 'var(--admin-emerald)';
            } else {
              metricStatus.textContent = `${e.summary.failed} Failed`;
              metricStatus.style.color = 'var(--admin-red)';
            }
          }
        }
      });

      showToast(`Diagnostic Complete: ${suiteResults.passed}/${suiteResults.total} tests passed!`, suiteResults.failed === 0 ? 'success' : 'error');
    } catch (err) {
      console.error('[Admin Diagnostics Error]', err);
      showToast('Diagnostics runner encountered an error: ' + err.message, 'error');
    } finally {
      if (runBtn) {
        runBtn.disabled = false;
        runBtn.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          <span>Re-Run All 25 Tests</span>
        `;
      }
    }
  };

  function renderAdminDiagRow(item, container) {
    if (!container) return;

    let catKey = 'edit';
    let catBadge = 'Edit Suite';
    if (item.category === 'convert') {
      catKey = 'convert';
      catBadge = 'Convert Suite';
    } else if (item.category === 'document' || item.category === 'pdf') {
      catKey = 'pdf';
      catBadge = 'PDF Suite';
    }

    const row = document.createElement('div');
    row.className = `admin-diag-row ${item.status === 'pass' ? 'diag-pass' : 'diag-fail'}`;
    row.setAttribute('data-category', catKey);
    row.setAttribute('data-status', item.status);

    const isHidden = currentAdminDiagFilter !== 'all' && 
      (currentAdminDiagFilter === 'failed' ? item.status !== 'fail' : currentAdminDiagFilter !== catKey);
    if (isHidden) row.style.display = 'none';

    const statusBadge = item.status === 'pass'
      ? `<span class="diag-status-tag tag-pass">PASS</span>`
      : `<span class="diag-status-tag tag-fail">FAIL</span>`;

    row.innerHTML = `
      <div class="diag-col-status">${statusBadge}</div>
      <div class="diag-col-info">
        <div class="diag-test-header">
          <span class="diag-test-name">${escapeHtml(item.name)}</span>
          <span class="diag-cat-badge diag-cat-${catKey}">${catBadge}</span>
          <span class="diag-duration">${item.duration}ms</span>
        </div>
        <div class="diag-test-detail">${escapeHtml(item.status === 'pass' ? item.details : item.error)}</div>
      </div>
    `;

    container.appendChild(row);
  }

  window.copyAdminDiagReport = function () {
    if (!adminDiagResults || !adminDiagResults.length) {
      showToast('No diagnostic results to copy. Run tests first.', 'info');
      return;
    }

    const passed = adminDiagResults.filter(r => r.status === 'pass').length;
    const failed = adminDiagResults.filter(r => r.status === 'fail').length;
    const now = new Date().toLocaleString();

    let report = `# PixKit Tool Diagnostics Report\n`;
    report += `Generated: ${now}\n`;
    report += `Platform: Localhost Dev / Master Fleet Admin\n`;
    report += `Summary: ${passed}/${adminDiagResults.length} Passed (${failed} Failed)\n\n`;
    report += `| Status | Suite | Tool Name | Latency | Details |\n`;
    report += `|:------:|:-----:|:----------|:-------:|:--------|\n`;

    adminDiagResults.forEach(r => {
      const s = r.status === 'pass' ? 'PASS' : 'FAIL';
      const c = r.category.toUpperCase();
      const det = (r.status === 'pass' ? r.details : r.error).replace(/\|/g, '\\|');
      report += `| ${s} | ${c} | ${r.name} | ${r.duration}ms | ${det} |\n`;
    });

    navigator.clipboard.writeText(report).then(() => {
      showToast('Diagnostic report copied to clipboard in Markdown format!', 'success');
    }).catch(() => {
      showToast('Failed to copy to clipboard', 'error');
    });
  };

  // =========================================================================
  // Tool Usage & Conversion Analytics (Impressions vs Completions)
  // =========================================================================

  let toolAnalyticsData = {};
  let currentAnalyticsPlatform = 'web';
  let currentAnalyticsPeriod = 'all'; // 'all' | 'daily' | 'weekly' | 'monthly' | 'yearly'
  let currentAnalyticsBucket = '';

  function getDefaultAnalyticsBuckets() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
    return {
      daily: `${yyyy}-${mm}-${dd}`,
      weekly: `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`,
      monthly: `${yyyy}-${mm}`,
      yearly: `${yyyy}`,
    };
  }

  window.setAnalyticsPlatform = function (plat, btn) {
    currentAnalyticsPlatform = plat || 'web';
    document.querySelectorAll('#taPlatformTabs .platform-pill-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderToolAnalytics();
  };

  window.setAnalyticsPeriod = function (period, btn) {
    currentAnalyticsPeriod = period || 'all';
    currentAnalyticsBucket = '';
    document.querySelectorAll('#taPeriodTabs .seg-btn, #taPeriodTabs .platform-pill-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderToolAnalytics();
  };

  window.setAnalyticsBucket = function (bucketKey) {
    currentAnalyticsBucket = bucketKey || '';
    renderToolAnalytics();
  };

  window.loadToolAnalytics = async function () {
    try {
      const rtdb = getRTDB();
      if (!rtdb) return;
      const snap = await rtdb.ref('toolAnalytics').once('value');
      toolAnalyticsData = snap.val() || {};
      renderToolAnalytics();
    } catch (e) {
      console.warn('loadToolAnalytics failed:', e);
    }
  };

  function initToolAnalyticsRealtime() {
    try {
      const rtdb = getRTDB();
      if (!rtdb) return;
      rtdb.ref('toolAnalytics').on('value', snap => {
        toolAnalyticsData = snap.val() || {};
        renderToolAnalytics();
      });
    } catch (e) {
      console.warn('initToolAnalyticsRealtime failed:', e);
    }
  }

  window.resetToolAnalytics = async function () {
    const label = currentAnalyticsPlatform === 'all' ? 'ALL platforms' : currentAnalyticsPlatform.toUpperCase();
    if (!confirm(`Reset tool impressions & completions for ${label}?`)) return;
    try {
      const rtdb = getRTDB();
      if (!rtdb) return;
      if (currentAnalyticsPlatform === 'all') {
        await rtdb.ref('toolAnalytics').remove();
      } else {
        await rtdb.ref(`toolAnalytics/${currentAnalyticsPlatform}`).remove();
      }
      showToast(`Tool analytics reset for ${label}`, 'info');
    } catch (e) {
      showToast('Failed to reset analytics: ' + (e.message || e), 'error');
    }
  };

  function renderOverviewDashboard() {
    const openBugsEl = document.getElementById('overviewOpenBugsCount');
    const openBugsSubEl = document.getElementById('overviewOpenBugsSub');
    if (openBugsEl) {
      const openCount = bugReportsCache.filter(r => r.status !== 'done').length;
      openBugsEl.textContent = String(openCount);
      openBugsEl.style.color = openCount > 0 ? 'var(--admin-amber)' : 'var(--admin-emerald)';
      if (openBugsSubEl) {
        openBugsSubEl.textContent = `${bugReportsCache.length} total · Click to inspect`;
      }
    }

    const recentBugsEl = document.getElementById('overviewRecentBugsList');
    if (recentBugsEl) {
      const q = (document.getElementById('overviewBugSearchInput')?.value || '').trim().toLowerCase();
      const filteredRecent = q
        ? bugReportsCache.filter(r => {
            const hay = `${r.id || ''} ${r.tool || ''} ${r.category || ''} ${r.email || ''} ${r.name || ''} ${r.device || ''} ${r.message || ''} ${platformLabel(r.platform)} ${r.status || ''}`.toLowerCase();
            return hay.includes(q);
          }).slice(0, 6)
        : bugReportsCache.slice(0, 4);

      if (!filteredRecent.length) {
        recentBugsEl.innerHTML = `<div class="overview-empty">${q ? 'No matching bug reports found.' : 'No bug reports recorded.'}</div>`;
      } else {
        recentBugsEl.innerHTML = filteredRecent.map(r => {
          const isDone = r.status === 'done';
          return `
            <div class="overview-list-row" onclick="openBugDetailModal('${escapeHtml(r.id)}')">
              <div class="overview-row-main">
                <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                  <strong>${escapeHtml(r.tool)}</strong>
                  <code class="bug-id-chip">${escapeHtml(r.id)}</code>
                </div>
                <span>${escapeHtml(r.email || r.name || 'User')} · ${escapeHtml(platformLabel(r.platform))}</span>
              </div>
              <span class="bug-status-badge ${isDone ? 'done' : 'open'}">${isDone ? 'Done' : 'Pending'}</span>
            </div>
          `;
        }).join('');
      }
    }

    const topToolsEl = document.getElementById('overviewTopToolsList');
    if (topToolsEl) {
      const toolTotals = {};
      ['web', 'mobile', 'pc'].forEach(p => {
        const platMap = (toolAnalyticsData && toolAnalyticsData[p]) || {};
        Object.keys(platMap).forEach(toolKey => {
          const entry = platMap[toolKey] || {};
          if (!toolTotals[toolKey]) {
            toolTotals[toolKey] = {
              name: entry.name || toolKey,
              impressions: 0,
              completions: 0
            };
          }
          toolTotals[toolKey].impressions += Number(entry.impressions || 0);
          toolTotals[toolKey].completions += Number(entry.completions || 0);
        });
      });
      const sorted = Object.values(toolTotals)
        .filter(t => t.impressions > 0 || t.completions > 0)
        .sort((a, b) => (b.completions - a.completions) || (b.impressions - a.impressions))
        .slice(0, 4);

      if (!sorted.length) {
        topToolsEl.innerHTML = '<div class="overview-empty">No tool activity recorded yet.</div>';
      } else {
        topToolsEl.innerHTML = sorted.map(t => {
          const rate = t.impressions > 0 ? Math.min(100, Math.round((t.completions / t.impressions) * 100)) : 0;
          return `
            <div class="overview-list-row" onclick="switchTab('tool-analytics', document.querySelector('[onclick*=\\'tool-analytics\\']'))">
              <div class="overview-row-main">
                <strong>${escapeHtml(t.name)}</strong>
                <span>${t.impressions.toLocaleString()} opens · ${t.completions.toLocaleString()} completed</span>
              </div>
              <span class="overview-rate-mono">${rate}%</span>
            </div>
          `;
        }).join('');
      }
    }
  }

  function renderToolAnalytics() {
    renderOverviewDashboard();
    const tbody = document.getElementById('taTableBody');
    if (!tbody) return;

    const aggregated = {};
    const platforms = currentAnalyticsPlatform === 'all'
      ? Object.keys(toolAnalyticsData || {})
      : [currentAnalyticsPlatform];
    const defaults = getDefaultAnalyticsBuckets();

    // Populate bucket dropdown for daily/weekly/monthly/yearly
    const bucketSelect = document.getElementById('taBucketSelect');
    const availableBuckets = new Set();
    if (currentAnalyticsPeriod !== 'all') {
      availableBuckets.add(defaults[currentAnalyticsPeriod]);
      platforms.forEach(plat => {
        const periodMap = toolAnalyticsData?.[plat]?.[currentAnalyticsPeriod] || {};
        Object.keys(periodMap).forEach(k => availableBuckets.add(k));
      });
    }
    const sortedBuckets = Array.from(availableBuckets).sort().reverse();
    if (bucketSelect) {
      if (currentAnalyticsPeriod === 'all') {
        bucketSelect.style.display = 'none';
      } else {
        bucketSelect.style.display = 'inline-block';
        if (!currentAnalyticsBucket || !availableBuckets.has(currentAnalyticsBucket)) {
          currentAnalyticsBucket = defaults[currentAnalyticsPeriod] || sortedBuckets[0] || '';
        }
        bucketSelect.innerHTML = sortedBuckets.map(b =>
          `<option value="${escapeHtml(b)}" ${b === currentAnalyticsBucket ? 'selected' : ''}>${escapeHtml(b)}</option>`
        ).join('');
      }
    }

    const RESERVED = new Set(['all', 'daily', 'weekly', 'monthly', 'yearly']);
    platforms.forEach(plat => {
      const platNode = (toolAnalyticsData && toolAnalyticsData[plat]) || {};
      let bucket = {};
      if (currentAnalyticsPeriod === 'all') {
        // Combine structured `all` bucket plus any legacy flat tool entries
        bucket = Object.assign({}, platNode.all || {});
        Object.entries(platNode).forEach(([k, v]) => {
          if (!RESERVED.has(k) && v && typeof v === 'object' && ('impressions' in v || 'completions' in v)) {
            bucket[k] = v;
          }
        });
      } else {
        const targetKey = currentAnalyticsBucket || defaults[currentAnalyticsPeriod];
        bucket = (platNode[currentAnalyticsPeriod] && platNode[currentAnalyticsPeriod][targetKey]) || {};
      }
      Object.entries(bucket).forEach(([toolId, metrics]) => {
        if (!metrics || typeof metrics !== 'object') return;
        if (!aggregated[toolId]) {
          aggregated[toolId] = { toolId, impressions: 0, completions: 0 };
        }
        aggregated[toolId].impressions += Number(metrics.impressions || 0);
        aggregated[toolId].completions += Number(metrics.completions || 0);
      });
    });

    const rows = Object.values(aggregated).sort((a, b) => {
      if (b.completions !== a.completions) return b.completions - a.completions;
      return b.impressions - a.impressions;
    });

    const totalImpressions = rows.reduce((s, r) => s + r.impressions, 0);
    const totalCompletions = rows.reduce((s, r) => s + r.completions, 0);
    const overallRate = totalImpressions > 0 ? Math.round((totalCompletions / totalImpressions) * 100) : 0;

    const elImp = document.getElementById('taTotalImpressions');
    const elComp = document.getElementById('taTotalCompletions');
    const elRate = document.getElementById('taCompletionRate');
    const elTop = document.getElementById('taTopTool');
    const elTopSub = document.getElementById('taTopToolSub');

    if (elImp) elImp.textContent = totalImpressions.toLocaleString();
    if (elComp) elComp.textContent = totalCompletions.toLocaleString();
    if (elRate) elRate.textContent = overallRate + '%';
    const elBar = document.getElementById('taCompletionBar');
    if (elBar) elBar.style.width = overallRate + '%';
    if (elTop && elTopSub) {
      if (rows.length > 0) {
        const top = rows[0];
        elTop.textContent = top.toolId;
        elTopSub.textContent = `${top.completions.toLocaleString()} completions · ${top.impressions.toLocaleString()} opens`;
      } else {
        elTop.textContent = '—';
        elTopSub.textContent = 'No tool activity recorded yet';
      }
    }

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="padding:28px;text-align:center;color:var(--admin-muted);">No tool impressions or completions recorded yet for this platform.</td></tr>';
      return;
    }

    tbody.innerHTML = rows.map((r, idx) => {
      const rate = r.impressions > 0 ? Math.min(100, Math.round((r.completions / r.impressions) * 100)) : (r.completions > 0 ? 100 : 0);
      const dropoff = Math.max(0, r.impressions - r.completions);
      const barColor = rate >= 60 ? '#22c55e' : (rate >= 30 ? '#eab308' : '#ef4444');
      return `
        <tr style="border-bottom:1px solid var(--admin-border);">
          <td style="padding:12px 16px;color:var(--admin-muted);font-weight:700;">${idx + 1}</td>
          <td style="padding:12px 16px;font-weight:700;">${escapeHtml(r.toolId)}</td>
          <td style="padding:12px 16px;text-align:right;font-variant-numeric:tabular-nums;">${r.impressions.toLocaleString()}</td>
          <td style="padding:12px 16px;text-align:right;font-weight:700;color:#22c55e;font-variant-numeric:tabular-nums;">${r.completions.toLocaleString()}</td>
          <td style="padding:12px 16px;text-align:right;color:var(--admin-muted);font-variant-numeric:tabular-nums;">${dropoff.toLocaleString()}</td>
          <td style="padding:12px 16px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <div style="flex:1;height:6px;background:rgba(255,255,255,0.08);border-radius:999px;overflow:hidden;">
                <div style="width:${rate}%;height:100%;background:${barColor};border-radius:999px;"></div>
              </div>
              <span style="min-width:36px;text-align:right;font-weight:700;font-size:12px;">${rate}%</span>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  const ALLOWED_ADMIN_EMAILS = [
    'rishiraj29112009@gmail.com',
    'support.pixkitstudio@gmail.com'
  ];

  function updateAdminAuthUI(user) {
    const statusEl = document.getElementById('adminAuthStatus');
    if (statusEl) {
      if (user && user.email) {
        statusEl.textContent = `Signed in as ${user.email}`;
        statusEl.style.color = '#22c55e';
      } else {
        statusEl.textContent = 'Sign in with your admin Google account to authorize cloud writes.';
        statusEl.style.color = 'var(--admin-muted)';
      }
    }
  }

  window.signInAdminWithGoogle = async function () {
    try {
      getRTDB(); // ensure Firebase app is initialized
      if (typeof firebase === 'undefined' || !firebase.auth) {
        showToast('Firebase Auth SDK not loaded', 'error');
        return;
      }
      const provider = new firebase.auth.GoogleAuthProvider();
      const result = await firebase.auth().signInWithPopup(provider);
      const user = result && result.user;
      const email = (user && user.email ? user.email : '').toLowerCase();
      if (!ALLOWED_ADMIN_EMAILS.includes(email)) {
        await firebase.auth().signOut();
        updateAdminAuthUI(null);
        showToast(`Unauthorized Google account: ${email || 'unknown'}`, 'error');
        return;
      }
      updateAdminAuthUI(user);
      sessionStorage.setItem(SESSION_AUTH_KEY, 'true');
      const lock = document.getElementById('adminLockScreen');
      if (lock) lock.style.display = 'none';
      initDashboard();
      showToast(`Authorized as ${email}`, 'success');
    } catch (err) {
      showToast('Google Sign-In failed: ' + (err && err.message ? err.message : err), 'error');
    }
  };

  function initAdminAuthObserver() {
    try {
      getRTDB();
      if (typeof firebase === 'undefined' || !firebase.auth) return;
      firebase.auth().onAuthStateChanged(user => {
        if (user && user.email && ALLOWED_ADMIN_EMAILS.includes(user.email.toLowerCase())) {
          updateAdminAuthUI(user);
        } else {
          updateAdminAuthUI(null);
        }
      });
    } catch (_) {}
  }

  function initDashboard() {
    loadEcosystemState();
    initFirebaseSupportersSync();
    loadSupportersData();
    startSupportersAutoRefreshEngine();
    initToolAnalyticsRealtime();
    initBugReportsRealtime();
  }

  // =========================================================================
  // Bug Reports Manager (Overview -> Platform Drilldown -> Expandable Modal)
  // =========================================================================
  let bugReportsCache = [];
  let bugStatusFilter = 'all';
  let bugActivePlatform = null; // null = Combined Overview, or 'android' | 'web' | 'desktop'
  let bugReportsListenerAttached = false;
  let bugModalExpanded = false;
  let bugActiveReportId = null;

  function platformLabel(p) {
    if (p === 'android' || p === 'mobile') return 'Mobile App';
    if (p === 'web') return 'Web Studio';
    if (p === 'desktop') return 'Desktop App (PC)';
    return p || 'Unknown';
  }

  function matchesPlatform(reportPlatform, target) {
    if (!target) return true;
    const p = (reportPlatform || '').toLowerCase();
    if (target === 'android') return p === 'android' || p === 'mobile' || p === 'ios';
    return p === target;
  }

  function updateBugNavAndKpis() {
    const allOpen = bugReportsCache.filter(r => r.status !== 'done').length;
    const badge = document.getElementById('bugReportsNavBadge');
    if (badge) {
      badge.textContent = String(allOpen);
      badge.style.display = allOpen > 0 ? 'inline-flex' : 'none';
    }

    // Update 3 platform summary cards
    const setPlatCounts = (key, openId, totalId) => {
      const list = bugReportsCache.filter(r => matchesPlatform(r.platform, key));
      const open = list.filter(r => r.status !== 'done').length;
      const elOpen = document.getElementById(openId);
      const elTotal = document.getElementById(totalId);
      if (elOpen) elOpen.textContent = `${open} Pending`;
      if (elTotal) elTotal.textContent = `${list.length} Total`;
    };
    setPlatCounts('android', 'bugMobileOpenBadge', 'bugMobileTotalBadge');
    setPlatCounts('web', 'bugWebOpenBadge', 'bugWebTotalBadge');
    setPlatCounts('desktop', 'bugDesktopOpenBadge', 'bugDesktopTotalBadge');

    // Scoped KPIs (combined when bugActivePlatform === null, platform-only when drilled in)
    const scoped = bugActivePlatform
      ? bugReportsCache.filter(r => matchesPlatform(r.platform, bugActivePlatform))
      : bugReportsCache;
    const total = scoped.length;
    const done = scoped.filter(r => r.status === 'done').length;
    const open = total - done;

    const elTotal = document.getElementById('bugTotalCount');
    const elOpen = document.getElementById('bugOpenCount');
    const elDone = document.getElementById('bugDoneCount');
    if (elTotal) elTotal.textContent = String(total);
    if (elOpen) elOpen.textContent = String(open);
    if (elDone) elDone.textContent = String(done);

    const scopeLabel = bugActivePlatform ? `${platformLabel(bugActivePlatform)} only` : 'All platforms combined';
    const elTotalSub = document.getElementById('bugTotalSub');
    if (elTotalSub) elTotalSub.textContent = scopeLabel;

    // Header & Platform cards visibility
    const backBtn = document.getElementById('bugBackToAllBtn');
    const platGrid = document.getElementById('bugPlatformCards');
    const titleEl = document.getElementById('bugViewTitle');
    const subEl = document.getElementById('bugViewSubtitle');
    const listHeadingEl = document.getElementById('bugListHeading');

    if (bugActivePlatform) {
      if (backBtn) backBtn.style.display = 'inline-flex';
      if (platGrid) platGrid.style.display = 'none';
      if (titleEl) titleEl.textContent = `${platformLabel(bugActivePlatform)} — Bug Reports`;
      if (subEl) subEl.textContent = `Showing stats and bug reports for ${platformLabel(bugActivePlatform)} only. Click any report to open details.`;
      if (listHeadingEl) listHeadingEl.textContent = `${platformLabel(bugActivePlatform)} Reports`;
    } else {
      if (backBtn) backBtn.style.display = 'none';
      if (platGrid) platGrid.style.display = 'grid';
      if (titleEl) titleEl.textContent = 'Bug Reports & Tool Issues';
      if (subEl) subEl.textContent = 'Combined overview across Mobile, Web & Desktop — click any platform to inspect its reports.';
      if (listHeadingEl) listHeadingEl.textContent = 'Recent Reports Across All Tools';
    }

    const toolSelect = document.getElementById('bugToolFilter');
    if (toolSelect) {
      const prev = toolSelect.value;
      const tools = Array.from(new Set(scoped.map(r => r.tool).filter(Boolean))).sort();
      toolSelect.innerHTML = '<option value="all">All Tools</option>' +
        tools.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
      if (tools.includes(prev)) toolSelect.value = prev;
    }
  }

  function applyBugReportsSnapshot(rawObj) {
    const list = [];
    if (rawObj && typeof rawObj === 'object') {
      Object.entries(rawObj).forEach(([id, val]) => {
        if (!val || typeof val !== 'object') return;
        list.push({
          id,
          tool: val.tool || 'Unknown Tool',
          category: val.category || 'Other',
          email: val.email || 'No email',
          name: val.name || '',
          message: val.message || '',
          platform: (val.platform || 'android').toLowerCase(),
          appVersion: val.appVersion || '',
          device: val.device || '',
          browser: val.browser || '',
          os: val.os || '',
          viewport: val.viewport || '',
          screenRes: val.screenRes || '',
          androidVersion: val.androidVersion || '',
          abi: val.abi || '',
          cpuName: val.cpuName || '',
          cpuCores: val.cpuCores || '',
          gpuName: val.gpuName || '',
          gpuApi: val.gpuApi || '',
          vulkanSupported: val.vulkanSupported,
          totalRam: val.totalRam || '',
          freeRam: val.freeRam || '',
          screenshot: val.screenshot || '',
          status: val.status === 'done' ? 'done' : 'open',
          timestamp: Number(val.timestamp || 0),
          date: val.date || '',
        });
      });
    }
    list.sort((a, b) => b.timestamp - a.timestamp);
    bugReportsCache = list;
    updateBugNavAndKpis();
    window.renderBugReports();
    if (bugActiveReportId) {
      const stillExists = bugReportsCache.find(r => r.id === bugActiveReportId);
      if (stillExists) renderBugDetailModalContent(stillExists);
      else window.closeBugDetailModal();
    }
  }

  function initBugReportsRealtime() {
    if (bugReportsListenerAttached) return;
    const rtdb = getRTDB();
    if (!rtdb) return;
    bugReportsListenerAttached = true;
    rtdb.ref('bug_reports').on('value', snap => {
      applyBugReportsSnapshot(snap.val());
    }, err => {
      console.warn('Bug reports listener error:', err);
    });
  }

  window.openBugPlatform = function (platform) {
    bugActivePlatform = platform;
    updateBugNavAndKpis();
    window.renderBugReports();
  };

  window.closeBugPlatform = function () {
    bugActivePlatform = null;
    updateBugNavAndKpis();
    window.renderBugReports();
  };

  window.loadBugReports = async function () {
    const listEl = document.getElementById('bugReportsList');
    try {
      const rtdb = getRTDB();
      if (!rtdb) {
        if (listEl) listEl.innerHTML = '<div class="admin-table-wrap bug-empty-state">Sign in with Google Admin to view bug reports.</div>';
        return;
      }
      const snap = await rtdb.ref('bug_reports').once('value');
      applyBugReportsSnapshot(snap.val());
    } catch (e) {
      if (listEl) {
        listEl.innerHTML = `<div class="admin-table-wrap bug-empty-state">Could not load bug reports: ${escapeHtml(e.message || 'Permission denied')}</div>`;
      }
    }
  };

  window.setBugStatusFilter = function (status, btn) {
    bugStatusFilter = status;
    document.querySelectorAll('#bugStatusPills .seg-btn, #bugStatusPills .platform-pill-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    window.renderBugReports();
  };

  window.renderBugReports = function () {
    if (typeof renderOverviewDashboard === 'function') renderOverviewDashboard();
    const listEl = document.getElementById('bugReportsList');
    if (!listEl) return;

    const toolFilter = document.getElementById('bugToolFilter')?.value || 'all';
    const query = (document.getElementById('bugSearchInput')?.value || '').trim().toLowerCase();

    let filtered = bugReportsCache.filter(r => {
      if (bugActivePlatform && !matchesPlatform(r.platform, bugActivePlatform)) return false;
      if (bugStatusFilter !== 'all' && r.status !== bugStatusFilter) return false;
      if (toolFilter !== 'all' && r.tool !== toolFilter) return false;
      if (query) {
        const hay = `${r.id || ''} ${r.tool} ${r.category} ${r.email} ${r.name} ${r.device} ${r.message} ${r.appVersion} ${r.platform} ${platformLabel(r.platform)} ${r.status} ${r.date}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (!bugActivePlatform && filtered.length > 15 && !query && toolFilter === 'all' && bugStatusFilter === 'all') {
      filtered = filtered.slice(0, 15);
    }

    if (!filtered.length) {
      listEl.innerHTML = '<div class="admin-table-wrap bug-empty-state">No bug reports match the current filter.</div>';
      return;
    }

    listEl.innerHTML = `
      <div class="admin-table-wrap" style="padding:0;overflow:hidden;">
        <div style="overflow-x:auto;">
          <table class="admin-data-table bug-admin-table">
            <thead>
              <tr>
                <th>Report ID</th>
                <th>Tool &amp; Issue</th>
                <th>Reporter &amp; Device</th>
                ${!bugActivePlatform ? '<th>Platform</th>' : ''}
                <th>Status</th>
                <th>Date</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(r => {
                const isDone = r.status === 'done';
                const dateLabel = r.date || (r.timestamp ? new Date(r.timestamp).toLocaleString() : '—');
                const hasShot = r.screenshot && r.screenshot.startsWith('data:image/');
                const snippet = (r.message || '').replace(/\s+/g, ' ').trim();
                const who = r.name ? `${r.name} (${r.email})` : r.email;
                const devMeta = [r.device, r.appVersion ? `v${r.appVersion}` : ''].filter(Boolean).join(' · ');

                return `
                  <tr class="bug-table-row ${isDone ? 'is-done' : ''}" onclick="openBugDetailModal('${escapeHtml(r.id)}')">
                    <td><code class="bug-id-chip">${escapeHtml(r.id)}</code></td>
                    <td>
                      <div class="bug-cell-primary">
                        <strong>${escapeHtml(r.tool)}</strong>
                        <span class="bug-cell-cat">${escapeHtml(r.category)}</span>
                        ${hasShot ? '<span class="bug-cell-shot">IMG</span>' : ''}
                      </div>
                      ${snippet ? `<div class="bug-cell-snippet">${escapeHtml(snippet)}</div>` : ''}
                    </td>
                    <td>
                      <div class="bug-cell-email">${escapeHtml(who)}</div>
                      ${devMeta ? `<div class="bug-cell-device">${escapeHtml(devMeta)}</div>` : ''}
                    </td>
                    ${!bugActivePlatform ? `<td><span class="bug-platform-tag">${escapeHtml(platformLabel(r.platform))}</span></td>` : ''}
                    <td><span class="bug-status-badge ${isDone ? 'done' : 'open'}">${isDone ? 'Done' : 'Pending'}</span></td>
                    <td class="bug-cell-date">${escapeHtml(dateLabel)}</td>
                    <td style="text-align:right;"><span class="bug-cell-view">Inspect →</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  function renderBugDetailModalContent(r) {
    const titleEl = document.getElementById('bugDetailTitle');
    const bodyEl = document.getElementById('bugDetailBody');
    if (!titleEl || !bodyEl) return;

    const isDone = r.status === 'done';
    const dateLabel = r.date || (r.timestamp ? new Date(r.timestamp).toLocaleString() : '—');
    const mailSubject = encodeURIComponent(`[Re: PixKit Bug] ${r.tool} — ${r.category}`);
    const mailBody = encodeURIComponent(`Hi,\n\nThanks for reporting the issue in ${r.tool}.\n\n> ${r.message}\n\n`);

    const isWeb = r.platform === 'web';
    const cpuText = r.cpuName
      ? `${r.cpuCores ? `${r.cpuCores} cores · ` : ''}${r.cpuName}${r.abi && r.abi !== r.cpuName ? ` · ${r.abi}` : ''}`
      : (r.abi || 'Not provided');
    const gpuText = r.gpuName
      ? `${r.gpuName}${r.gpuApi ? ` · ${r.gpuApi}` : (r.vulkanSupported === true ? (isWeb ? ' · WebGPU Ready' : ' · Vulkan Ready') : (r.vulkanSupported === false ? (isWeb ? ' · WebGL' : ' · CPU Fallback') : ''))}`
      : 'Not provided';
    const ramText = isWeb
      ? (r.totalRam || 'Browser hidden')
      : ((r.freeRam || r.totalRam) ? `${r.freeRam || '?'} free / ${r.totalRam || '?'} total` : 'Not provided');
    const deviceOsText = isWeb
      ? [r.browser, r.os, r.viewport ? `Viewport ${r.viewport}` : ''].filter(Boolean).join(' · ') || r.device || 'Not provided'
      : ([r.device, r.androidVersion ? `Android ${r.androidVersion}` : ''].filter(Boolean).join(' · ') || 'Not provided');

    const screenshotSection = r.screenshot && r.screenshot.startsWith('data:image/')
      ? `<div class="bug-section">
           <div class="bug-section-label">Attached Screenshot</div>
           <div class="bug-screenshot-frame">
             <img src="${r.screenshot}" alt="Bug screenshot" onclick="openBugScreenshot(this.src)">
             <span style="font-size:11.5px;color:var(--admin-muted);">Click image to zoom full-screen</span>
           </div>
         </div>`
      : '';

    titleEl.textContent = `${r.tool} — ${r.category}`;
    bodyEl.innerHTML = `
      <div class="bug-section" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
        <code class="bug-id-chip">${escapeHtml(r.id)}</code>
        <span class="bug-tool-badge">${escapeHtml(r.tool)}</span>
        <span class="bug-cat-badge">${escapeHtml(r.category)}</span>
        <span class="bug-platform-badge">${escapeHtml(platformLabel(r.platform))}</span>
        <span class="bug-status-badge ${isDone ? 'done' : 'open'}">${isDone ? 'Done' : 'Pending'}</span>
      </div>

      <div class="bug-section">
        <div class="bug-section-label">User Issue Description</div>
        <div class="bug-message-body">${escapeHtml(r.message)}</div>
      </div>

      ${screenshotSection}

      <div class="bug-section">
        <div class="bug-section-label">Reporter &amp; Device Diagnostics</div>
        <div class="bug-details-grid">
          <div class="bug-detail-cell">
            <span class="bug-detail-key">Report ID</span>
            <span class="bug-detail-val mono">${escapeHtml(r.id)}</span>
          </div>
          <div class="bug-detail-cell">
            <span class="bug-detail-key">Reporter Email</span>
            <span class="bug-detail-val">${r.name ? `${escapeHtml(r.name)} · ` : ''}<a href="mailto:${escapeHtml(r.email)}">${escapeHtml(r.email)}</a></span>
          </div>
          <div class="bug-detail-cell">
            <span class="bug-detail-key">Reported At</span>
            <span class="bug-detail-val">${escapeHtml(dateLabel)}</span>
          </div>
          <div class="bug-detail-cell">
            <span class="bug-detail-key">Tool &amp; App Version</span>
            <span class="bug-detail-val">${escapeHtml(r.tool)} · ${escapeHtml(platformLabel(r.platform))}${r.appVersion ? ` · v${escapeHtml(r.appVersion)}` : ''}</span>
          </div>
          <div class="bug-detail-cell">
            <span class="bug-detail-key">${isWeb ? 'Browser, OS &amp; Viewport' : 'Device &amp; OS'}</span>
            <span class="bug-detail-val">${escapeHtml(deviceOsText)}</span>
          </div>
          <div class="bug-detail-cell">
            <span class="bug-detail-key">CPU &amp; Architecture</span>
            <span class="bug-detail-val mono">${escapeHtml(cpuText)}</span>
          </div>
          <div class="bug-detail-cell">
            <span class="bug-detail-key">${isWeb ? 'GPU / WebGL &amp; WebGPU' : 'GPU &amp; Vulkan'}</span>
            <span class="bug-detail-val mono">${escapeHtml(gpuText)}</span>
          </div>
          <div class="bug-detail-cell" style="grid-column: 1 / -1;">
            <span class="bug-detail-key">Memory (RAM)</span>
            <span class="bug-detail-val mono">${escapeHtml(ramText)}</span>
          </div>
        </div>
      </div>

      <div class="admin-modal-actions" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--admin-border);display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <button type="button" class="table-btn danger" onclick="deleteBugReport('${escapeHtml(r.id)}')">Delete</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a class="table-btn" href="mailto:${escapeHtml(r.email)}?subject=${mailSubject}&body=${mailBody}">Reply via Email</a>
          <button type="button" class="table-btn ${isDone ? 'bug-reopen-btn' : 'bug-done-btn'}" onclick="toggleBugReportStatus('${escapeHtml(r.id)}', '${isDone ? 'open' : 'done'}')">
            ${isDone ? 'Mark Pending' : 'Mark Done'}
          </button>
        </div>
      </div>
    `;
  }

  window.openBugDetailModal = function (id) {
    const r = bugReportsCache.find(item => item.id === id);
    if (!r) return;
    bugActiveReportId = id;
    renderBugDetailModalContent(r);
    const modal = document.getElementById('bugDetailModal');
    if (modal) modal.style.display = 'flex';
  };

  window.closeBugDetailModal = function () {
    bugActiveReportId = null;
    bugModalExpanded = false;
    const box = document.getElementById('bugDetailModalBox');
    const btn = document.getElementById('bugExpandModalBtn');
    if (box) box.classList.remove('bug-modal-expanded');
    if (btn) btn.textContent = 'Expand';
    const modal = document.getElementById('bugDetailModal');
    if (modal) modal.style.display = 'none';
  };

  window.toggleBugModalExpand = function () {
    bugModalExpanded = !bugModalExpanded;
    const box = document.getElementById('bugDetailModalBox');
    const btn = document.getElementById('bugExpandModalBtn');
    if (box) box.classList.toggle('bug-modal-expanded', bugModalExpanded);
    if (btn) btn.textContent = bugModalExpanded ? 'Collapse' : 'Expand';
  };

  window.toggleBugReportStatus = async function (id, nextStatus) {
    try {
      const rtdb = getRTDB();
      if (!rtdb) return;
      const now = Date.now();
      const item = bugReportsCache.find(r => r.id === id);
      await Promise.all([
        rtdb.ref(`bug_reports/${id}`).update({
          status: nextStatus,
          updatedAt: now,
        }),
        rtdb.ref(`bug_status/${id}`).set({
          status: nextStatus,
          tool: item?.tool || 'PixKit',
          updatedAt: now,
        }),
      ]);
    } catch (e) {
      alert('Failed to update bug status: ' + (e.message || e));
    }
  };

  window.deleteBugReport = async function (id) {
    if (!confirm('Delete this bug report permanently?')) return;
    try {
      const rtdb = getRTDB();
      if (!rtdb) return;
      await Promise.all([
        rtdb.ref(`bug_reports/${id}`).remove(),
        rtdb.ref(`bug_status/${id}`).remove(),
      ]);
      if (bugActiveReportId === id) window.closeBugDetailModal();
    } catch (e) {
      alert('Failed to delete bug report: ' + (e.message || e));
    }
  };

  window.openBugScreenshot = function (src) {
    const box = document.getElementById('bugImageLightbox');
    const img = document.getElementById('bugImageLightboxImg');
    if (box && img) {
      img.src = src;
      box.style.display = 'flex';
    }
  };

  window.closeBugScreenshot = function () {
    const box = document.getElementById('bugImageLightbox');
    const img = document.getElementById('bugImageLightboxImg');
    if (box) box.style.display = 'none';
    if (img) img.src = '';
  };

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const lightbox = document.getElementById('bugImageLightbox');
    if (lightbox && lightbox.style.display === 'flex') {
      window.closeBugScreenshot();
      return;
    }
    const detail = document.getElementById('bugDetailModal');
    if (detail && detail.style.display === 'flex') {
      window.closeBugDetailModal();
    }
  });

  // =========================================================================
  // Initialize on load
  // =========================================================================

  document.addEventListener('DOMContentLoaded', () => {
    initAdminAuthObserver();
    if (checkSessionAuth()) {
      const lock = document.getElementById('adminLockScreen');
      if (lock) lock.style.display = 'none';
      initDashboard();
    } else {
      const lock = document.getElementById('adminLockScreen');
      if (lock) lock.style.display = 'flex';
    }
  });

})();

