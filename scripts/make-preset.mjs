#!/usr/bin/env node
/**
 * make-preset.mjs — the ONLY writer of this bundle's cordis.patch.yml.
 *
 * This bundle is dsh-zcode-ptc-team with one addition: a prompt row that mounts
 * src/methodology.js, which carries the 求是 methodology distilled from the upstream
 * qiushi-skill tree into one always-on section. Nothing else about the composition
 * changes — the PTC presentation, the five delegation gates, spawn_teammate as the only
 * delegation path, and the persona all arrive unchanged.
 *
 * Everything else is inherited by REUSING dsh-zcode-ptc-team's render, which reuses
 * dsh-zcode-ptc's, which reuses dsh-zcode's. Their assertions still run against this
 * bundle's input — the delegation gates, the persona prefix: confinement, the shell
 * gates, the loader-tag count, the top-level id set — instead of being restated a fourth
 * time. This file adds exactly three transformations, each with a fold-back proof:
 *
 *   1. renamePreset — re-stamp the preset identity so no two presets share an id.
 *   2. appendMethodologyRow — add the one row this bundle contributes.
 *   3. annotateHeader — say where that row's text comes from.
 *
 * ## Why a prompt section instead of shipping the skill tree
 *
 * Upstream ships ten skills plus two subagents. A skill is loaded on demand: reaching one
 * costs a tool call, a file read, and a context switch, and it happens AFTER the model has
 * already decided what to do. The five rules distilled here — facts before judgment, the
 * principal contradiction, one main target, the practice loop, reviewing your own work —
 * are decision rules, so they have to be present before the decision, not retrievable
 * after it. They are also short enough to be always-on: about 6 KB against a 120 KB
 * prompt.
 *
 * What is deliberately dropped from upstream: the ten original-texts.md citation files,
 * the per-skill output templates in their full length, the investigator and self-critic
 * subagents (this composition already has a delegation path), and the routing table that
 * asks the model to invoke a skill by name. Each rule keeps its operational content — the
 * check, the template, the stop condition — and loses the ceremony.
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  PRESET as TEAM_PRESET,
  render as renderTeam,
} from '../../dsh-zcode-ptc-team/scripts/make-preset.mjs'
// The persona base and the delegation-body splicer come from dsh-qiushi: it authors the
// Chinese text, and its anchors are the ones that text actually contains.
import { PERSONA_FILE, composePersona } from '../../dsh-qiushi/scripts/make-preset.mjs'
import { gateZcodeRows } from '../../dsh-qiushi-team-lead/scripts/make-preset.mjs'
import { standardPlugins, standardSource } from '../../dsh-zcode/scripts/make-preset.mjs'

// The delegation facts this bundle inherits unchanged, re-exported so a consumer of this
// generator does not have to know which sibling bundle defines them.
export { DISABLED_ROWS, REMOVED_TOOL_NAMES, TEAM_TOOL_NAMES } from '../../dsh-zcode-ptc-team/scripts/make-preset.mjs'

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const PRESET_PATH = join(ROOT, 'cordis.patch.yml')
/** The methodology prose this bundle ships; a copy of the authored file below. */
export const METHODOLOGY_FILE = join(ROOT, 'text', 'methodology.md')
/**
 * The one authored copy. All five qiushi bundles ship the same prose, and this is the file
 * an editor changes; the copy under METHODOLOGY_FILE is rewritten from it.
 *
 * It lives in `dsh-qiushi` because that bundle authors the Chinese text. This bundle used
 * to hold the authority, but its copy is now a stale English generation that nothing
 * rewrites, so the authority moved rather than being duplicated.
 */
export const METHODOLOGY_SOURCE = resolve(ROOT, '..', 'dsh-qiushi', 'text', 'methodology.md')
/** The Team delegation prose, authored in dsh-qiushi next to the persona it replaces a section of. */
export const TEAM_DELEGATION_FILE = resolve(ROOT, '..', 'dsh-qiushi', 'text', 'persona-delegation-team.md')

/** Preset identity this bundle contributes. */
export const PRESET = {
  rowId: 'preset-qiushi-ptc-team',
  id: 'qiushi-ptc-team',
  // One past the Team preset, so the picker lists the derived mode after its parent.
  order: TEAM_PRESET.order + 1,
  name: '求是 PTC Team 模式',
  description: 'ZCode PTC Team 模式 + 求是方法论：实事求是、主要矛盾、集中兵力、实践循环、自我批评五条规则常驻提示词；委派仍只有 spawn_teammate 一条通道。',
}

/** The prompt row this bundle contributes, and the id that makes it legible in the patch. */
export const METHODOLOGY_MODULE = 'dsh-qiushi-ptc-team/methodology'
export const METHODOLOGY_ROW_ID = 'qiushi-methodology'

/** The row this bundle's own row follows, so the addition cannot drift into another group. */
const CATALOG_ROW_ANCHOR = [
  '          - id: zcode-ptc-catalog',
  "            name: 'dsh-zcode-ptc/catalog'",
].join('\n')

/**
 * Re-stamp the preset identity onto the inherited render.
 *
 * Line-anchored so a layout change upstream fails loudly instead of leaving two presets
 * sharing one id, which would make one of them unselectable. `order` is re-stamped too:
 * every bundle in the zcode family inherits the same number from `dsh-zcode`, so leaving
 * it alone would put this preset in a tie with its parent in the picker's sort.
 * @param text - the inherited render.
 * @returns the same patch under this bundle's identity.
 * @throws when any identity line is not found verbatim.
 */
export function renamePreset(text) {
  const substitutions = [
    ['    - id: ' + TEAM_PRESET.rowId + '\n', '    - id: ' + PRESET.rowId + '\n'],
    ['        id: ' + TEAM_PRESET.id + '\n', '        id: ' + PRESET.id + '\n'],
    ['        order: ' + TEAM_PRESET.order + '\n', '        order: ' + PRESET.order + '\n'],
    ["        name: '" + TEAM_PRESET.name + "'\n", "        name: '" + PRESET.name + "'\n"],
    ["        description: '" + TEAM_PRESET.description + "'\n", "        description: '" + PRESET.description + "'\n"],
  ]
  let out = text
  for (const [from, to] of substitutions) {
    if (!out.includes(from)) {
      throw new Error('preset identity line not found in the inherited render: ' + JSON.stringify(from))
    }
    out = out.replace(from, to)
  }
  return out
}

/**
 * Append this bundle's methodology row after the catalog row.
 *
 * The anchor is the catalog row rather than the end of the file so the row lands inside
 * the preset's plugin list, adjacent to the other prompt rows. The fold-back removes
 * exactly the appended text and must recover the input, which is the whole proof that the
 * addition reached nothing else.
 * @param text - the inherited render, already re-stamped.
 * @returns the patch with one more indent-10 row.
 * @throws when the anchor is missing, appears twice, or the fold-back differs.
 */
export function appendMethodologyRow(text) {
  const at = text.indexOf(CATALOG_ROW_ANCHOR)
  if (at === -1) throw new Error('catalog row anchor not found in the inherited render')
  if (text.indexOf(CATALOG_ROW_ANCHOR, at + 1) !== -1) throw new Error('catalog row anchor appears more than once')
  const appended = [
    '          - id: ' + METHODOLOGY_ROW_ID,
    "            name: '" + METHODOLOGY_MODULE + "'",
  ].join('\n')
  const cut = at + CATALOG_ROW_ANCHOR.length
  const patched = text.slice(0, cut) + '\n' + appended + text.slice(cut)
  // Fold back: removing exactly the insertion must recover the input byte for byte.
  if (patched.replace('\n' + appended, '') !== text) {
    throw new Error('methodology row addition touched bytes outside the appended rows')
  }
  return patched
}

/**
 * Say in the generated header what this bundle adds.
 *
 * The inherited header describes the composition up to the PTC rows; nothing there
 * mentions a methodology section, and a reader of the generated file would otherwise see a
 * row named qiushi-methodology with no explanation of where its text came from.
 * @param text - the rendered patch.
 * @returns the patch with extra header lines.
 * @throws when the anchor sentence is not found verbatim, or the note did not land.
 */
export function annotateHeader(text) {
  const anchor = '# must be restated here.\n'
  if (!text.includes(anchor)) throw new Error('header anchor sentence not found in render output')
  const note = [
    '#',
    '# This bundle also mounts qiushi-methodology (dsh-qiushi-ptc-team/methodology): the',
    '# 求是 methodology as one always-on prompt section at order -400, before the persona.',
    '# Its text is text/methodology.md; scripts/check-patch.mjs asserts every rule is there.',
  ].join('\n')
  const patched = text.replace(anchor, anchor + note + '\n')
  if (patched === text) throw new Error('header annotation did not land')
  return patched
}

/**
 * Render the bundle patch.
 * @param args - the derived child list, persona, source text, and its location.
 * @returns the complete patch file text.
 */
/**
 * Add the python tool row right after `tool-bash`.
 *
 * `python_run` reads its program from stdin, so a model that needs Python does not have to
 * thread a heredoc through a shell quoting layer — the failure mode that makes
 * `bash -c "python -c \"...\""` go wrong in ways the exit code does not show. Placing it
 * beside `tool-bash` keeps the two execution tools together in the list.
 *
 * The row mounts `dsh-tool-python` from the profile, not this bundle: the package ships its
 * own `dist/` and is linked into the profile, exactly like the shipped tool rows.
 * @param text - the rendered patch.
 * @returns the patch with the python row added.
 * @throws when the `tool-bash` row is missing, appears twice, or the fold-back differs.
 */
const PYTHON_GUARD_LINES = [
    '          - id: qiushi-python-guard',
    "            name: 'dsh-qiushi/python-guard'",
  ]

export function appendPythonRow(text) {
  // Idempotent: a bundle whose parent already added this row must not add it twice.
  if (text.includes(PYTHON_ROW_MARK)) return text
  const at = text.indexOf(BASH_ROW_ANCHOR)
  if (at === -1) throw new Error('tool-bash row anchor not found in the inherited render')
  if (text.indexOf(BASH_ROW_ANCHOR, at + 1) !== -1) throw new Error('tool-bash row anchor appears more than once')
  const appended = [
    '          - id: tool-python',
    "            name: 'dsh-tool-python'",
    ...PYTHON_GUARD_LINES,
  ].join('\n')
  const cut = at + BASH_ROW_ANCHOR.length
  const patched = text.slice(0, cut) + '\n' + appended + text.slice(cut)
  // Fold back: removing exactly the insertion must recover the input byte for byte.
  if (patched.replace('\n' + appended, '') !== text) {
    throw new Error('python row addition touched bytes outside the appended row')
  }
  return patched
}

/** The `tool-bash` row the python row is inserted after. */
const PYTHON_ROW_MARK = '          - id: tool-python'

const BASH_ROW_ANCHOR = [
  '          - id: tool-bash',
  "            name: '@deepseek-ai/dsh-tool-bash'",
].join('\n')

export function render(args) {
  return annotateHeader(renamePreset(appendMethodologyRow(appendPythonRow(gateZcodeRows(renderTeam(args))))))
}

/**
 * Copy the authored methodology prose over the shipped copy.
 *
 * The generator reads {@link METHODOLOGY_FILE}, so the copy has to be refreshed before
 * rendering; otherwise an edit to the authored file reaches one bundle and is silently
 * missed here.
 * @returns the number of bytes written.
 * @throws when the authored file is missing or empty.
 */
export function syncMethodology() {
  const prose = readFileSync(METHODOLOGY_SOURCE, 'utf8')
  if (prose.trim().length === 0) throw new Error('the authored methodology file is empty: ' + METHODOLOGY_SOURCE)
  writeFileSync(METHODOLOGY_FILE, prose)
  return Buffer.byteLength(prose)
}

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(import.meta.filename)
if (isMain) {
  const bytes = syncMethodology()
  const { repo, file } = standardSource()
  const sourceText = readFileSync(file, 'utf8')
  const args = { plugins: standardPlugins(sourceText), persona: composePersona(readFileSync(PERSONA_FILE, 'utf8'), readFileSync(TEAM_DELEGATION_FILE, 'utf8')), sourceText, sourceFile: file, repo }
  const out = render(args)
  writeFileSync(PRESET_PATH, out)
  if (render(args) !== out) process.stdout.write('WARNING: generator is not byte-idempotent\n')
  process.stdout.write('synced text/methodology.md (' + bytes + ' bytes) and wrote cordis.patch.yml (' + out.length + ' chars) from ' + file + '\n')
}
