#!/usr/bin/env node
/**
 * @deprecated Prefer `npm run build:words` (tools/build_words.py).
 *
 * Emergency fallback: pull wordly's prebuilt Spelly Bee lists if you cannot
 * run the Python build. Those lists cap at 7 unique letters and are not
 * ideal for free-repeat pools of size 8–10.
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

console.warn(
  'Deprecated: use `npm run build:words` instead.\n' +
    'Falling back to wordly prebuilt lists (≤7 unique letters)…',
)

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC =
  'https://raw.githubusercontent.com/jakeshake/wordly/main/public/words-bee.js'

const res = await fetch(SRC)
if (!res.ok) throw new Error(`Failed to fetch words-bee.js (${res.status})`)
const src = await res.text()

const words = src.match(/const BEE_WORDS = "([^"]*)"/)?.[1]?.split(' ').filter(Boolean)
const answers = src
  .match(/const BEE_ANSWERS = "([^"]*)"/)?.[1]
  ?.split(' ')
  .filter(Boolean)

if (!words?.length || !answers?.length) {
  throw new Error('Could not parse BEE_WORDS / BEE_ANSWERS from words-bee.js')
}

const out = join(ROOT, 'public')
mkdirSync(out, { recursive: true })
writeFileSync(join(out, 'seed-words.txt'), `${words.join('\n')}\n`)
writeFileSync(join(out, 'dictionary.txt'), `${answers.join('\n')}\n`)

console.log(
  `Wrote ${answers.length} answers → public/dictionary.txt\n` +
    `Wrote ${words.length} seeds → public/seed-words.txt`,
)
