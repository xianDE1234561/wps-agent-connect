#!/usr/bin/env node

// WPS AI Agent identity: exchange the local API key for a short-lived token.
// The key and token are never printed or written to disk by this helper.

const tokenUrl = 'https://account.wps.cn/api/authorization/agent/v1/token';
const apiOrigin = 'https://openapi.wps.cn';
const key = process.env.AGENT_API_KEY;

if (!key?.startsWith('apik:')) {
  console.error('AGENT_API_KEY is missing or is not a WPS Agent key (apik:...).');
  process.exit(2);
}

function findAccessToken(value, depth = 0) {
  if (!value || typeof value !== 'object' || depth > 5) return undefined;
  for (const [name, item] of Object.entries(value)) {
    if (/^access_?token$/i.test(name) && typeof item === 'string' && item) return item;
  }
  for (const item of Object.values(value)) {
    const found = findAccessToken(item, depth + 1);
    if (found) return found;
  }
  return undefined;
}

async function readJson(response) {
  const text = await response.text();
  try { return JSON.parse(text); } catch { return {}; }
}

async function getToken() {
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ grant_type: 'api_key', api_key: key }),
    signal: AbortSignal.timeout(20000),
  });
  const body = await readJson(response);
  if (!response.ok) {
    const code = typeof body.code === 'string' ? body.code : 'unknown';
    throw new Error(`WPS token request failed: HTTP ${response.status}, code ${code}`);
  }
  const token = findAccessToken(body);
  if (!token) throw new Error('WPS returned HTTP 200, but no access_token was found.');
  return token;
}

const [command, path] = process.argv.slice(2);
if (command !== 'auth-check' && command !== 'get') {
  console.error('Usage: node wps-agent.mjs auth-check | get /v7/<read-only-path>');
  process.exit(2);
}
if (command === 'get' && (!path?.startsWith('/v7/') || path.startsWith('//'))) {
  console.error('GET requires a WPS OpenAPI path beginning with /v7/.');
  process.exit(2);
}

try {
  const token = await getToken();
  console.log('WPS Agent key accepted; access token obtained.');
  const target = command === 'auth-check' ? '/v7/users/current' : path;
  const response = await fetch(new URL(target, apiOrigin), {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(20000),
  });
  const body = await readJson(response);
  if (command === 'auth-check') {
    const apiCode = typeof body.code === 'number' || typeof body.code === 'string' ? body.code : 'unknown';
    console.log(`Read-only user API: HTTP ${response.status}, code ${apiCode}.`);
    if (!response.ok || (apiCode !== 0 && apiCode !== '0')) {
      console.log('The key works, but this API call needs further permission or request setup.');
    }
  } else {
    console.log(JSON.stringify({ http_status: response.status, response: body }, null, 2));
    if (!response.ok) process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
