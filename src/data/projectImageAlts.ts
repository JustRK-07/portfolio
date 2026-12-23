// Alt text for project screenshots, shared by the project cards and the
// case-study pages. Keys are `<slug without its NN- prefix>/<index in images>`,
// so update them when a project's `images` list is reordered.
const alts: Record<string, string> = {
  // ADV — DWG clash detection
  'adv-cad-validation/0': 'CAD drawing of test1 (Sheet 0001) with multiple hard-clash markers highlighted across structural members',
  'adv-cad-validation/1': 'Hard-clash detail popover showing two polygon intersections and traceability IDs',
  'adv-cad-validation/2': 'Overlay mode blending the mechanical layer over structural members with annotation tools',
  'adv-cad-validation/3': 'Zoomed-in structural view with hard-clash markers concentrated at a central node',
  'adv-cad-validation/4': 'Annotation mode marking a hard-clash region with a callout dimension',

  // IntelliCredit — credit appraisal
  'intellicredit/0': 'Credit appraisal memo for Tata Steel: score 743, BBB+ risk, 7-agent LangGraph workflow',
  'intellicredit/1': 'Decline card explaining the ITC mismatch and the counterfactual path to approval, with each action scored and timed',
  'intellicredit/2': 'GSTR-2A vs GSTR-3B reconciliation matrix by supplier and quarter, with a match heatmap and the mismatched suppliers highlighted',

  // OS-Devin — eval harness
  'os-devin-eval-harness/0': '18×3 evaluation matrix showing pass-rate per task across gpt-4o, Claude Opus, and Gemini 1.5',
  'os-devin-eval-harness/1': 'Component ablation matrix showing self-heal adds +18 points, AST guard +12, sandbox −9',
  'os-devin-eval-harness/2': 'Agent trace timeline: planner, code, reviewer, debugger iterations over a 42-second run',

  // Foretell Vista — federated forecasting
  'foretell-vista/0': '7-day demand forecast chart for SKU-5821 with a promo flag mid-week and confidence band',
  'foretell-vista/1': 'Federated training console: per-silo local loss curves at round 42 of 60, with the sigma band and the bytes transferred',
  'foretell-vista/2': 'Replenishment training curve against the baseline policy, with the top-10 SKU reorder queue and their confidence',

  // Rail Yard — yard scheduling
  'rail-yard-slot-and-conflict-manager/0': '24-hour yard schedule showing colour-coded train assignments across six tracks',
  'rail-yard-slot-and-conflict-manager/1': 'A reservation the database refused, showing the overlapping window on the track and why the write was rejected',
  'rail-yard-slot-and-conflict-manager/2': 'New reservation form with the setup and clearance buffers, the database pre-checks and the effective occupancy window',

  // AfterMath — SRE agent
  'aftermath-sre-agent/0': 'Incident diagnosis across the four DARC stages, with the evidence-cited recommendation and the computed confidence',
  'aftermath-sre-agent/1': 'Memory bank browser listing past incidents with their outcomes, freshness and the confidence each one carries',

  'aftermath-sre-agent/2': 'AfterMath demo: past incidents recalled from memory and ranked by similarity, with the best match marked and a failed fix flagged as weakening',

  // SAR-AI — AML compliance
  'sar-ai-compliance/0': 'Transaction graph with the subject account in blue, high-risk jurisdictions in red, and edges weighted by amount',
  'sar-ai-compliance/1': 'SAR narrative with evidence-backed sentences highlighted, speculative claims flagged, and the agent trace alongside',
  'sar-ai-compliance/2': 'Case analytics dashboard listing recent cases with risk scores and approval status, beside the refusal log',

  // SignHear — voice-to-sign
  'signhear/0': 'Live translation window: audio waveform, running transcript with per-utterance latency, and a Sutton SignWriting stick figure',
  'signhear/1': '5-stage offline pipeline diagram with the per-stage latency budget and the offline guarantees',
  'signhear/2': 'Settings panel showing three active ASR languages and dictionary coverage',

  // NHAI Netra — mobile field verification
  'nhai-netra/0': 'NHAI field operations check-in screen with the biometric pipeline, 94% average trust, 28 successes and the offline ledger notice',
  'nhai-netra/1': 'Tamper-evident SHA-256 ledger history showing four check-ins with trust scores 91–95 and their chain links',
  'nhai-netra/2': 'Cloud synchronization screen confirming 4 records synced successfully',
  'nhai-netra/3': 'Alternate check-in screen with status bar and same biometric pipeline',

  // Bekaert AGV — chassis and telemetry
  'bekaert-agv/0': 'AGV chassis monitor showing per-motor driver, PWM, direction and encoder counts',

  // Innovelty AI — novelty assessment
  'innovelty-ai/0': 'The novelty checker: the six-step pipeline from an idea to a filing decision',
};

export const projectImageAlt = (slug: string, index: number, title: string): string =>
  alts[`${slug.replace(/^\d+-/, '')}/${index}`] ?? `${title} screenshot ${index + 1}`;
