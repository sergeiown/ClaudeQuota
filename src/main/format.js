/* Copyright (c) 2026 Serhii Myshko
 * Licensed under the MIT License. See LICENSE file in the project root. */

'use strict';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function hhmm(date) {
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

function formatHeaderDate(fetchedAt) {
  const d = new Date(fetchedAt || Date.now());
  return `as of ${hhmm(d)} on ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function formatTooltipHeader(fetchedAt) {
  const d = new Date(fetchedAt || Date.now());
  return `ClaudeQuota ${hhmm(d)}`;
}

function formatCountdown(resetsAtIso) {
  if (!resetsAtIso) return 'no reset time';
  const resetsAt = new Date(resetsAtIso);
  const diffMs = resetsAt - Date.now();
  if (diffMs <= 0) return 'resetting now';

  const ONE_MIN = 60_000;
  const ONE_HOUR = 3_600_000;
  const ONE_DAY = 86_400_000;

  const underOneHour = diffMs < ONE_HOUR;
  const underOneDay = diffMs < ONE_DAY;

  const timeTag = underOneDay ? ` (${hhmm(resetsAt)})` : '';

  if (underOneHour) {
    const mins = Math.max(1, Math.floor(diffMs / ONE_MIN));
    return `expires in ${mins}m${timeTag}`;
  }

  const totalHours = Math.floor(diffMs / ONE_HOUR);
  const remainingMins = Math.floor((diffMs % ONE_HOUR) / ONE_MIN);
  const minPart = remainingMins > 0 ? ` ${remainingMins}m` : '';

  if (underOneDay) {
    return `resets in ${totalHours}h${minPart}${timeTag}`;
  }

  const totalDays = Math.floor(diffMs / ONE_DAY);
  const remainingHours = totalHours - totalDays * 24;
  const hourPart = remainingHours > 0 ? ` ${remainingHours}h` : '';
  return `resets in ${totalDays}d${hourPart}`;
}

function formatOfferDeadline(endsAtIso) {
  const d = new Date(endsAtIso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${hhmm(d)}`;
}

function describeOfferClears(clears) {
  const fiveHour = clears.includes('five_hour');
  const weekly = clears.includes('seven_day');
  if (fiveHour && weekly) return 'clears your 5-hour and weekly limits';
  if (weekly) return 'clears your weekly limit';
  if (fiveHour) return 'clears your 5-hour limit';
  return null;
}

function formatOfferTitle(offer) {
  return offer.resetsLeft > 1 ? `${offer.resetsLeft} free limit resets available` : 'Free limit reset available';
}

function buildOfferCard(offer) {
  if (!offer) return null;
  const clears = describeOfferClears(offer.clears);
  return {
    title: formatOfferTitle(offer),
    detail: `Use by ${formatOfferDeadline(offer.endsAt)}${clears ? ` - ${clears}` : ''}`,
  };
}

function formatUsageLine(label, window) {
  return window ? `${label}: ${window.utilization}% - ${formatCountdown(window.resetsAt)}` : `${label}: no data`;
}

module.exports = {
  formatHeaderDate,
  formatTooltipHeader,
  formatCountdown,
  formatUsageLine,
  formatOfferDeadline,
  describeOfferClears,
  formatOfferTitle,
  buildOfferCard,
};
