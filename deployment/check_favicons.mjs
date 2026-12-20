// Saves the list of web desktops without a favicon in missing-favicons.json.
// Browsers can't read the status of Google's response, so we check it before deploying.
import { existsSync, readFileSync, writeFileSync } from 'fs';

const DESKTOPS_FILE = new URL('../src/resources/remote-desktops.json', import.meta.url);
const MISSING_FILE = new URL('../src/resources/missing-favicons.json', import.meta.url);
const PARALLEL_REQUESTS = 12;
const TIMEOUT_MS = 10000;

const readJson = file => JSON.parse(readFileSync(file, 'utf8'));

const faviconUrl = url => `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(url)}&size=48`;

const urls = readJson(DESKTOPS_FILE)
  .filter(website => website.archive === '')
  .map(website => website.url);

const previouslyMissing = new Set(existsSync(MISSING_FILE) ? readJson(MISSING_FILE) : []);
const missing = new Set();
const unknown = [];

const checkFavicon = async (url) => {
  try {
    const response = await fetch(faviconUrl(url), { signal: AbortSignal.timeout(TIMEOUT_MS) });
    await response.arrayBuffer();

    if (response.status === 404) {
      missing.add(url);
    } else if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
  } catch (error) {
    // can't tell if it's missing (e.g. offline), so keep the previous result
    unknown.push(`${url} (${error.message})`);
    if (previouslyMissing.has(url)) missing.add(url);
  }
};

// every worker takes the next url from the same queue until it's empty
const queue = [...urls];
const worker = async () => {
  while (queue.length > 0) {
    // eslint-disable-next-line no-await-in-loop
    await checkFavicon(queue.shift());
  }
};

await Promise.all(Array.from({ length: PARALLEL_REQUESTS }, worker));

// keep the same order as remote-desktops.json to have clean git diffs
const result = urls.filter(url => missing.has(url));
writeFileSync(MISSING_FILE, `${JSON.stringify(result, null, 2)}\n`);

console.log(`${result.length} of ${urls.length} websites have no favicon`);
if (unknown.length > 0) {
  console.warn(`Could not check ${unknown.length} websites:\n${unknown.join('\n')}`);
}
