import { URL } from 'url';

// Allowed music source domains and CDNs for Engine B
const ALLOWED_DOMAIN_PATTERNS = [
  /^(.*\.)?masstamilan\.[a-z]{2,8}$/i,
  /^(.*\.)?masstamilan\.dev$/i,
  /^(.*\.)?masstamilan\.io$/i,
  /^(.*\.)?masstamilan\.in$/i,
  /^(.*\.)?masstamilan\.cc$/i,
  /^(.*\.)?pixabay\.com$/i,
  /^(.*\.)?unsplash\.com$/i,
  /^(.*\.)?archive\.org$/i,
  /^(.*\.)?googleusercontent\.com$/i,
  /^(.*\.)?gstatic\.com$/i,
  /^(.*\.)?ytimg\.com$/i,
];

// Blocked private / internal / metadata IP ranges
const BLOCKED_HOSTNAMES = [
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '169.254.169.254', // Cloud metadata
  'metadata.google.internal',
  'instance-data',
];

export function validateSafeUrl(rawUrl: string): { valid: boolean; error?: string; url?: URL } {
  try {
    if (!rawUrl || typeof rawUrl !== 'string') {
      return { valid: false, error: 'URL must be a non-empty string' };
    }

    const trimmed = rawUrl.trim();
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://')) {
      return { valid: false, error: 'Only HTTP and HTTPS protocols are permitted' };
    }

    const parsed = new URL(trimmed);
    const hostname = parsed.hostname.toLowerCase();

    // Prevent loopback and metadata access
    if (BLOCKED_HOSTNAMES.includes(hostname)) {
      return { valid: false, error: 'Access to local or cloud metadata addresses is prohibited' };
    }

    // Block private RFC1918 / CGNAT IP ranges
    if (
      hostname.startsWith('10.') ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('172.16.') ||
      hostname.startsWith('172.17.') ||
      hostname.startsWith('172.18.') ||
      hostname.startsWith('172.19.') ||
      hostname.startsWith('172.2') ||
      hostname.startsWith('172.30.') ||
      hostname.startsWith('172.31.') ||
      hostname.startsWith('100.64.')
    ) {
      return { valid: false, error: 'Access to private network IP ranges is prohibited' };
    }

    // Verify against allowed music domains
    const isAllowed = ALLOWED_DOMAIN_PATTERNS.some((pattern) => pattern.test(hostname));
    if (!isAllowed) {
      return { valid: false, error: `Domain '${hostname}' is not on the authorized source allowlist` };
    }

    return { valid: true, url: parsed };
  } catch (err: any) {
    return { valid: false, error: `Invalid URL: ${err.message}` };
  }
}
