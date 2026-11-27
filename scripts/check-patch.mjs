#!/usr/bin/env node
/**
 * check-patch.mjs — static checks on the generated patch and on the text it ships.
 *
 * verify-mount.mjs needs a resolvable dsh installation. This gate covers what is decidable
 * from the files themselves, and fails on the mistakes that make the patch wrong rather
 * than merely different. The inherited gates (delegation rows gated at the right indent, the
 * persona's delegation body, the shell gates, the loader tag count) are re-run through
 * dsh-zcode-ptc-team's own assertions rather than restated here; what this file adds is
 * everything specific to the methodology row.
 *
 * Checked, in order of how badly each one fails:
 *
 *   1. the preset is re-stamped with this bundle's identity — row id, preset id, order, name,
 *      description — and no inherited identity survives, so two presets never collide;
 *   2. the methodology row is mounted exactly once, at indent 10, inside the preset's plugin
 *      list, under a package this bundle's own exports map actually publishes;
 *   3. the module's section name and order do not collide with, or land after, the sections
 *      that already occupy this neighbourhood;
 *   4. text/methodology.md carries every rule the preset's description promises, and stays
 *      inside a size budget, so the always-on cost cannot creep up unnoticed;
 *   5. the inherited composition is intact: the Team row and the catalog row are still
 *      there, the gated rows are still gated;
 *   6. regenerating reproduces the file byte for byte.
 */

import { readFileSync } from 'node:fs'

import {
  METHODOLOGY_FILE,
  METHODOLOGY_MODULE,
  METHODOLOGY_SOURCE,
  METHODOLOGY_ROW_ID,
  PRESET,
  PRESET_PATH,
  TEAM_DELEGATION_FILE,
  render,
} from './make-preset.mjs'
import { PRESET as TEAM_PRESET, DISABLED_ROWS } from '../../dsh-zcode-ptc-team/scripts/make-preset.mjs'
import { PERSONA_FILE, composePersona } from '../../dsh-qiushi/scripts/make-preset.mjs'
import { PRESET as PTC_PRESET } from '../../dsh-zcode-ptc/scripts/make-preset.mjs'
import { SECTION_NAME, SECTION_ORDER } from '../src/methodology.js'
import { standardPlugins, standardSource } from '../../dsh-zcode/scripts/make-preset.mjs'

const patch = readFileSync(PRESET_PATH, 'utf8')
/** This bundle's persona: dsh-qiushi's Chinese base with the Team delegation body spliced in. */
const composedPersona = () => composePersona(
  readFileSync(PERSONA_FILE, 'utf8'),
  readFileSync(TEAM_DELEGATION_FILE, 'utf8'),
)
const methodology = readFileSync(METHODOLOGY_FILE, 'utf8')
const checks = []

/**
 * Record one check.
 * @param label what was asserted
 * @param ok whether it held
 */
function check(label, ok) {
  checks.push(ok)
  process.stdout.write((ok ? 'PASS ' : 'FAIL ') + label + '\n')
}

// 1. Identity.
check('the preset row is ' + PRESET.rowId, patch.includes('    - id: ' + PRESET.rowId + '\n'))
check('the preset id is ' + PRESET.id, patch.includes('        id: ' + PRESET.id + '\n'))
check('the preset order is ' + PRESET.order, patch.includes('        order: ' + PRESET.order + '\n'))
check('the preset name is restated', patch.includes("        name: '" + PRESET.name + "'\n"))
check('the preset description is restated', patch.includes("        description: '" + PRESET.description + "'\n"))
check('no inherited preset identity survives',
  !patch.includes('    - id: ' + TEAM_PRESET.rowId + '\n')
  && !patch.includes('        id: ' + TEAM_PRESET.id + '\n')
  && !patch.includes('        id: ' + PTC_PRESET.id + '\n'))
check('the order does not collide with the parent preset',
  PRESET.order !== TEAM_PRESET.order && PRESET.order !== PTC_PRESET.order)

// 2. The one row this bundle adds.
const rows = patch.match(new RegExp('^ {10}- id: ' + METHODOLOGY_ROW_ID + '$', 'gm')) ?? []
check('the methodology row is mounted exactly once', rows.length === 1)
const moduleLine = '            name: ' + "'" + METHODOLOGY_MODULE + "'"
check('the methodology row names a module this bundle publishes',
  patch.includes('          - id: ' + METHODOLOGY_ROW_ID + '\n' + moduleLine + '\n'))
// Searched from the preset row onward: the module name also appears in the header comment
// above it, and an unchecked indexOf would find that one and pass for the wrong reason.
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
check('package.json exports the module the row names',
  pkg.exports?.['./methodology'] === './src/methodology.js')
check('package.json declares the patch as this bundle',
  pkg.dsh?.bundle?.patch === './cordis.patch.yml')

const installed = patch.indexOf('    - id: ' + PRESET.rowId + '\n')
const mountedAt = installed === -1 ? -1 : patch.indexOf(METHODOLOGY_MODULE, installed)
check('the methodology row sits inside the preset that declares it', mountedAt !== -1)
check('the methodology row follows the catalog row',
  mountedAt > patch.indexOf("name: 'dsh-zcode-ptc/catalog'", installed))

// 3. Placement of the prompt section.
check('the section name is namespaced', SECTION_NAME.startsWith('qiushi:'))
check('the section renders before the persona', SECTION_ORDER < 0)
check('the section renders after the PTC lead', SECTION_ORDER > -500)
check('the section order is not a value another row already uses',
  !patch.includes('order: ' + SECTION_ORDER + '\n'))

// 4. The text itself.
const required = [
  ['facts before judgment', /事实先于判断/],
  ['the three kinds of statement', /已验证/],
  ['the stated unknown', /尚不清楚/],
  ['the principal contradiction', /主要矛盾/],
  ['its root test', /根源/],
  ['one main target', /一个主目标/],
  ['the practice loop', /实践循环/],
  ['the stop condition', /停止条件/],
  ['reviewing your own work', /复查自己的工作/],
  ['the review table', /必须修/],
  ['method routing', /选择方法/],
  ['no mechanical invocation', /绝不要为了显得严谨而跑一个方法/],
  ['the user outranks it', /用户的一条直接指示高于本节/],
]
for (const [label, pattern] of required) check('the text carries ' + label, pattern.test(methodology))
check('the text stays inside its size budget (<= 8 KB)', Buffer.byteLength(methodology) <= 8192)
check('the text is not empty', methodology.trim().length > 2000)
// The two copies of the prose. Before the translation this bundle held the authority, so
// there was nothing to compare; now it is a copy like the rest and drift must fail here.
check('text/methodology.md is byte-identical to the authored copy',
  methodology === readFileSync(METHODOLOGY_SOURCE, 'utf8'))
check('the text is Chinese prose',
  ((methodology.match(/[一-鿿]/g) ?? []).length) > 500)

// 5. The inherited composition.
check('the Team tool row is still mounted',
  patch.split('\n').filter(line => line === '          - id: agent-team-tools').length === 1
  && patch.includes("            name: 'dsh-agent-team-tools'\n"))
for (const id of DISABLED_ROWS) {
  const row = patch.match(new RegExp('^ {14}- id: ' + id + '\\n {16}name: [^\\n]*\\n {16}disabled: true\\n', 'm'))
  check('"' + id + '" is still gated as a member of its row', row !== null)
}
check('the persona still carries the Team delegation body', composedPersona().includes('Agent Team'))


// Only the two turn-boundary guards are gated, as of 2026-11-27. The seven prompt-hint
// rows stay mounted: turning off a guard removes an obstacle, while turning off a hint
// removes a correction (`shell-hint`, `observed-write-hint`, `edit-notfound-hint` and
// `situation` all fix measured defects).
// This bundle renders from dsh-zcode-team rather than dsh-qiushi, so it never passes
// through that bundle's DISABLE_ZCODE_* switches and needs its own gate plus its own
// assertion. Pinned here so a future edit that re-enables one has to change this line.
const ZCODE_ROWS_TO_GATE = [
  'zcode-verification-guard',
  'zcode-reproduce-guard',
]
const ZCODE_HINT_ROWS_TO_KEEP = [
  'zcode-situation',
  'zcode-read-dedup',
  'zcode-observed-write-hint',
  'zcode-edit-notfound-hint',
  'zcode-shell-hint',
  'zcode-record-nudge',
]
const rowBlockOfZcode = (id) => {
  const at = patch.indexOf('          - id: ' + id + '\n')
  if (at === -1) return null
  const next = patch.indexOf('\n          - id: ', at + 1)
  return patch.slice(at, next === -1 ? patch.length : next)
}
check('exactly the two guard rows are gated and every hint row stays mounted',
  ZCODE_ROWS_TO_GATE.every(id => {
    const block = rowBlockOfZcode(id)
    return block !== null && /^ +disabled: true$/m.test(block)
  })
    && ZCODE_HINT_ROWS_TO_KEEP.every(id => {
      const block = rowBlockOfZcode(id)
      return block !== null && !/^ +disabled: true$/m.test(block)
    }),
  [
    ...ZCODE_ROWS_TO_GATE.filter(id => {
      const block = rowBlockOfZcode(id)
      return block === null || !/^ +disabled: true$/m.test(block)
    }).map(id => id + '(ungated)'),
    ...ZCODE_HINT_ROWS_TO_KEEP.filter(id => {
      const block = rowBlockOfZcode(id)
      return block === null || /^ +disabled: true$/m.test(block)
    }).map(id => id + '(gated)'),
  ].join(', ') || 'ok')
// The verification guard is gated too, and asserted separately from the loop above so a
// patch that drops the row instead of gating it fails here rather than passing silently.
check('the verification guard is mounted and gated',
  rowBlockOfZcode('zcode-verification-guard') !== null
    && /^ +disabled: true$/m.test(rowBlockOfZcode('zcode-verification-guard')))
// 6. Idempotence.
const { repo, file } = standardSource()
const sourceText = readFileSync(file, 'utf8')
const args = { plugins: standardPlugins(sourceText), persona: composedPersona(), sourceText, sourceFile: file, repo }
check('regenerating reproduces the file byte for byte', render(args) === patch)

const failed = checks.filter(ok => !ok).length
process.stdout.write('\n' + (checks.length - failed) + ' passed, ' + failed + ' failed\n')
if (failed > 0) process.exitCode = 1
