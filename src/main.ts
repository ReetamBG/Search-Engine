import { load } from "cheerio";

const rootUrl = new URL("https://www.wikipedia.org");

const allUrls: string[] = [];
const visited = new Set<string>();
await bfs(rootUrl, 0, allUrls, visited);
console.log(allUrls);
console.log("length: ", allUrls.length);

async function bfs(
  url: URL,
  depth: number,
  urls: string[],
  visited: Set<string>, // use string. Object equality may cause problems if we use Set<URL>
) {
  const q: URL[] = [url];
  visited.add(url.href);

  while (q.length && depth <= 5) {
    depth++;
    const len = q.length;
    for (let i = 0; i < len; i++) {
      const popped = q.shift();

      if (!popped)
        throw new Error("Ehh this should not happen. But TS is throwing error");

      const urlString = popped.href;
      console.log(`Crawling: ${urlString} (Depth: ${depth})`);

      try {
        const res = await fetch(urlString);
        const text = await res.text();
        const doc = load(text);
        const anchorTags = doc("a");

        const validUrls: URL[] = [];
        anchorTags.each((_, el) => {
          const href = doc(el).attr("href");
          if (!href || href.startsWith("#")) return;
          try {
            const absUrl = new URL(href, urlString); // urlString is the base URL if cannot parse
            validUrls.push(absUrl);
          } catch {
            console.log(`Failed to parse ${href}`);
          }
        });

        for (const nextUrl of validUrls) {
          if (!visited.has(nextUrl.href)) {
            visited.add(nextUrl.href); // add to the visited set
            urls.push(nextUrl.href); // add to the result
            q.push(nextUrl);
          }
        }
      } catch (error) {
        console.log(`URL: ${url}; Error: ${error}`);
      }
    }
  }
}

async function dfs(
  url: URL,
  depth: number,
  urls: string[],
  visited: Set<string>,
) {
  const urlString = url.href;
  if (depth >= 2 || visited.has(urlString)) {
    return;
  }

  visited.add(urlString);
  console.log(`Crawling: ${urlString} (Depth: ${depth})`);

  try {
    const res = await fetch(urlString);
    const text = await res.text();
    const doc = load(text);
    const anchorTags = doc("a");

    const validUrls: URL[] = [];
    anchorTags.each((_, el) => {
      const href = doc(el).attr("href");
      if (!href || href.startsWith("#")) return;
      try {
        const absUrl = new URL(href, urlString); // urlString is the base URL if cannot parse
        validUrls.push(absUrl);
      } catch {
        console.log(`Failed to parse ${href}`);
      }
    });

    for (const nextUrl of validUrls) {
      urls.push(nextUrl.href);
      await dfs(nextUrl, depth + 1, urls, visited);
    }
  } catch {
    console.log(`URL: ${url} not found`);
  }
}
