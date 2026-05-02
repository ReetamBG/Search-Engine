import { load } from "cheerio";

const rootUrl = new URL("https://www.wikipedia.org");

const urls = await bfs(rootUrl, 0);
console.log(urls);
console.log("length: ", urls.length);

async function bfs(
  url: URL, // the root URL
  depth: number, // the depth we want to go
) {
  const visited = new Set<string>();
  const urls: string[] = [];
  const q: URL[] = [url];
  visited.add(url.href);

  while (q.length && depth <= 2) {
    depth++;
    const levelSize = q.length;
    const levelUrls: string[] = [];

    // fetch the entire level
    for (let i = 0; i < levelSize; i++) {
      const popped = q.shift();
      if (popped) levelUrls.push(popped.href);
    }

    // process the level in chunks
    const CHUNK_SIZE = 10;
    for (let i = 0; i < levelUrls.length; i += CHUNK_SIZE) {
      const chunk = levelUrls.slice(i, i + CHUNK_SIZE);
      const currentChunkResults: Promise<string>[] = [];
      const currentChunkBaseUrls: string[] = [];

      chunk.map((urlString) => {
        async function fetchPage() {
          try {
            const res = await fetch(urlString);
            const text = await res.text();
            return text;
          } catch (error) {
            console.log(error);
            return ""; // cheerio will filter it out
          }
        }

        console.log(`Crawling: ${urlString} (Depth: ${depth})`);
        currentChunkResults.push(fetchPage());
        currentChunkBaseUrls.push(urlString);
      });

      const results = await Promise.all(currentChunkResults);
      const validUrls = results.flatMap((t, idx) =>
        getValidUrls(t, currentChunkBaseUrls[idx]!),
      );

      for (const nextUrl of validUrls) {
        if (!visited.has(nextUrl.href)) {
          visited.add(nextUrl.href); // add to the visited set
          urls.push(nextUrl.href); // add to the result
          q.push(nextUrl);
        }
      }
    }
  }

  return urls;
}

// text is the response.text() here
function getValidUrls(text: string, baseUrl: string) {
  const doc = load(text);
  const anchorTags = doc("a");

  const validUrls: URL[] = [];
  anchorTags.each((_, el) => {
    const href = doc(el).attr("href");
    if (!href || href.startsWith("#")) return;
    try {
      const absUrl = new URL(href, baseUrl); // urlString is the base URL if cannot parse
      validUrls.push(absUrl);
    } catch {
      console.log(`Failed to parse ${href}`);
    }
  });

  return validUrls;
}
