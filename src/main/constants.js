/* Copyright (c) 2026 Serhii Myshko
 * Licensed under the MIT License. See LICENSE file in the project root. */

'use strict';

const os = require('os');
const path = require('path');

const USAGE_API_URL = 'https://api.anthropic.com/api/oauth/usage';

const OAUTH_TOKEN_URL = 'https://console.anthropic.com/v1/oauth/token';
const OAUTH_CLIENT_ID = '9d1c250a-e61b-44d9-88ed-5944d1962f5e';

const ANTHROPIC_BETA_HEADER = 'oauth-2025-04-20';

// Free limit-reset offers (cedar_ember) are only returned to requests that identify as the CLI.
const USER_AGENT = 'claude-cli/2.1.352 (external, cli)';

const POLL_MIN_INTERVAL_MS = 180_000;

const RESET_OFFER_CHECK_INTERVAL_MS = 30 * 60_000;

const CLAUDE_USAGE_PAGE_URL = 'https://claude.ai/settings/usage';

const TOKEN_REFRESH_SKEW_MS = 5 * 60_000;

const CREDENTIALS_PATH = path.join(os.homedir(), '.claude', '.credentials.json');

const REPO_URL = 'https://github.com/sergeiown/ClaudeQuota';

module.exports = {
  USAGE_API_URL,
  OAUTH_TOKEN_URL,
  OAUTH_CLIENT_ID,
  ANTHROPIC_BETA_HEADER,
  USER_AGENT,
  POLL_MIN_INTERVAL_MS,
  RESET_OFFER_CHECK_INTERVAL_MS,
  CLAUDE_USAGE_PAGE_URL,
  TOKEN_REFRESH_SKEW_MS,
  CREDENTIALS_PATH,
  REPO_URL,
};
