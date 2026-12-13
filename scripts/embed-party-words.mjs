#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const answers = readFileSync('public/dictionary.txt', 'utf8').trim()
const seeds = readFileSync('public/seed-words.txt', 'utf8').trim()
mkdirSync('party', { recursive: true })
writeFileSync(
  'party/embeddedWords.ts',
  `// Auto-generated from public/*.txt — run: node scripts/embed-party-words.mjs\n` +
    `export const DICTIONARY_TEXT = ${JSON.stringify(answers)};\n` +
    `export const SEED_WORDS_TEXT = ${JSON.stringify(seeds)};\n`,
)
console.log(
  `Embedded ${answers.split('\n').length} answers, ${seeds.split('\n').length} seeds → party/embeddedWords.ts`,
)
