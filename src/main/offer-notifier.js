/* Copyright (c) 2026 Serhii Myshko
 * Licensed under the MIT License. See LICENSE file in the project root. */

'use strict';

const path = require('path');
const { Notification, nativeImage } = require('electron');
const { formatOfferDeadline, formatOfferTitle, formatCountdown } = require('./format');
const { getNotifiedOfferKeys, addNotifiedOfferKey } = require('./settings');

const EXPIRING_SOON_MS = 24 * 3_600_000;
const ICON_PATH = path.join(__dirname, '..', '..', 'build', 'icon-source.png');

// The collapsed Action Center entry shows the title in full but cuts the body after ~40 chars,
// so the essentials go in the title and the body starts with the deadline.
function show(title, body, onClick) {
  if (!Notification.isSupported()) return;
  const notification = new Notification({
    title,
    body,
    icon: nativeImage.createFromPath(ICON_PATH),
  });
  if (onClick) notification.on('click', onClick);
  notification.show();
}

function createOfferNotifier({ onClick, isEnabled } = {}) {
  function check(offers) {
    if (!offers || offers.length === 0) return;
    const notified = new Set(getNotifiedOfferKeys());
    const enabled = !isEnabled || isEnabled();

    for (const offer of offers) {
      const newKey = `${offer.id}:new`;
      const expiringKey = `${offer.id}:expiring`;
      const expiringSoon = new Date(offer.endsAt).getTime() - Date.now() <= EXPIRING_SOON_MS;

      if (!notified.has(newKey)) {
        addNotifiedOfferKey(newKey);
        if (expiringSoon) addNotifiedOfferKey(expiringKey);
        if (enabled) {
          show(formatOfferTitle(offer), `Use by ${formatOfferDeadline(offer.endsAt)} on claude.ai`, onClick);
        }
        continue;
      }

      if (expiringSoon && !notified.has(expiringKey)) {
        addNotifiedOfferKey(expiringKey);
        if (enabled) {
          const left = formatCountdown(offer.endsAt).replace(/^(resets|expires) in /, '');
          show('Free limit reset expires soon', `Expires in ${left}, use it on claude.ai`, onClick);
        }
      }
    }
  }

  return { check };
}

module.exports = {
  createOfferNotifier,
};
