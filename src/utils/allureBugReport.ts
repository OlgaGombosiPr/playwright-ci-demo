// Step-aware bug reporting for Allure.
// Runs the test as a list of named steps and, on failure, builds a bug report that
// only goes as far as the step that actually failed — noting whether that failure
// blocked the remaining steps or not.
import { Page, TestInfo } from '@playwright/test'
import * as allure from 'allure-js-commons'
import * as fs from 'fs'
import * as path from 'path'

// One row of an expected vs actual comparison (used for the column checks)
export interface FieldComparison {
  field: string
  expected: string
  actual: string
  passed: boolean
}

// What a step's action may hand back. Return column comparisons for steps that
// check several fields; return nothing for plain action steps.
export type StepOutput = void | { comparisons?: FieldComparison[] }

// A single step in the test
export interface StepDef {
  name: string                       // plain-English step shown in the report
  action: () => Promise<StepOutput>  // the work the step does
  expected?: string                  // shown if this step fails by throwing (a blocker)
  actualOnFail?: string              // shown if this step fails by throwing (a blocker)
}

// The recorded outcome of a step
export interface StepResult {
  name: string
  status: 'passed' | 'failed' | 'blocked'
  blocker: boolean
  expected?: string
  actual?: string
  comparisons?: FieldComparison[]
}

// Run the steps in order, each wrapped as an Allure step.
//  - If a step THROWS (a hard failure, e.g. the dialog never closes) it is recorded as a
//    BLOCKING failure, the remaining steps are marked "blocked" (not run), and the error is
//    re-thrown so the test fails.
//  - If a step returns column comparisons that don't all match, it is recorded as a
//    NON-blocking failure and the run carries on (the soft assertions inside still fail the test).
// When any step failed, the bug report is built here — inside the TEST BODY — so it appears
// as its own "Bug Report" section under the failed test, not buried inside the green afterEach
// hook. The results are also stashed on testInfo as a fallback for tests that don't use runSteps.
export async function runSteps(testInfo: TestInfo, page: Page, steps: StepDef[]): Promise<void> {
  const results: StepResult[] = []
  let blockerError: unknown = null

  for (const def of steps) {
    if (blockerError) {
      // A previous step blocked this one — record it as not run
      results.push({ name: def.name, status: 'blocked', blocker: false })
      continue
    }

    try {
      const out = await allure.step(def.name, async () => await def.action())
      const comparisons = out && 'comparisons' in out ? out.comparisons : undefined
      const hasMismatch = !!comparisons && comparisons.some(c => !c.passed)
      results.push({
        name: def.name,
        status: hasMismatch ? 'failed' : 'passed',
        blocker: false,
        comparisons,
      })
    } catch (e) {
      results.push({
        name: def.name,
        status: 'failed',
        blocker: true,
        expected: def.expected ?? 'This step should pass',
        actual: def.actualOnFail ?? (e as Error).message,
      })
      blockerError = e
    }
  }

  ;(testInfo as any).bugReportResults = results

  // Build the report here in the test body so it lands as its own section under the test
  if (results.some(r => r.status === 'failed')) {
    await allure.step('🐞 Bug Report (test failed — see details)', async () => {
      await buildAndAttachReport(results, page, testInfo)
    })
    ;(testInfo as any).bugReportAttached = true
  }

  if (blockerError) throw blockerError
}

// Fallback for tests that DON'T use runSteps: build the report in afterEach if the test
// failed and runSteps hasn't already attached one.
export async function attachBugReportOnFailure(testInfo: TestInfo, page: Page) {
  if (testInfo.status === testInfo.expectedStatus) return
  if ((testInfo as any).bugReportAttached) return

  const results: StepResult[] = (testInfo as any).bugReportResults ?? []
  const fallbackError = testInfo.errors.map(e => (e.message ?? '').split('\n')[0].trim()).filter(Boolean).join(' ')
  await buildAndAttachReport(results, page, testInfo, fallbackError)
}

// Build the HTML bug report from the step results and attach it (plus a screenshot).
// Only the steps that actually ran are listed; the report stops at the failure.
// fallbackError is used only when no step failure was recorded (the afterEach fallback path).
async function buildAndAttachReport(results: StepResult[], page: Page, testInfo: TestInfo, fallbackError: string = '') {
  const executed = results.filter(r => r.status !== 'blocked')
  const blocked = results.filter(r => r.status === 'blocked')
  const failures = results.filter(r => r.status === 'failed')
  const blocker = failures.find(f => f.blocker)

  // Escape user-supplied text so it renders safely inside the HTML report
  const esc = (s: string) => (s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

  // Steps to be reproduced — a numbered list, with the failed step highlighted
  const stepsHtml = executed.length
    ? '<ol style="margin:0;padding-left:20px;">' + executed.map(r =>
        `<li${r.status === 'failed' ? ' style="color:#c0392b;font-weight:bold;"' : ''}>` +
        `${esc(r.name)}${r.status === 'failed' ? ' &larr; FAILED HERE' : ''}</li>`
      ).join('') + '</ol>'
    : '<p><em>The test failed during setup, before any steps ran.</em></p>'

  // Short summary of why it failed
  let summary: string
  if (blocker) {
    summary = `The test failed at step "${esc(blocker.name)}" and could not continue. ${esc(blocker.actual ?? '')}`
  } else if (failures.length) {
    summary = `The test ran every step but ${failures.length} check(s) failed: ${esc(failures.map(f => f.name).join(', '))}. ` +
      `This did not block the remaining steps — they still ran.`
  } else {
    summary = esc(fallbackError) || 'The test failed.'
  }

  // Expected vs actual — a real table per failed step, rows colour-coded by pass/fail
  const blocks: string[] = []
  for (const f of failures) {
    if (f.comparisons && f.comparisons.length) {
      const rows = f.comparisons.map(c =>
        `<tr style="background:${c.passed ? '#eafaf0' : '#fdecea'};">` +
        `<td style="padding:6px 10px;border:1px solid #ccc;">${esc(c.field)}</td>` +
        `<td style="padding:6px 10px;border:1px solid #ccc;">${esc(c.expected)}</td>` +
        `<td style="padding:6px 10px;border:1px solid #ccc;">${esc(c.actual)}</td>` +
        `<td style="padding:6px 10px;border:1px solid #ccc;font-weight:bold;color:${c.passed ? '#1e8449' : '#c0392b'};">` +
        `${c.passed ? 'PASS' : 'FAIL'}</td></tr>`
      ).join('')
      const table = '<table style="border-collapse:collapse;margin-top:6px;">' +
        '<thead><tr style="background:#f0f0f0;">' +
        ['Field', 'Expected', 'Actual', 'Result'].map(h =>
          `<th style="padding:6px 10px;border:1px solid #ccc;text-align:left;">${h}</th>`).join('') +
        '</tr></thead><tbody>' + rows + '</tbody></table>'
      blocks.push(`<p><strong>${esc(f.name)}</strong></p>${table}`)
    } else {
      blocks.push(`<p><strong>${esc(f.name)}</strong></p>` +
        `<ul style="margin:0;padding-left:20px;"><li>Expected: ${esc(f.expected ?? '')}</li>` +
        `<li>Actual: ${esc(f.actual ?? '')}</li></ul>`)
    }
  }
  const evaHtml = blocks.length ? blocks.join('') : '<p><em>No specific comparison captured — see the screenshot below.</em></p>'

  // Note about whether the failure blocked later steps
  let blockHtml = ''
  if (blocker && blocked.length) {
    blockHtml = '<h2>Steps not run (blocked by the failure above)</h2><ul style="margin:0;padding-left:20px;">' +
      blocked.map(b => `<li>${esc(b.name)}</li>`).join('') + '</ul>'
  } else if (!blocker && failures.length) {
    blockHtml = '<h2>Blocker?</h2><p>No — the failure(s) above did not stop the test. All remaining steps still ran.</p>'
  }

  const body = [
    '<h1 style="margin:0 0 12px;">Bug Report</h1>',
    '<h2>Steps to reproduce</h2>',
    stepsHtml,
    '<h2>Summary</h2>',
    `<p>${summary}</p>`,
    '<h2>Expected vs Actual result</h2>',
    evaHtml,
    blockHtml,
  ].join('')

  // Take the screenshot once — embed it in the standalone file AND attach it to Allure
  let png: Buffer | null = null
  try {
    png = await page.screenshot({ fullPage: true })
  } catch {
    // Page may already be closed — carry on without a screenshot
  }

  const screenshotHtml = png
    ? '<h2>Actual result screenshot</h2>' +
      `<img alt="Actual result" style="max-width:100%;border:1px solid #ccc;" src="data:image/png;base64,${png.toString('base64')}">`
    : ''

  // Self-contained HTML — the screenshot is embedded as a data URI, so the file works
  // on its own with no external assets. Used both for the Allure attachment and for the
  // standalone file written to bug-reports/.
  const htmlDoc =
    '<!doctype html><html><head><meta charset="utf-8">' +
    '<style>body{font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#222;margin:16px;}' +
    'h1{font-size:20px;}h2{font-size:15px;margin:18px 0 6px;border-bottom:1px solid #eee;padding-bottom:4px;}' +
    'table{border-collapse:collapse;}th,td{text-align:left;}</style></head><body>' +
    body + screenshotHtml + '</body></html>'

  // The Allure "Description" box strips raw HTML, so attach the report as a text/html
  // attachment — Allure renders that fully in an iframe (colours, table, numbering).
  await allure.attachment('Bug Report', Buffer.from(htmlDoc, 'utf-8'), 'text/html')
  if (png) await allure.attachment('Actual result screenshot', png, 'image/png')

  // Short plain-text description so the failure reason is visible inline too
  await allure.description(
    `${summary}\n\n(Open the "Bug Report" attachment below for the full numbered steps and the expected-vs-actual table.)`
  )

  // Write a self-contained standalone HTML file to bug-reports/ so it can be opened,
  // downloaded and attached anywhere (e.g. the SharePoint bug log) — and to sidestep
  // Allure's broken fullscreen route for HTML attachments.
  try {
    const dir = path.resolve(process.cwd(), 'bug-reports')
    fs.mkdirSync(dir, { recursive: true })
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`
    const safeTitle = testInfo.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 80)
    const file = path.join(dir, `${safeTitle}_${stamp}.html`)
    fs.writeFileSync(file, htmlDoc, 'utf-8')
    console.log(`[bugReport] Standalone bug report written: ${file}`)
  } catch (e) {
    console.log(`[bugReport] Could not write standalone bug report: ${(e as Error).message}`)
  }
}
