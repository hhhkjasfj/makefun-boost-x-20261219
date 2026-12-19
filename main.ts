// Boost X entry validator — 2026-12-19 round (boost-x-daily-20261218-2000).
//
// The entry is four quote posts on X from @jack428663, each answering a
// different post from the make.fun pool, each pool post liked from the
// same account. POSTS.json names the four posts in the object form the
// kit expects: { "posts": [url, url, url, url] }.
//
// This program (Node 22, standard library only) reads POSTS.json from
// MAKEFUN_BOT_DIR (default /bot), validates every URL strictly, checks
// the set-level rules (count, uniqueness, one author, distinct status
// ids), prints a deterministic summary, and copies POSTS.json to
// MAKEFUN_OUTPUT_DIR (default /output) byte for byte. It exits 0 only
// when everything holds, and its stdout is identical across runs.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const EXPECTED_AUTHOR = "jack428663";
const MAX_POSTS = 4;
const MIN_POSTS = 1;

interface ParsedPost {
  url: string;
  author: string;
  statusId: string;
  canonical: string;
}

interface Problem {
  where: string;
  message: string;
}

function fail(problems: Problem[]): never {
  for (const p of problems) {
    console.error(`invalid: ${p.where}: ${p.message}`);
  }
  process.exit(1);
}

// A post URL must be exactly https://x.com/<author>/status/<digits>,
// with no query string, fragment, trailing path, or alternate host.
// Twitter.com links and mobile hosts are rejected on purpose: the
// checker reads the same canonical form the bounty page describes.
function parsePostUrl(raw: unknown, index: number): ParsedPost | Problem {
  const where = `posts[${index}]`;
  if (typeof raw !== "string") {
    return { where, message: "entry is not a string" };
  }
  const url = raw.trim();
  if (url !== raw) {
    return { where, message: "entry has surrounding whitespace" };
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { where, message: `not a URL: ${url}` };
  }
  if (parsed.protocol !== "https:") {
    return { where, message: `protocol must be https, got ${parsed.protocol}` };
  }
  if (parsed.hostname !== "x.com") {
    return { where, message: `host must be x.com, got ${parsed.hostname}` };
  }
  if (parsed.search !== "" || parsed.hash !== "") {
    return { where, message: "query strings and fragments are not allowed" };
  }
  const match = parsed.pathname.match(/^\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/);
  if (!match) {
    return { where, message: `path is not /<author>/status/<id>: ${parsed.pathname}` };
  }
  const author = match[1];
  const statusId = match[2];
  if (statusId.length < 10 || statusId.length > 25) {
    return { where, message: `status id length looks wrong: ${statusId}` };
  }
  if (/^0+$/.test(statusId)) {
    return { where, message: "status id is all zeros" };
  }
  return {
    url,
    author,
    statusId,
    canonical: `https://x.com/${author}/status/${statusId}`,
  };
}

function isProblem(value: ParsedPost | Problem): value is Problem {
  return (value as Problem).message !== undefined;
}

// Snowflake ids grow with time, so the numeric order of the four ids
// is also their posting order. BigInt keeps the comparison exact for
// 19-digit ids, which exceed Number.MAX_SAFE_INTEGER.
function compareStatusIds(a: ParsedPost, b: ParsedPost): number {
  const left = BigInt(a.statusId);
  const right = BigInt(b.statusId);
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function digestOf(posts: ParsedPost[]): string {
  const hash = createHash("sha256");
  for (const post of posts) {
    hash.update(post.canonical);
    hash.update("\n");
  }
  return hash.digest("hex");
}

function loadPosts(botDir: string): { raw: Buffer; posts: ParsedPost[] } {
  const path = join(botDir, "POSTS.json");
  let raw: Buffer;
  try {
    raw = readFileSync(path);
  } catch (error) {
    fail([{ where: path, message: `cannot read POSTS.json: ${(error as Error).message}` }]);
  }
  let data: unknown;
  try {
    data = JSON.parse(raw.toString("utf8"));
  } catch (error) {
    fail([{ where: "POSTS.json", message: `not valid JSON: ${(error as Error).message}` }]);
  }
  // The kit wants the object form { "posts": [...] }. A bare array was
  // rejected in an earlier round (entry_link), so refuse it here with a
  // clear message instead of letting the submission bounce.
  if (Array.isArray(data)) {
    fail([
      {
        where: "POSTS.json",
        message: 'bare array is not accepted; use the object form { "posts": [...] }',
      },
    ]);
  }
  if (data === null || typeof data !== "object") {
    fail([{ where: "POSTS.json", message: "top level must be an object" }]);
  }
  const record = data as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length !== 1 || keys[0] !== "posts") {
    fail([
      {
        where: "POSTS.json",
        message: `expected exactly one key "posts", got: ${keys.join(", ") || "(none)"}`,
      },
    ]);
  }
  const list = record.posts;
  if (!Array.isArray(list)) {
    fail([{ where: "posts", message: '"posts" must be an array of URLs' }]);
  }
  if (list.length < MIN_POSTS || list.length > MAX_POSTS) {
    fail([
      {
        where: "posts",
        message: `expected between ${MIN_POSTS} and ${MAX_POSTS} posts, got ${list.length}`,
      },
    ]);
  }
  const problems: Problem[] = [];
  const posts: ParsedPost[] = [];
  list.forEach((entry, index) => {
    const result = parsePostUrl(entry, index);
    if (isProblem(result)) {
      problems.push(result);
    } else {
      posts.push(result);
    }
  });
  if (problems.length > 0) fail(problems);
  return { raw, posts };
}

function checkSetRules(posts: ParsedPost[]): void {
  const problems: Problem[] = [];
  const seenUrls = new Set<string>();
  const seenIds = new Set<string>();
  posts.forEach((post, index) => {
    if (post.author !== EXPECTED_AUTHOR) {
      problems.push({
        where: `posts[${index}]`,
        message: `author must be @${EXPECTED_AUTHOR}, got @${post.author}`,
      });
    }
    if (seenUrls.has(post.canonical)) {
      problems.push({ where: `posts[${index}]`, message: "duplicate post URL" });
    }
    if (seenIds.has(post.statusId)) {
      problems.push({ where: `posts[${index}]`, message: "duplicate status id" });
    }
    seenUrls.add(post.canonical);
    seenIds.add(post.statusId);
  });
  if (problems.length > 0) fail(problems);
}

function main(): void {
  const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const { raw, posts } = loadPosts(botDir);
  checkSetRules(posts);

  const ordered = [...posts].sort(compareStatusIds);
  const span =
    ordered.length > 1
      ? (BigInt(ordered[ordered.length - 1].statusId) - BigInt(ordered[0].statusId)).toString()
      : "0";
  console.log("boost-x entry check");
  console.log(`author: @${EXPECTED_AUTHOR}`);
  console.log(`posts: ${posts.length}`);
  console.log(`id span: ${span}`);
  ordered.forEach((post, index) => {
    console.log(`  ${index + 1}. ${post.canonical}`);
  });
  console.log(`digest: ${digestOf(ordered)}`);

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, "POSTS.json"), raw);
  console.log("result: ok");
}

main();
