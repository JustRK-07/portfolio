// What search results and shared links show. Google cuts titles near 60 characters
// (each gets " · Rushabh Kalme" added) and descriptions near 155.
export const projectSeo: Record<string, { title: string; description: string }> = {
  '01-adv-cad-validation': {
    title: 'ADV: AI CAD Drawing Validation',
    description: 'ADV checks structural CAD drawings against mechanical ones with eight geometric rules and an LLM pass. An industry project with ISGEC Heavy Engineering.',
  },
  '02-intellicredit': {
    title: 'IntelliCredit: Multi-Agent Credit Appraisal',
    description: 'Seven agents read a corporate loan application, cross-check its documents, score it and write the credit memo, with evidence behind every figure.',
  },
  '03-os-devin-eval-harness': {
    title: 'OS-Devin: Benchmark for AI Coding Agents',
    description: 'An evaluation harness for AI coding agents: 18 Python tasks, hidden tests and five configurations, with the scorer itself tested first.',
  },
  '04-foretell-vista': {
    title: 'Foretell: Retail Demand Forecasting',
    description: 'Retail demand forecasting and restocking agents, tested on 5.5 million real Walmart sales records: 300 products in 10 stores, 2011 to 2016.',
  },
  '05-rail-yard-slot-and-conflict-manager': {
    title: 'Rail Yard Slot & Conflict Manager',
    description: 'Rail yard scheduling with Spring Boot, Angular and PostgreSQL, where the database itself refuses to book two trains onto one track at once.',
  },
  '06-aftermath-sre-agent': {
    title: 'AfterMath: SRE Incident Agent with Memory',
    description: 'An on-call SRE agent that recalls similar past incidents, suggests fixes with evidence, and warns against fixes that have failed before.',
  },
  '07-sar-ai-compliance': {
    title: 'SAR-AI: Anti-Money-Laundering Reports',
    description: 'Five agents draft Suspicious Activity Reports for anti-money-laundering teams, then check every sentence against the database for human review.',
  },
  '08-signhear': {
    title: 'SignHear: Speech to Sign Language App',
    description: 'A desktop app that turns spoken English into SignWriting and reads fingerspelling from a camera back into speech, mostly on the device.',
  },
  '09-nhai-netra': {
    title: 'NHAI Netra: Offline Face Attendance',
    description: 'An offline face-recognition attendance app for highway crews, with liveness checks on the phone and a tamper-evident record that syncs later.',
  },
  '10-bekaert-agv': {
    title: 'Bekaert AGV: Line-Following Robot',
    description: 'A 90 kg line-following AGV built by a student team with Bekaert: motor and battery sizing, wheel-speed control and a live operator dashboard.',
  },
  '11-innovelty-ai': {
    title: 'Innovelty AI: Patent Novelty Checker',
    description: 'Published at IEEE I2ITCON 2026: a system that scores how new an invention is against patents and research papers, and explains the score.',
  },
};
