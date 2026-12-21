// Flags the web desktops without a favicon with "noFavicon": true in remote-desktops.json.
// Browsers can't read the status of Google's response, so we check it before deploying.
import { readFileSync, writeFileSync } from 'fs';

const DESKTOPS_FILE = new URL('../src/resources/remote-desktops.json', import.meta.url);
const PARALLEL_REQUESTS = 12;
const TIMEOUT_MS = 10000;

const faviconUrl = url => `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(url)}&size=48`;

const desktops = JSON.parse(readFileSync(DESKTOPS_FILE, 'utf8'));
const active = desktops.filter(website => website.archive === '');

const missing = new Set();
const unknown = [];

const checkFavicon = async (website) => {
  try {
    const response = await fetch(faviconUrl(website.url), {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    await response.arrayBuffer();

    if (response.status === 404) {
      missing.add(website.url);
    } else if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
  } catch (error) {
    // can't tell if it's missing (e.g. offline), so keep the previous result
    unknown.push(`${website.url} (${error.message})`);
    if (website.noFavicon) missing.add(website.url);
  }
};

// every worker takes the next website from the same queue until it's empty
const queue = [...active];
const worker = async () => {
  while (queue.length > 0) {
    // eslint-disable-next-line no-await-in-loop
    await checkFavicon(queue.shift());
  }
};

await Promise.all(Array.from({ length: PARALLEL_REQUESTS }, worker));

const updated = desktops.map(({ noFavicon, ...website }) => (
  missing.has(website.url) ? { ...website, noFavicon: true } : website
));

const json = JSON.stringify(updated, null, '\t')
  // keep arrays of strings on one line like the hand-written file, e.g. "tags": ["top", "tool"]
  .replace(
    /\[\n\t+("[^\n]*"(?:,\n\t+"[^\n]*")*)\n\t+\]/g,
    (_, items) => `[${items.split(/,\n\t+/).join(', ')}]`,
  );
writeFileSync(DESKTOPS_FILE, json);

console.log(`${missing.size} of ${active.length} websites have no favicon`);
if (unknown.length > 0) {
  console.warn(`Could not check ${unknown.length} websites:\n${unknown.join('\n')}`);
}
