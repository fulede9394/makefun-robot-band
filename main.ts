// Name the Robot Band — entry program.
//
// Writes the band name plus a few words on its hit song to
// $MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt).
// The gate wants 1-200 UTF-8 characters, not only whitespace, one line.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";

// The act: a band name that is itself the joke, a hit song that
// lands a second laugh, and a closing line that ties both together.
const BAND = Object.freeze({
  // Vacuum-cleaner robots, so the whole act is one long suction gag.
  actName: "The Roombas",
  // A sassy command that doubles as what the machine literally does.
  hitSong: "Suck It Up, Buttercup",
  // Platinum, of course, in every room of the house.
  chartNote: "went platinum in every room of the house",
});

// Hard limits from the bounty gate (RULES.txt).
const ENTRY_LIMITS = Object.freeze({
  minChars: 1,
  maxChars: 200,
  fileName: "entry.txt",
  defaultOutDir: "/output",
});

// Stitch the three parts into the single entry line.
function renderEntry(): string {
  const { actName, hitSong, chartNote } = BAND;
  return `${actName} — hit single '${hitSong}' ${chartNote}.`;
}

// Check the line against the gate before anything is written.
function checkEntry(text: string): void {
  if (text.length < ENTRY_LIMITS.minChars || text.length > ENTRY_LIMITS.maxChars) {
    throw new Error(
      `entry is ${text.length} chars, outside ${ENTRY_LIMITS.minChars}-${ENTRY_LIMITS.maxChars}`,
    );
  }
  if (text.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
  if (text.includes("\n")) {
    throw new Error("entry must be a single line");
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) {
    throw new Error("entry must not contain control characters");
  }
  if (text !== text.trim()) {
    throw new Error("entry must not start or end with whitespace");
  }
  // Both halves of the joke have to survive into the file.
  if (!text.includes(BAND.actName) || !text.includes(BAND.hitSong)) {
    throw new Error("entry lost the band name or the hit song");
  }
}

// Short fingerprint of the text, so a re-read can prove an exact copy.
function fingerprint(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex").slice(0, 12);
}

// Where the entry goes: the harness env var, or the default dir.
function resolveOutDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  return resolve(fromEnv && fromEnv.length > 0 ? fromEnv : ENTRY_LIMITS.defaultOutDir);
}

// Write the entry, then read it back and compare byte for byte.
async function publish(text: string): Promise<string> {
  const outDir = resolveOutDir();
  await mkdir(outDir, { recursive: true });
  const target = join(outDir, ENTRY_LIMITS.fileName);
  await writeFile(target, text, "utf8");
  const roundTrip = await readFile(target, "utf8");
  if (roundTrip !== text) {
    throw new Error("round-trip check failed: file differs from entry");
  }
  return target;
}

async function main(): Promise<void> {
  const entry = renderEntry();
  checkEntry(entry);
  const target = await publish(entry);
  console.log(`ENTRY (${entry.length} chars, sha256 ${fingerprint(entry)}): ${entry}`);
  console.log(`WROTE ${target}`);
}

// No top-level await: the harness may run this as CommonJS,
// where top-level await is not supported.
main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
