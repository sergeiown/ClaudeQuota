/* Copyright (c) 2026 Serhii Myshko
 * Licensed under the MIT License. See LICENSE file in the project root. */

'use strict';

const fs = require('fs');
const path = require('path');
const { BrowserWindow, Menu, clipboard, screen, ipcMain } = require('electron');
const {
  renderBarPreview,
  renderColumnPreview,
  PREVIEW_BAR_WIDTH,
  PREVIEW_BAR_HEIGHT,
  PREVIEW_COLUMN_WIDTH,
  PREVIEW_COLUMN_HEIGHT,
} = require('../icon/render');

const RENDER_FN_BY_STYLE = {
  bars: renderBarPreview,
  columns: renderColumnPreview,
};

const OVERLAY_FONT_BASE64 = fs.readFileSync(
  path.join(__dirname, '..', '..', 'assets', 'fonts', 'Fredoka-SemiBold.woff2')
).toString('base64');

const APP_ICON_BASE64 = fs.readFileSync(path.join(__dirname, '..', '..', 'build', 'icon-source.png')).toString('base64');

const TRAY_GAP = 8;

const BARS_WIDTH = 400;
const BARS_HEIGHT = 520;
const COLUMNS_WIDTH = 380;
const COLUMNS_HEIGHT = 540;
const COLUMN_BLOCK_WIDTH = 160;

const MINI_BAR_IMG_WIDTH = 200;
const MINI_BAR_IMG_HEIGHT = 56;

const MINI_COL_IMG_WIDTH = 58;
const MINI_COL_IMG_HEIGHT = 110;
const MINI_COLUMN_BLOCK_WIDTH = 120;

const MINI_BARS_WIDTH = 212;
const MINI_BARS_HEIGHT = 200;
const MINI_COLUMNS_WIDTH = 265;
const MINI_COLUMNS_HEIGHT = 185;

const MINI_RIGHT_MARGIN = 16;

const OFFER_EXTRA_HEIGHT = 120;
const OFFER_EXTRA_HEIGHT_COLUMNS = 145;

function computeDimensions({ style, minimized, offer }) {
  const isColumns = style === 'columns';
  if (minimized) {
    return isColumns
      ? { width: MINI_COLUMNS_WIDTH, height: MINI_COLUMNS_HEIGHT }
      : { width: MINI_BARS_WIDTH, height: MINI_BARS_HEIGHT };
  }
  const extra = offer ? (isColumns ? OFFER_EXTRA_HEIGHT_COLUMNS : OFFER_EXTRA_HEIGHT) : 0;
  return isColumns
    ? { width: COLUMNS_WIDTH, height: COLUMNS_HEIGHT + extra }
    : { width: BARS_WIDTH, height: BARS_HEIGHT + extra };
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

const FIVE_HOUR_LABEL = '5-hour window';
const SEVEN_DAY_LABEL = '7-day window';
const FIVE_HOUR_NOTE = 'A rolling window that starts with your first message in a session.';
const SEVEN_DAY_NOTE = 'A shared cap across claude.ai, the IDE and Claude Code, resetting weekly.';
const FOOTER_NOTE = 'Actual usage varies with conversation length, the model used and enabled features.';

function buildBlock({ imgClass, image, percentText, overlayClass, resetLine, note }) {
  return `
      <div class="block">
        <div class="img-wrap">
          <img class="${imgClass}" src="data:image/png;base64,${image}">
          <div class="percent-overlay ${overlayClass}">${escapeHtml(percentText)}</div>
        </div>
        <div class="detail">
          <div class="detail-reset">${escapeHtml(resetLine)}</div>
          ${note ? `<div class="detail-note">${escapeHtml(note)}</div>` : ''}
        </div>
      </div>`;
}

function buildHtml({
  numerator, denominator, style, isDark, headerTitle, headerDetail, lineOne, lineTwo, hasData, pinned, minimized,
  actionMode, actionLabel, actionDisabled, actionCancelable, offer,
}) {
  const renderFn = RENDER_FN_BY_STYLE[style] || renderBarPreview;
  const imageOne = renderFn({ percent: numerator, variant: 'five-hour', isDark }).toString('base64');
  const imageTwo = renderFn({ percent: denominator, variant: 'seven-day', isDark }).toString('base64');
  const isColumns = style === 'columns';
  const showNotes = hasData && !minimized;
  const showOffer = !!offer && hasData && !minimized;

  const titleColor = isDark ? 'rgba(244, 244, 245, 0.92)' : 'rgba(26, 26, 26, 0.85)';
  const detailColor = isDark ? 'rgba(244, 244, 245, 0.72)' : 'rgba(26, 26, 26, 0.68)';
  const mutedColor = isDark ? 'rgba(244,244,245,0.68)' : 'rgba(26,26,26,0.65)';
  const noteColor = isDark ? 'rgba(244,244,245,0.5)' : 'rgba(26,26,26,0.5)';
  const borderColor = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)';
  const pinHoverBg = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
  const pinAccent = isDark ? '#5aa9ff' : '#1a73e8';
  const gradient = isDark
    ? 'linear-gradient(160deg, rgba(46,46,50,0.97), rgba(24,24,27,0.96))'
    : 'linear-gradient(160deg, rgba(255,255,255,0.97), rgba(240,241,245,0.95))';
  const miniGradient = isDark
    ? 'linear-gradient(160deg, rgba(46,46,50,0.88), rgba(24,24,27,0.85))'
    : 'linear-gradient(160deg, rgba(255,255,255,0.88), rgba(240,241,245,0.85))';
  const shadow = isDark
    ? '0 12px 32px rgba(0,0,0,0.55), 0 2px 8px rgba(0,0,0,0.4)'
    : '0 12px 32px rgba(0,0,0,0.22), 0 2px 8px rgba(0,0,0,0.12)';

  const blockOne = buildBlock({
    imgClass: isColumns ? 'col-img' : 'bar-img',
    image: imageOne,

    percentText: hasData ? `5h ${numerator}%` : '5h',
    overlayClass: isColumns ? 'columns-overlay' : 'bars-overlay',

    resetLine: hasData ? (minimized ? lineOne : `${FIVE_HOUR_LABEL} ${lineOne}`) : lineOne,
    note: showNotes ? FIVE_HOUR_NOTE : null,
  });
  const blockTwo = buildBlock({
    imgClass: isColumns ? 'col-img' : 'bar-img',
    image: imageTwo,
    percentText: hasData ? `7d ${denominator}%` : '7d',
    overlayClass: isColumns ? 'columns-overlay' : 'bars-overlay',
    resetLine: hasData ? (minimized ? lineTwo : `${SEVEN_DAY_LABEL} ${lineTwo}`) : lineTwo,
    note: showNotes ? SEVEN_DAY_NOTE : null,
  });

  const content = isColumns
    ? `<div class="col-group">${blockOne}${blockTwo}</div>`
    : `<div class="bar-stack">${blockOne}${blockTwo}</div>`;

  const minimizeButton = pinned
    ? `
  <button class="pin-btn minimize-btn ${minimized ? 'mini-active' : ''}" id="minimizeBtn" title="${minimized ? 'Restore' : 'Minimize'}" aria-pressed="${minimized}">
    <svg viewBox="0 0 24 24" width="14" height="14">${
      minimized
        ? '<rect x="5" y="5" width="14" height="14" style="fill:none;stroke:currentColor;stroke-width:2"/>'
        : '<rect x="4" y="17" width="16" height="2" style="fill:currentColor"/>'
    }</svg>
  </button>`
    : '';

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  html, body { margin: 0; padding: 0; background: transparent; overflow: hidden; }
  body {
    position: relative;
    box-sizing: border-box;
    width: 100vw;
    height: 100vh;
    padding: 18px;
    font-family: 'Segoe UI Variable Text', 'Segoe UI', sans-serif;
    font-size: 14px;
    color: ${detailColor};
    background: ${gradient};
    border: 1px solid ${borderColor};
    box-shadow: ${shadow};
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    -webkit-user-select: none;
  }
  body.mini { padding: 36px 6px 6px 6px; background: ${miniGradient}; }
  @font-face {
    font-family: 'Fredoka';
    font-weight: 600;
    src: url(data:font/woff2;base64,${OVERLAY_FONT_BASE64}) format('woff2');
  }
  .header { margin-bottom: 14px; text-align: center; }
  .header-title { display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 17px; font-weight: 700; color: ${titleColor}; line-height: 1.3; }
  .header-icon { width: 22px; height: 22px; }
  .header-detail { font-size: 12.5px; color: ${detailColor}; line-height: 1.3; margin-top: 2px; }
  .bar-stack { display: flex; flex-direction: column; gap: 20px; }
  body.mini .bar-stack { gap: 4px; }
  .col-group { display: flex; flex-direction: row; gap: 24px; align-items: flex-start; }
  body.mini .col-group { gap: 10px; }
  .block { display: flex; flex-direction: column; align-items: center; }
  .col-group .block { width: ${COLUMN_BLOCK_WIDTH}px; }
  body.mini .col-group .block { width: ${MINI_COLUMN_BLOCK_WIDTH}px; }
  .img-wrap { position: relative; display: inline-flex; }
  .bar-img { width: ${PREVIEW_BAR_WIDTH}px; height: ${PREVIEW_BAR_HEIGHT}px; }
  .col-img { width: ${PREVIEW_COLUMN_WIDTH}px; height: ${PREVIEW_COLUMN_HEIGHT}px; }
  body.mini .bar-img { width: ${MINI_BAR_IMG_WIDTH}px; height: ${MINI_BAR_IMG_HEIGHT}px; }
  body.mini .col-img { width: ${MINI_COL_IMG_WIDTH}px; height: ${MINI_COL_IMG_HEIGHT}px; }
  .percent-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    -webkit-user-select: none;
    font-family: 'Fredoka', 'Segoe UI Variable Display', 'Segoe UI', sans-serif;
    font-weight: 600;
    font-variant-numeric: tabular-nums;

    color: rgba(255, 255, 255, 0.4);
    -webkit-text-stroke: 1px rgba(0, 0, 0, 0.55);
    text-shadow:
      0 1px 0 rgba(255, 255, 255, 0.35),
      0 2px 4px rgba(0, 0, 0, 0.3);
  }
  .percent-overlay.bars-overlay { font-size: 30px; letter-spacing: 0.4px; }
  .percent-overlay.columns-overlay { flex-direction: column; font-size: 17px; line-height: 1.15; gap: 1px; }
  body.mini .percent-overlay.bars-overlay { font-size: 15px; letter-spacing: 0.1px; }
  body.mini .percent-overlay.columns-overlay { font-size: 10px; gap: 0; }
  .detail { margin-top: 8px; text-align: center; }
  body.mini .detail { margin-top: 2px; }
  .detail-reset { font-size: 16px; font-weight: 600; color: ${mutedColor}; }
  body.mini .detail-reset { font-size: 12px; }
  .detail-note { margin-top: 3px; font-size: 11.5px; color: ${noteColor}; line-height: 1.35; }
  .footer-note { margin-top: 16px; max-width: 340px; text-align: center; font-size: 11px; color: ${noteColor}; line-height: 1.35; }
  .offer-card {
    margin-top: 14px;
    width: 320px;
    box-sizing: border-box;
    padding: 10px 14px;
    border-radius: 10px;
    border: 1px solid ${isDark ? 'rgba(90,169,255,0.45)' : 'rgba(26,115,232,0.35)'};
    background: ${isDark ? 'rgba(90,169,255,0.12)' : 'rgba(26,115,232,0.07)'};
    text-align: center;
  }
  .offer-title { font-size: 13.5px; font-weight: 700; color: ${pinAccent}; }
  .offer-detail { margin-top: 2px; font-size: 11.5px; color: ${detailColor}; line-height: 1.35; }
  .offer-actions { margin-top: 8px; display: flex; align-items: center; justify-content: center; gap: 10px; }
  .offer-actions .offer-btn { margin-top: 0; padding: 6px 14px; font-size: 12px; }
  .offer-hint { font-size: 11px; color: ${noteColor}; }
  .pin-btn {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 26px;
    height: 26px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: 6px;
    background: transparent;
    padding: 0;
    color: ${mutedColor};
    cursor: pointer;
    -webkit-app-region: no-drag;
  }
  .pin-btn:hover { background: ${pinHoverBg}; }
  .pin-btn svg { fill: currentColor; transition: transform 0.15s ease; }
  .pin-btn.pinned { color: ${pinAccent}; }
  .pin-btn.pinned svg { transform: rotate(45deg); }
  .minimize-btn { left: 10px; right: auto; }
  .minimize-btn.mini-active { color: ${pinAccent}; }
  .action-btn {
    margin-top: 16px;
    padding: 9px 18px;
    border: none;
    border-radius: 8px;
    background: ${pinAccent};
    color: #fff;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    -webkit-app-region: no-drag;
  }
  .action-btn:disabled { opacity: 0.55; cursor: default; }
  .action-row { margin-top: 16px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .action-hint { font-size: 11.5px; color: ${noteColor}; }
  .action-input {
    width: 220px;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid ${borderColor};
    background: ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)'};
    color: ${detailColor};
    font-family: inherit;
    font-size: 13px;
    -webkit-app-region: no-drag;
  }
  .action-row .action-btn { margin-top: 0; }
  .action-buttons { display: flex; gap: 8px; }
  .action-btn-secondary { background: ${isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)'}; color: ${detailColor}; }
  .action-cancel {
    border: none;
    background: none;
    padding: 0;
    font-family: inherit;
    font-size: 11.5px;
    color: ${noteColor};
    text-decoration: underline;
    cursor: pointer;
    -webkit-app-region: no-drag;
  }
</style>
</head>
<body class="${minimized ? 'mini' : ''}">
  <button class="pin-btn ${pinned ? 'pinned' : ''}" id="pinBtn" title="${pinned ? 'Unpin' : 'Pin (keep open)'}" aria-pressed="${pinned}">
    <svg viewBox="0 0 24 24" width="14" height="14"><path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.97V22h2.06v-6H19v-2z"/></svg>
  </button>
  ${minimizeButton}
  ${!minimized ? `
  <div class="header">
    <div class="header-title"><img class="header-icon" src="data:image/png;base64,${APP_ICON_BASE64}" alt="">${escapeHtml(headerTitle)}</div>
    ${headerDetail ? `<div class="header-detail">${escapeHtml(headerDetail)}</div>` : ''}
  </div>` : ''}
  ${content}
  ${showOffer ? `
  <div class="offer-card">
    <div class="offer-title">${escapeHtml(offer.title)}</div>
    <div class="offer-detail">${escapeHtml(offer.detail)}</div>
    <div class="offer-actions">
      <button class="action-btn offer-btn" id="offerBtn">Open claude.ai</button>
      <span class="offer-hint">or /limit-reset in Claude Code</span>
    </div>
  </div>` : ''}
  ${showNotes ? `<div class="footer-note">${escapeHtml(FOOTER_NOTE)}</div>` : ''}
  ${actionMode === 'input' ? `
  <div class="action-row">
    <div class="action-hint">${escapeHtml(actionLabel)}</div>
    <input class="action-input" id="actionInput" type="text" autofocus>
    <div class="action-buttons">
      <button class="action-btn action-btn-secondary" id="pasteBtn">Paste</button>
      <button class="action-btn" id="actionBtn">Submit</button>
    </div>
    ${actionCancelable ? `<button class="action-cancel" id="actionCancelBtn">Cancel</button>` : ''}
  </div>` : actionLabel ? `<button class="action-btn" id="actionBtn" ${actionDisabled ? 'disabled' : ''}>${escapeHtml(actionLabel)}</button>` : ''}
  <script>
    document.getElementById('pinBtn').addEventListener('click', () => {
      if (window.popupApi) window.popupApi.togglePin();
    });
    const minimizeBtn = document.getElementById('minimizeBtn');
    if (minimizeBtn) {
      minimizeBtn.addEventListener('click', () => {
        if (window.popupApi) window.popupApi.toggleMinimize();
      });
    }
    const actionInput = document.getElementById('actionInput');
    const pasteBtn = document.getElementById('pasteBtn');
    if (pasteBtn && actionInput) {
      pasteBtn.addEventListener('click', async () => {
        if (!window.popupApi) return;
        actionInput.value = (await window.popupApi.readClipboard()).trim();
        actionInput.focus();
      });
    }
    const actionBtn = document.getElementById('actionBtn');
    if (actionBtn) {
      actionBtn.addEventListener('click', () => {
        if (window.popupApi) window.popupApi.triggerAction(actionInput ? actionInput.value : undefined);
      });
    }
    if (actionInput) {
      actionInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && window.popupApi) window.popupApi.triggerAction(actionInput.value);
      });
    }
    const offerBtn = document.getElementById('offerBtn');
    if (offerBtn) {
      offerBtn.addEventListener('click', () => {
        if (window.popupApi) window.popupApi.openUsagePage();
      });
    }
    const actionCancelBtn = document.getElementById('actionCancelBtn');
    if (actionCancelBtn) {
      actionCancelBtn.addEventListener('click', () => {
        if (window.popupApi) window.popupApi.cancelAction();
      });
    }
  </script>
</body>
</html>`;
}

function positionNearTray(win, trayBounds, dimensions, minimized) {
  const display = screen.getDisplayMatching(trayBounds);
  const { workArea } = display;

  let x;
  if (minimized) {
    x = workArea.x + workArea.width - dimensions.width - MINI_RIGHT_MARGIN;
  } else {
    x = Math.round(trayBounds.x + trayBounds.width / 2 - dimensions.width / 2);
    x = Math.max(workArea.x, Math.min(x, workArea.x + workArea.width - dimensions.width));
  }

  let y = trayBounds.y - dimensions.height - TRAY_GAP;
  if (y < workArea.y) {
    y = trayBounds.y + trayBounds.height + TRAY_GAP;
  }

  win.setBounds({ x, y, width: dimensions.width, height: dimensions.height });
}

// The popup window is never hidden (only faded to opacity 0), so other topmost windows
// opened meanwhile end up above it in the topmost band; re-assert the z-order on every show.
function raiseToTop(w) {
  if (!w || w.isDestroyed()) return;
  w.setAlwaysOnTop(true, 'screen-saver');
  w.moveTop();
}

function createPopupController({ onAction, onCancel, onOpenUsagePage } = {}) {
  let win = null;
  let isOpen = false;
  let isPinned = false;
  let isMinimized = false;
  let contextMenuOpen = false;
  let lastArgs = null;
  let lastTrayBounds = null;

  function ensureWindow() {
    if (win && !win.isDestroyed()) return win;
    win = new BrowserWindow({
      show: false,
      frame: false,
      resizable: false,
      movable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      transparent: true,
      opacity: 0,
      hasShadow: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false,
        preload: path.join(__dirname, 'popup-preload.js'),
      },
    });
    win.on('blur', () => {
      if (isPinned && isOpen) {
        raiseToTop(win);
        return;
      }
      if (!contextMenuOpen) closePopup();
    });
    win.webContents.on('context-menu', (event, params) => {
      if (!params.isEditable) return;
      contextMenuOpen = true;
      Menu.buildFromTemplate([
        { role: 'cut', enabled: params.editFlags.canCut },
        { role: 'copy', enabled: params.editFlags.canCopy },
        { role: 'paste', enabled: params.editFlags.canPaste },
        { type: 'separator' },
        { role: 'selectAll' },
      ]).popup({ window: win, callback: () => { contextMenuOpen = false; } });
    });
    return win;
  }

  ipcMain.handle('popup:read-clipboard', () => clipboard.readText());

  ipcMain.on('popup:toggle-pin', async () => {
    isPinned = !isPinned;
    if (!isPinned) isMinimized = false;
    if (isOpen && lastArgs) await render(lastArgs, lastTrayBounds);
  });

  ipcMain.on('popup:toggle-minimize', async () => {
    if (!isPinned) return;
    isMinimized = !isMinimized;
    if (isOpen && lastArgs) await render(lastArgs, lastTrayBounds);
  });

  ipcMain.on('popup:action', (event, payload) => {
    if (onAction) onAction(payload);
  });

  ipcMain.on('popup:cancel-action', () => {
    if (onCancel) onCancel();
  });

  ipcMain.on('popup:open-usage-page', () => {
    if (onOpenUsagePage) onOpenUsagePage();
  });

  // rAF can stall for a long time while the faded-out window is treated as occluded,
  // so never let it hold the popup back for more than a frame or two.
  function waitForPaint(w) {
    return Promise.race([
      w.webContents.executeJavaScript(
        'new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))'
      ).catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 50)),
    ]);
  }

  async function render(args, trayBounds) {
    const w = ensureWindow();
    lastArgs = args;
    lastTrayBounds = trayBounds;
    const fullArgs = { ...args, pinned: isPinned, minimized: isMinimized };
    if (trayBounds) positionNearTray(w, trayBounds, computeDimensions(fullArgs), isMinimized);
    try {
      await w.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(buildHtml(fullArgs))}`);
    } catch (err) {
      // A render superseded by a newer one in-flight aborts the older loadURL - expected
      // under back-to-back updates (e.g. a snapshot arriving right as auth state changes).
      if (err.code === 'ERR_ABORTED') return;
      throw err;
    }
    await waitForPaint(w);
  }

  function closePopup() {
    if (!win || win.isDestroyed()) return;
    isOpen = false;
    win.setOpacity(0);
    win.setIgnoreMouseEvents(true);
  }

  async function openPopup(args, trayBounds) {
    await render(args, trayBounds);
    const w = ensureWindow();

    w.setIgnoreMouseEvents(false);
    if (!w.isVisible()) w.show();
    raiseToTop(w);
    w.setOpacity(1);
    w.focus();
    isOpen = true;
  }

  let opening = null;

  async function toggle(args, trayBounds) {
    if (opening) return opening;
    if (isOpen) {
      closePopup();
      return;
    }
    opening = openPopup(args, trayBounds).finally(() => { opening = null; });
    return opening;
  }

  async function open(args, trayBounds) {
    if (isOpen) {
      await render(args, trayBounds);
      raiseToTop(win);
      return;
    }
    await openPopup(args, trayBounds);
  }

  async function updateIfVisible(args, trayBounds) {
    if (isOpen) await render(args, trayBounds);
  }

  function hide() {
    closePopup();
  }

  function destroy() {
    if (win && !win.isDestroyed()) win.destroy();
  }

  ensureWindow().loadURL('about:blank').catch(() => {});

  return { toggle, open, updateIfVisible, hide, destroy };
}

module.exports = {
  createPopupController,
  buildHtml,
  computeDimensions,
};
