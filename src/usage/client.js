/* Copyright (c) 2026 Serhii Myshko
 * Licensed under the MIT License. See LICENSE file in the project root. */

'use strict';

const { USAGE_API_URL, ANTHROPIC_BETA_HEADER, USER_AGENT } = require('../main/constants');
const { UsageHttpError } = require('./errors');

function normalizeWindow(raw) {
  if (!raw) return null;
  return {
    utilization: raw.utilization,
    resetsAt: raw.resets_at,
  };
}

function normalizeResetOffers(raw) {
  if (!raw || !Array.isArray(raw.grants)) return [];
  return raw.grants
    .filter((g) => g && g.id && g.resets_left > 0 && !g.paused && new Date(g.ends_at).getTime() > Date.now())
    .map((g) => ({
      id: g.id,
      label: g.label || null,
      resetsLeft: g.resets_left,
      endsAt: g.ends_at,
      usableNow: !!g.usable_now,
      clears: Array.isArray(g.clears) ? g.clears : [],
    }))
    .sort((a, b) => new Date(a.endsAt) - new Date(b.endsAt));
}

function normalizeUsageResponse(body, withOffers) {
  return {
    fiveHour: normalizeWindow(body.five_hour),
    sevenDay: normalizeWindow(body.seven_day),
    sevenDayOpus: normalizeWindow(body.seven_day_opus),
    sevenDaySonnet: normalizeWindow(body.seven_day_sonnet),
    extraUsage: body.extra_usage ?? null,
    resetOffers: withOffers ? normalizeResetOffers(body.cedar_ember) : undefined,
    fetchedAt: Date.now(),
  };
}

async function fetchUsage(accessToken, { withOffers = false } = {}) {
  const url = withOffers ? `${USAGE_API_URL}?cedar_ember=1&skip_spend=1` : USAGE_API_URL;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      authorization: `Bearer ${accessToken}`,
      'anthropic-beta': ANTHROPIC_BETA_HEADER,
      'user-agent': USER_AGENT,
    },
  });

  const text = await response.text();

  if (!response.ok) {
    throw new UsageHttpError(response.status, text);
  }

  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new UsageHttpError(response.status, text);
  }

  return normalizeUsageResponse(body, withOffers);
}

module.exports = {
  fetchUsage,
  normalizeResetOffers,
};
