#!/usr/bin/env node
/**
 * Pull Spelly Bee word lists from jakeshake/wordly (MIT) into public/.
 *
 * dictionary.txt  ← BEE_ANSWERS  (valid submissions)
 * seed-words.txt  ← BEE_WORDS    (pangram seeds for letter pools)
 *
 * Usage: node scripts/sync-wordly-words.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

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
