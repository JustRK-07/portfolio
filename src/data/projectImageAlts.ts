// Alt text for project screenshots, shared by the project cards and the
// case-study pages. Keys are `<slug without its NN- prefix>/<index in images>`,
// so update them when a project's `images` list is reordered.
const alts: Record<string, string> = {
  // ADV — DWG clash detection
  'adv-cad-validation/0': 'CAD drawing of test1 (Sheet 0001) with multiple hard-clash markers highlighted across structural members',
  'adv-cad-validation/1': 'Hard-clash detail popover showing two polygon intersections and traceability IDs',
  'adv-cad-validation/2': 'Overlay mode blending the mechanical layer over structural members with annotation tools',
  'adv-cad-validation/3': 'Zoomed-in structural view with hard-clash markers concentrated at a central node',

  // IntelliCredit — credit appraisal
  'intellicredit/0': 'Live appraisal of a fictional company: seven agents finished, score 62.6, conditional, with the loan size that would get it approved',
  'intellicredit/1': 'Live appraisal of a second fictional company, rejected at 0.9 for circular payments, over-claimed tax credit and low debt cover',
  'intellicredit/2': 'Five Cs scores, tax credit by month, and the evidence table linking each figure to its formula and source fields',

  // OS-Devin — eval harness
  'os-devin-eval-harness/0': 'Terminal output: five scripted control agents across four configurations, with 360 of 360 runs scored as required',
  'os-devin-eval-harness/1': 'Record of a run where the agent claimed success after editing the tests, and the scorer rejected it',
  'os-devin-eval-harness/2': 'Terminal output of the task check, with all 18 benchmark tasks valid',

  // Foretell Vista — federated forecasting
  'foretell-vista/0': 'Foretell forecast page: 5.45 million sales records, and forecasts plotted against what one store sold',
  'foretell-vista/1': 'Replenishment agents page comparing supply cost with orders and with bids across five supply situations',
  'foretell-vista/2': 'Cause and effect page: food-stamp days raise food sales by 12.2%, with almost no effect on other products',

  // Rail Yard — yard scheduling
  'rail-yard-slot-and-conflict-manager/0': 'PostgreSQL refusing a second train on track T02 because its time window overlaps an existing reservation',
  'rail-yard-slot-and-conflict-manager/1': 'API documentation listing the train, track and yard endpoints',
  'rail-yard-slot-and-conflict-manager/2': 'The dispatcher interface, with the yard occupancy screen marked as planned',

  // AfterMath — SRE agent
  'aftermath-sre-agent/0': 'AfterMath demo: a degraded payments service with a 91% confidence hypothesis and the log lines behind it',
  'aftermath-sre-agent/1': 'AfterMath demo: why a past incident matched, the patterns in memory, and buttons to record whether the fix worked',

  'aftermath-sre-agent/2': 'AfterMath demo: past incidents recalled from memory and ranked by similarity, with the best match marked and a failed fix flagged as weakening',

  // SAR-AI — AML compliance
  'sar-ai-compliance/0': 'Transaction graph for a sample alert, with the subject account in blue, high-risk locations in red and the detected patterns listed',
  'sar-ai-compliance/1': 'Compliance dashboard with alert counts and the highest-risk sample alerts',
  'sar-ai-compliance/2': 'Alert queue listing sample customers with scenario, risk score, amount and status',

  // SignHear — voice-to-sign
  'signhear/0': 'The app, named SignBridge on screen, showing the text "Hello world" beside sample SignWriting symbols',
  'signhear/1': 'Meeting mode, with panels for you, the other participant, the transcription and the signs',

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
