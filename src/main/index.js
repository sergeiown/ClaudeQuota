/* Copyright (c) 2026 Serhii Myshko
 * Licensed under the MIT License. See LICENSE file in the project root. */

'use strict';

const { app, nativeTheme } = require('electron');

const log = require('./logger');
const { createUsagePoller } = require('../usage/poller');
const { createTrayController } = require('./tray');
const { createAuthFlowController } = require('./auth-flow');
const { isAutoLaunchEnabled, setAutoLaunchEnabled, enableAutoLaunchOnFirstRun } = require('./autostart');
const {
  getDisplayStyle,
  setDisplayStyle,
  getNotificationsEnabled,
  setNotificationsEnabled,
  getResetOffersEnabled,
  setResetOffersEnabled,
} = require('./settings');
const { showAboutDialog } = require('./about');
const { initAutoUpdater, quitOrInstall } = require('./updater');

let poller = null;

app.setAppUserModelId('net.prostopay.claudequota');

process.on('uncaughtException', (err) => log.error('uncaughtException', err));
process.on('unhandledRejection', (err) => log.error('unhandledRejection', err));

const gotLock = app.requestSingleInstanceLock();

if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (poller) poller.requestImmediateCheck();
  });

  app.whenReady().then(bootstrap);
}

function bootstrap() {
  log.info('ClaudeQuota starting', app.getVersion());

  enableAutoLaunchOnFirstRun();

  let authFlow = null;

  const tray = createTrayController({
    isDark: nativeTheme.shouldUseDarkColors,
    getAutoLaunchEnabled: isAutoLaunchEnabled,
    onToggleAutoLaunch: () => setAutoLaunchEnabled(!isAutoLaunchEnabled()),
    getNotificationsEnabled,
    onToggleNotifications: () => setNotificationsEnabled(!getNotificationsEnabled()),
    getResetOffersEnabled,
    onToggleResetOffers: () => setResetOffersEnabled(!getResetOffersEnabled()),
    getDisplayStyle,
    onToggleDisplayStyle: () => setDisplayStyle(getDisplayStyle() === 'bars' ? 'columns' : 'bars'),
    onAbout: showAboutDialog,
    onQuit: quitOrInstall,
    onRequestRefresh: () => poller && poller.requestImmediateCheck(),
    getAction: (kind) => authFlow && authFlow.getAction(kind),
    onRetryAction: (kind, payload) => authFlow && authFlow.retryAction(kind, payload),
    onCancelAction: (kind) => authFlow && authFlow.cancelAction(kind),
  });

  authFlow = createAuthFlowController({
    onStateChange: () => tray.refreshPopupOnly(),
    onNeedsAttention: () => tray.needsAttention(),
    onCredentialsChanged: () => poller && poller.requestImmediateCheck(),
  });

  poller = createUsagePoller({
    onSnapshot: (snapshot) => {
      log.info('usage snapshot', {
        fiveHour: snapshot.fiveHour && snapshot.fiveHour.utilization,
        sevenDay: snapshot.sevenDay && snapshot.sevenDay.utilization,
        resetOffers: (snapshot.resetOffers || []).map((o) => `${o.id} x${o.resetsLeft} until ${o.endsAt}`),
      });
      tray.showSnapshot(snapshot);
      authFlow.reset();
    },
    onStatus: (status, detail) => {

      log.warn('usage poller status', status, detail || '');
      tray.showStatus(status);
      authFlow.handleStatus(status);
    },
  });

  nativeTheme.on('updated', () => {
    tray.refreshTheme(nativeTheme.shouldUseDarkColors);
  });

  poller.start();
  initAutoUpdater();

  app.on('before-quit', () => {
    poller.stop();
    tray.destroy();
    authFlow.destroy();
  });
}
