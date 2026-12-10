// LogLens AI documentation data. Source of truth: the brief's command list + the public README.
// RULE: invent nothing. Unknown usage/flags/output are marked as GAP strings and rendered as visible gaps.
export const VERSION = 'v0.13.0';
const GAP = (s) => '[GAP · ' + s + ']';

// ---------- Pipeline (corridor) ----------
export const STAGES = [
  { id: 'sources', name: 'Sources', what: 'Lines arrive from files, URLs and live commands. Apex adds OTLP in through lensd pipe.', dataIn: 'Raw bytes from a file, stream or command', dataOut: 'Individual log lines' },
  { id: 'parse', name: 'Parse', what: 'A streaming parser auto-detects the format — Apache, Linux, Mac, HDFS, Spark, Zookeeper, OpenStack, Thunderbird, BGL, HealthApp and generic.', dataIn: 'One raw line', dataOut: 'Timestamp, level, component, message' },
  { id: 'templates', name: 'Templates', what: 'Each message is reduced to its template: the fixed shape with variables masked. Volume statistics are kept per template.', dataIn: 'Message text', dataOut: 'Template + extracted variables' },
  { id: 'detection', name: 'Detection', what: 'An ensemble score blends severity prior, template rarity, embedding distance, chronic-pattern damping and a global-rarity bonus. fast and turbo use TF-IDF; deep uses transformer embeddings on unique templates.', dataIn: 'Templates and their statistics', dataOut: 'Scored anomalies with reasons' },
  { id: 'judgment', name: 'Judgment', sub: 'investigation & root cause', what: 'Every anomaly carries a plain-language reason. Optional --rca and ask add an LLM narrative from grouped anomaly summaries only (bring your own key).', dataIn: 'Scored anomalies', dataOut: 'Reasons, hypotheses, optional narrative' },
  { id: 'incident', name: 'Incident', what: 'Repeated anomalies collapse into incident families with a ×N count. Output goes to the terminal, JSON or a self-contained offline HTML report.', dataIn: 'Anomalies with reasons', dataOut: 'Incident families, reports' },
  { id: 'store', name: 'Store', apex: true, what: 'Apex keeps the complete record: lines go to a per-tenant write-ahead log, seal into immutable segments, are indexed, compressed and encrypted per tenant.', dataIn: 'Every line, per tenant and project', dataOut: 'Sealed, encrypted, indexed segments' },
  { id: 'forward', name: 'Forward', apex: true, what: 'Deliver what matters: Slack, Teams or email alerts via loglens.init today; Apex adds OTLP out (lensd pipe) to send your existing vendor less.', dataIn: 'Incidents and selected lines', dataOut: 'Alerts, OTLP, reports' },
];

// ---------- Flags ----------
// stages: which pipeline stations the flag changes (drives the 3D highlight). lanes: lights parallel lanes.
export const FLAGS = {
  'loglens:--source': { name: '--source', value: 'app.log', desc: 'The log file to analyse.', stages: ['sources'] },
  'loglens:--turbo': { name: '--turbo', desc: 'Parallel engine: byte-range scanning across CPU cores plus template de-duplication. Same accuracy as fast mode, higher throughput.', stages: ['parse', 'templates', 'detection'], lanes: true },
  'loglens:--deep': { name: '--deep', desc: 'Semantic detection with transformer embeddings, run on unique templates. Needs pip install "loglensai[deep]" or the :deep image.', stages: ['detection'] },
  'loglens:--rca': { name: '--rca', desc: 'AI root-cause narrative. Bring your own key (OpenAI, Azure or Groq). Only grouped anomaly summaries are sent to the model — never the full log.', stages: ['judgment'], ai: true },
  'loglens:--html': { name: '--html', value: 'report.html', desc: 'Write a self-contained, fully offline HTML report: severity and per-service breakdown, score distribution, and the RCA narrative when present.', stages: ['incident'] },
  'loglens:--format': { name: '--format', value: 'bgl', desc: 'Name the log format instead of auto-detecting it, e.g. bgl.', stages: ['parse'] },
  'loglens:--limit': { name: '--limit', value: 'N', desc: GAP('which loglens commands accept --limit, and its exact meaning'), stages: ['sources'] },
  'loglens:--min-f1': { name: '--min-f1', value: '0.90', desc: 'CI gate: the benchmark fails when F1 falls below this value.', stages: ['judgment'] },
  'loglens:--supervised': { name: '--supervised', desc: GAP('exact behaviour of supervised benchmarking'), stages: ['detection'] },
  'loglens:--json': { name: '--json', desc: 'Machine-readable JSON output (for version: version, commit and build date).', stages: ['incident'] },

  'lensd:--source': { name: '--source', value: 'app.log', desc: 'Input file. For watch, "-" reads standard input.', stages: ['sources'] },
  'lensd:--format': { name: '--format', value: 'json', desc: 'Output format, e.g. json.', stages: ['incident'] },
  'lensd:--limit': { name: '--limit', value: 'N', desc: 'Stop after N records.', stages: ['sources'] },
  'lensd:--window': { name: '--window', value: '3s', desc: 'Detection window for live watching.', stages: ['detection'] },
  'lensd:--from-start': { name: '--from-start', desc: 'Read the source from the beginning instead of the end.', stages: ['sources'] },
  'lensd:--lanes': { name: '--lanes', value: 'N', desc: 'Number of parallel lanes to compare against a single-core run.', stages: ['parse', 'templates', 'detection'], lanes: true },
  'lensd:--templates': { name: '--templates', desc: 'Print unique templates only, with exact de-duplication.', stages: ['templates'] },
  'lensd:--out': { name: '--out', value: 'baseline.json', desc: 'Where to write the baseline.', stages: ['detection'] },
  'lensd:--keywords': { name: '--keywords', value: 'FATAL,FAILURE', desc: 'Keywords to treat as significant when building the baseline.', stages: ['detection'] },
  'lensd:--data-dir': { name: '--data-dir', value: './lensd-data', desc: 'The store\'s data directory.', stages: ['store'] },
  'lensd:--tenant': { name: '--tenant', value: 'acme', desc: 'Tenant ID — the isolation unit with its own folder, index and encryption key.', stages: ['store'] },
  'lensd:--project': { name: '--project', value: 'checkout', desc: 'Project ID within the tenant. Repeatable where shown with "...".', stages: ['store'] },
  'lensd:--source-name': { name: '--source', value: 'api.log', desc: 'Name recorded for the appended source.', stages: ['sources', 'store'] },
  'lensd:--source-glob': { name: '--source', value: '"api*"', desc: 'Filter by source name glob. Repeatable.', stages: ['store'] },
  'lensd:--complete': { name: '--complete', desc: GAP('exact semantics of --complete on append'), stages: ['store'] },
  'lensd:--json': { name: '--json', desc: 'Machine-readable JSON output.', stages: ['incident'] },
  'lensd:--from': { name: '--from', value: 'SEQ', desc: 'Start from this sequence number.', stages: ['store'] },
  'lensd:--meta': { name: '--meta', desc: 'Include record metadata.', stages: ['store'] },
  'lensd:--confirm': { name: '--confirm', value: 'acme', desc: 'Must repeat the tenant ID. A deliberate second key-turn before cryptographic erase.', stages: ['store'] },
  'lensd:--gap': { name: '--gap', value: 'N', desc: 'Gap parameter for comparing rejections with labels.', stages: ['judgment'] },
  'lensd:--grouping': { name: '--grouping', value: 'strict', choices: ['legacy', 'strict'], desc: 'Template grouping rule: legacy or strict.', stages: ['templates'] },
  'lensd:--level': { name: '--level', value: 'fine', choices: ['fine', 'coarse'], desc: 'Comparison granularity: fine or coarse.', stages: ['templates'] },
};

// ---------- Commands ----------
// group: analysis | monitoring | benchmarking | storage | diagnostics | incidents
// arg: positional placeholder. req: flags always included. flags: optional flags. store: part of the store visualiser it acts on.
const L = (sub, group, summary, o = {}) => ({ engine: 'loglens', sub, group, summary, status: 'live', ...o });
const A = (sub, group, summary, o = {}) => ({ engine: 'lensd', sub, group, summary, status: 'preview', ...o });

export const COMMANDS = [
  L('analyze', 'analysis', 'Analyse a log file: the format is auto-detected, anomalies are scored and explained, and repeats are grouped into incidents.', {
    arg: 'app.log', flags: ['loglens:--source', 'loglens:--turbo', 'loglens:--deep', 'loglens:--rca', 'loglens:--html'], stages: ['sources', 'parse', 'templates', 'detection', 'judgment', 'incident'],
    examples: ['loglens analyze app.log', 'loglens analyze --source app.log', 'loglens analyze --source app.log --turbo', 'loglens analyze --source app.log --deep', 'loglens analyze --source app.log --turbo --rca --html report.html'],
    body: ['Three engines share one unified score. fast is a from-scratch statistical engine (TF-IDF template embeddings, weighted density clustering, severity, rarity and chronic scoring — no ML libraries in the core). turbo gives the same accuracy at higher throughput through parallel byte-range scanning and template de-duplication. deep uses transformer embeddings that understand what a line means, run on unique templates for speed.', 'Repeated anomalies collapse into one incident family with a ×N count, and every flag ships with a plain-language reason rather than a bare score.'] }),
  L('analyze-multi', 'analysis', 'Analyse multiple sources together.', { gaps: ['usage and flags for analyze-multi'] }),
  L('watch', 'monitoring', 'Live monitoring of a streaming command: prints only the problems, as they happen.', {
    arg: '"docker logs -f my-api"', flags: ['loglens:--rca'], stages: ['sources', 'detection', 'incident', 'forward'],
    examples: ['loglens watch "docker logs -f my-api"', 'loglens watch "Get-Content app.log -Wait"'],
    body: ['Point it at docker logs -f, kubectl logs -f or journalctl -f. CRITICAL and FATAL lines surface immediately. Ctrl-C prints a summary — optionally with an AI root-cause narrative (--rca) and an HTML dashboard.'] }),
  L('ask', 'analysis', 'Ask a natural-language question about a source and get an answer grounded in the detected anomalies.', {
    arg: '"why did the payment service start timing out?"', flags: ['loglens:--source'], req: ['loglens:--source'], stages: ['judgment'],
    examples: ['loglens ask "why did the payment service start timing out?" --source app.log'],
    body: ['ask uses a language model you supply the key for (OpenAI, Azure or Groq). Only grouped anomaly summaries are sent — never the full log.'] }),
  L('explain', 'analysis', 'Explain a detected incident.', { stages: ['judgment'], gaps: ['usage, arguments and flags for explain'] }),
  L('explore', 'analysis', 'Explore templates and patterns interactively.', { stages: ['templates'], gaps: ['usage and flags for explore'] }),
  L('train', 'analysis', 'Build baselines for an environment.', { stages: ['detection'], gaps: ['usage, inputs and flags for train'] }),
  L('benchmark', 'benchmarking', 'Evaluate detection against a labelled dataset: precision, recall and F1, with a CI gate.', {
    arg: 'labeled.log', flags: ['loglens:--min-f1', 'loglens:--format', 'loglens:--supervised'], stages: ['parse', 'detection', 'judgment'],
    examples: ['loglens benchmark labeled.log --min-f1 0.90', 'loglens benchmark path/to/BGL.log --format bgl --supervised'],
    body: ['Reports precision, recall and F1 on labelled data and supports grid search. --min-f1 turns it into a CI gate.'] }),
  L('bench', 'benchmarking', 'Quick performance benchmark: lines per second, time to insight and peak memory across modes.', { stages: ['parse', 'detection'], gaps: ['usage and flags for bench'] }),
  L('bench-suite', 'benchmarking', 'Run the full benchmark suite.', { gaps: ['usage and flags for bench-suite'] }),
  L('bench-fetch', 'benchmarking', 'Fetch public benchmark datasets.', { stages: ['sources'], gaps: ['usage, dataset names and flags for bench-fetch'] }),
  L('bench-routineness', 'benchmarking', 'Routineness benchmark.', { gaps: ['what routineness measures, usage and flags'] }),
  L('version', 'diagnostics', 'Print the installed version.', { flags: ['loglens:--json'], examples: ['loglens version', 'loglens version --json'], body: ['--json prints the version, commit and build date.'] }),
  L('help', 'diagnostics', 'Show command help.', { examples: ['loglens help'], gaps: ['per-command help syntax'] }),

  A('version', 'diagnostics', 'Print the lensd version.', { examples: ['lensd version'] }),
  A('analyze', 'analysis', 'Analyse a file with the Apex engine.', { req: ['lensd:--source'], flags: ['lensd:--source', 'lensd:--format', 'lensd:--limit'], stages: ['sources', 'parse', 'templates', 'detection', 'incident'] }),
  A('watch', 'monitoring', 'Watch a file or standard input live.', { req: ['lensd:--source'], flags: ['lensd:--source', 'lensd:--window', 'lensd:--from-start'], stages: ['sources', 'detection', 'incident'] }),
  A('run', 'analysis', 'Process a file across parallel lanes.', { arg: 'app.log', stages: ['parse', 'templates', 'detection'], lanes: true, gaps: ['flags accepted by run'] }),
  A('replay', 'analysis', 'Replay a file in epochs and emit a digest for each epoch.', { arg: 'app.log', stages: ['sources', 'detection', 'incident'], gaps: ['flags accepted by replay'] }),
  A('verify', 'diagnostics', 'Prove that a 1-core run and an N-core run produce the same hash. Determinism you can check yourself.', { arg: 'app.log', flags: ['lensd:--lanes'], stages: ['parse', 'templates', 'detection', 'incident'], lanes: true,
    body: ['Detection in LogLens AI is deterministic: the same logs always give the same result. verify makes that claim testable on your own data — run it on one core and on N lanes and compare the hashes.'] }),
  A('pipe', 'monitoring', 'OTLP in, OTLP out.', { stages: ['sources', 'forward'], gaps: ['pipe configuration and flags'] }),
  A('mask', 'analysis', 'Show the template each line masks to.', { arg: 'app.log', flags: ['lensd:--templates'], stages: ['templates'], examples: ['lensd mask app.log', 'lensd mask --templates app.log'], body: ['With --templates, print unique templates only, with exact de-duplication.'] }),
  A('templates', 'analysis', 'Group lines and show their templates.', { arg: 'app.log', stages: ['templates'] }),
  A('rate', 'analysis', 'Find templates that are firing abnormally.', { arg: 'app.log', stages: ['templates', 'detection'] }),
  A('baseline', 'analysis', 'Build a baseline from a file.', { arg: 'app.log', req: ['lensd:--out'], flags: ['lensd:--out', 'lensd:--keywords'], stages: ['detection'] }),

  A('store init', 'storage', 'Create a store data directory, optionally with tenants and their projects.', { req: ['lensd:--data-dir'], flags: ['lensd:--data-dir', 'lensd:--tenant', 'lensd:--project'], repeat: ['lensd:--project'], stages: ['store'], store: 'tree' }),
  A('store info', 'storage', 'Show what a data directory holds.', { req: ['lensd:--data-dir'], flags: ['lensd:--data-dir', 'lensd:--json'], stages: ['store'], store: 'all' }),
  A('store append', 'storage', 'Append lines from a file — or standard input — to a tenant\'s project. Writes go to the write-ahead log first.', { arg: 'FILE', argOptional: true, req: ['lensd:--data-dir', 'lensd:--tenant', 'lensd:--project'], flags: ['lensd:--data-dir', 'lensd:--tenant', 'lensd:--project', 'lensd:--source-name', 'lensd:--complete', 'lensd:--json'], stages: ['sources', 'store'], store: 'wal' }),
  A('store wal', 'storage', 'Inspect a tenant\'s write-ahead log.', { req: ['lensd:--data-dir', 'lensd:--tenant'], flags: ['lensd:--data-dir', 'lensd:--tenant', 'lensd:--json'], stages: ['store'], store: 'wal' }),
  A('store dump', 'storage', 'Print stored records in sequence order.', { req: ['lensd:--data-dir', 'lensd:--tenant'], flags: ['lensd:--data-dir', 'lensd:--tenant', 'lensd:--project', 'lensd:--from', 'lensd:--limit', 'lensd:--meta'], stages: ['store'], store: 'segments' }),
  A('store query', 'storage', 'Query stored records by project and source.', { req: ['lensd:--data-dir', 'lensd:--tenant'], flags: ['lensd:--data-dir', 'lensd:--tenant', 'lensd:--project', 'lensd:--source-glob'], repeat: ['lensd:--project', 'lensd:--source-glob'], stages: ['store'], store: 'index' }),
  A('store seal', 'storage', 'Seal the tenant\'s write-ahead log into an immutable segment.', { req: ['lensd:--data-dir', 'lensd:--tenant'], flags: ['lensd:--data-dir', 'lensd:--tenant', 'lensd:--json'], stages: ['store'], store: 'seal' }),
  A('store segments', 'storage', 'List sealed segments.', { req: ['lensd:--data-dir', 'lensd:--tenant'], flags: ['lensd:--data-dir', 'lensd:--tenant', 'lensd:--project', 'lensd:--json'], stages: ['store'], store: 'segments' }),
  A('store keys', 'storage', 'Show a tenant\'s encryption keys.', { req: ['lensd:--data-dir', 'lensd:--tenant'], flags: ['lensd:--data-dir', 'lensd:--tenant', 'lensd:--json'], stages: ['store'], store: 'keys' }),
  A('store rotate-key', 'storage', 'Rotate a tenant\'s encryption key.', { req: ['lensd:--data-dir', 'lensd:--tenant'], flags: ['lensd:--data-dir', 'lensd:--tenant'], stages: ['store'], store: 'keys' }),
  A('store erase', 'storage', 'Cryptographically erase a tenant. The key is destroyed, so the data is unreadable everywhere — backups included.', { req: ['lensd:--data-dir', 'lensd:--tenant', 'lensd:--confirm'], flags: ['lensd:--data-dir', 'lensd:--tenant', 'lensd:--confirm'], stages: ['store'], store: 'erase', danger: true,
    body: ['Erase does not hunt down and delete every copy of the data. It destroys the tenant\'s encryption key. Without the key, every segment — on this disk, in a snapshot, in last month\'s backup — is unreadable. --confirm must repeat the tenant ID, so the command cannot be run by accident.'] }),
  A('secrets init', 'storage', 'Initialise this instance\'s secrets.', { stages: ['store'], store: 'keys' }),
  A('secrets status', 'storage', 'Show the status of this instance\'s secrets.', { stages: ['store'], store: 'keys' }),

  A('ctoie run', 'incidents', 'Run the incident engine: a deterministic alert stream, hashed.', { stages: ['detection', 'incident'], gaps: ['ctoie run inputs and flags'] }),
  A('ctoie explain', 'incidents', 'Produce a human-readable incident report.', { stages: ['judgment', 'incident'], gaps: ['ctoie explain inputs and flags'] }),
  A('ctoie gen', 'incidents', 'Generate test data.', { stages: ['sources'], gaps: ['ctoie gen options'] }),
  A('ctoie score', 'incidents', 'Score results against labels.', { stages: ['judgment'], gaps: ['ctoie score inputs'] }),
  A('ctoie labeleval', 'incidents', 'Label-level evaluation.', { stages: ['judgment'], gaps: ['ctoie labeleval inputs'] }),
  A('ctoie blockeval', 'incidents', 'Block-level evaluation.', { stages: ['judgment'], gaps: ['ctoie blockeval inputs'] }),
  A('ctoie version', 'incidents', 'Print the incident engine version.', {}),

  A('rig', 'diagnostics', 'Compare rejections with labels.', { arg: 'file.ndjson', flags: ['lensd:--gap'], stages: ['judgment'] }),
  A('parsebench', 'diagnostics', 'Benchmark parsing against a structured CSV.', { arg: 'structured.csv', flags: ['lensd:--grouping', 'lensd:--level'], stages: ['parse', 'templates'] }),
  A('backup', 'diagnostics', 'Back up the store.', { stages: ['store'], store: 'segments', gaps: ['backup options and destination'] }),
  A('query', 'diagnostics', 'Query.', { stages: ['store'], gaps: ['what lensd query (top-level) queries, and its flags'] }),
  A('init', 'diagnostics', 'Initialise.', { gaps: ['what lensd init initialises, and its flags'] }),
  A('info', 'diagnostics', 'Show instance information.', { gaps: ['lensd info output and flags'] }),
].map((c) => ({
  ...c,
  id: c.engine + ' ' + c.sub,
  slug: c.sub.replace(/\s+/g, '-'),
  href: (c.engine === 'loglens' ? '#/docs/cli/' : '#/docs/apex/') + c.sub.replace(/\s+/g, '-'),
  flags: c.flags || [], req: c.req || [], repeat: c.repeat || [], examples: c.examples || [], body: c.body || [], gaps: (c.gaps || []).map(GAP), stages: c.stages || [],
}));

export const GROUP_NAMES = { analysis: 'Analysis', monitoring: 'Monitoring', benchmarking: 'Benchmarking', storage: 'Storage', incidents: 'Incident engine', diagnostics: 'Diagnostics' };

export const EDGES = [
  ['loglens analyze', 'loglens analyze-multi'], ['loglens analyze', 'loglens explain'], ['loglens analyze', 'loglens ask'], ['loglens analyze', 'loglens explore'],
  ['loglens analyze', 'loglens watch'], ['loglens train', 'loglens analyze'], ['loglens benchmark', 'loglens bench-fetch'], ['loglens bench', 'loglens bench-suite'],
  ['loglens benchmark', 'loglens bench-suite'], ['loglens bench-routineness', 'loglens bench-suite'], ['loglens version', 'loglens help'],
  ['lensd analyze', 'lensd run'], ['lensd run', 'lensd replay'], ['lensd run', 'lensd verify'], ['lensd mask', 'lensd templates'], ['lensd templates', 'lensd rate'], ['lensd rate', 'lensd baseline'],
  ['lensd watch', 'lensd pipe'], ['lensd store init', 'lensd store append'], ['lensd store append', 'lensd store wal'], ['lensd store wal', 'lensd store seal'],
  ['lensd store seal', 'lensd store segments'], ['lensd store segments', 'lensd store dump'], ['lensd store dump', 'lensd store query'], ['lensd store keys', 'lensd store rotate-key'],
  ['lensd store keys', 'lensd store erase'], ['lensd store init', 'lensd store info'], ['lensd secrets init', 'lensd secrets status'], ['lensd secrets init', 'lensd store init'],
  ['lensd ctoie run', 'lensd ctoie explain'], ['lensd ctoie run', 'lensd ctoie score'], ['lensd ctoie gen', 'lensd ctoie score'], ['lensd ctoie score', 'lensd ctoie labeleval'],
  ['lensd ctoie labeleval', 'lensd ctoie blockeval'], ['lensd rig', 'lensd parsebench'], ['lensd backup', 'lensd store segments'],
  ['loglens analyze', 'lensd analyze'], ['loglens watch', 'lensd watch'], ['loglens benchmark', 'lensd ctoie score'],
];

// ---------- Terminal recordings ----------
// Only sample output, explicitly labelled. Replace with real recordings: same shape, real text.
export const RECORDINGS = {
  'loglens analyze --source app.log': ['LogLens AI · mode: fast · format: auto-detected', 'scanned 48,212 lines · 312 templates', '3 incident families', '  CRITICAL  0.97  ×126  could not acquire db connection (timeout=5000ms)', '            reason: rare template · severe · inside a burst', '  ERROR     0.88  ×41   upstream 503 from payments', '            reason: new template · burst', '  WARN      0.71  ×3    slow query over 2000 ms', '            reason: numeric degradation'],
  'loglens watch "docker logs -f my-api"': ['watching: docker logs -f my-api   (Ctrl-C for summary)', '14:02:13  CRITICAL  could not acquire db connection (timeout=5000ms)', '14:02:14  ERROR     upstream 503 from payments  ×12', '^C', 'summary · 2 incident families · 138 anomalies'],
  'lensd verify app.log --lanes 8': ['1 lane    hash 9f2c…a41e', '8 lanes   hash 9f2c…a41e', 'match · deterministic'],
};

// ---------- Concept pages ----------
export const PAGES = {
  install: { title: 'Install LogLens AI', desc: 'Install the open-source loglens CLI with the install script, pip, pipx or Docker, and verify it. Runs offline.', blocks: [
    { h: 'Install script (macOS and Linux)', p: 'One line. Reads the script from the official repository.', code: 'curl -fsSL https://raw.githubusercontent.com/LoglensAI/LogLens-AI/main/scripts/install.sh | sh' },
    { h: 'Windows', p: 'v0.13.0 added a PowerShell one-line installer, a Windows MSI and Scoop. ' + GAP('exact PowerShell one-liner, MSI download URL and Scoop bucket/command'), code: '' },
    { h: 'Homebrew (Apple Silicon and Intel)', p: 'Homebrew works on both Apple Silicon and Intel Macs. ' + GAP('exact brew tap/install command'), code: '' },
    { h: 'Python (pip or pipx)', p: 'Python 3.10 or newer. The base install includes fast and turbo detection, watch, alerts, the SDK and RCA.', code: 'pipx install loglensai            # or: pip install loglensai' },
    { h: 'Semantic detection extra', p: 'Adds the transformer-based deep mode.', code: 'pip install "loglensai[deep]"' },
    { h: 'Docker', p: 'Nothing to install. Multi-arch images for linux/amd64 and linux/arm64. Mount the folder that holds your logs.', code: 'docker run --rm -v "$PWD:/data" loglensai/loglens analyze --source app.log\ndocker run --rm -v "$PWD:/data" loglensai/loglens:deep analyze --source app.log --deep' },
    { h: 'Verify', p: 'Confirm the install. --json adds the commit and build date.', code: 'loglens version\nloglens version --json' },
    { h: 'Offline and air-gapped machines', p: 'Download the wheel on a connected machine, carry it across, and install with no index.', code: 'pip download loglensai -d ./wheels\npip install --no-index --find-links ./wheels loglensai' },
  ] },
  quickstart: { title: 'Quickstart: first result in under 60 seconds', desc: 'Install LogLens AI and analyse your first log file in under a minute — no account, no agent, no cloud.', blocks: [
    { h: '1 · Install', p: 'No account, no API key.', code: 'pipx install loglensai' },
    { h: '2 · Analyse a file', p: 'The format is auto-detected and incidents are grouped.', code: 'loglens analyze --source app.log' },
    { h: '3 · Watch something live', p: 'Prints only the problems.', code: 'loglens watch "docker logs -f my-api"' },
    { h: '4 · Alert from your own app', p: 'One line of Python: Slack, Teams or email on serious events, including uncaught crashes. De-duplicated, rate-limited, from a background thread.', code: 'import loglens\nloglens.init(app_name="checkout-api")' },
  ] },
  sdk: { title: 'Python SDK reference', desc: 'The LogLens AI Python SDK: analyze(), analyze_async(), LogLensHandler, LiveDetector, and results with rca(), ask() and save_html().', blocks: [
    { h: 'analyze()', p: '"Here are logs, give me the problems." Accepts a file path, lines=[...] or cmd="docker logs api". analyze_async() is the async form.', code: 'from loglens import analyze\nresult = analyze("app.log")\nfor a in result.anomalies:\n    print(a.level, a.score, a.message, a.reasons)' },
    { h: 'Results', p: '.rca(), .ask(...), .save_html(...) and .save_rca(...) work on any result or live session. rca and ask need your own model key.', code: 'print(result.rca().report)' },
    { h: 'LogLensHandler', p: 'Drop into Python\'s logging module so your app raises its own alarm. ' + GAP('constructor arguments'), code: '' },
    { h: 'LiveDetector', p: 'Feed a custom stream line by line and get anomalies out. It powers loglens watch. ' + GAP('method names'), code: '' },
    { h: 'loglens.init()', p: 'Sentry-style self-alerting to Slack, Teams or email. Works fully offline with built-in cause hints; a model key only enriches the narrative.', code: 'import loglens\nloglens.init(app_name="checkout-api")' },
  ] },
  formats: { title: 'Supported log formats and detection', desc: 'LogLens AI auto-detects 10+ log formats including Apache, Linux, HDFS, Spark, OpenStack and BGL, and explains every anomaly it flags.', blocks: [
    { h: 'Auto-detected formats', p: 'Apache, Linux, Mac, HDFS, Spark, Zookeeper, OpenStack, Thunderbird, BGL, HealthApp and a generic fallback. No configuration. Use --format to name one explicitly.', code: '' },
    { h: 'Ingestion', p: 'Files, URLs and live commands (watch).', code: '' },
    { h: 'How a line is scored', p: 'Severity prior, template rarity, embedding distance, chronic-pattern damping and a global-rarity bonus are blended into one calibrated score.', code: '' },
    { h: 'Engines', p: 'fast: from-scratch statistical. turbo: same accuracy, parallel. deep: transformer embeddings on unique templates.', code: '' },
  ] },
  output: { title: 'Reading the output: incidents and evidence', desc: 'How to read LogLens AI output: anomaly level, score, message and reasons, incident families, and offline HTML reports.', blocks: [
    { h: 'Each anomaly', p: 'level, score, message and reasons. The reasons explain why — rare, severe, inside a burst — in plain language.', code: '' },
    { h: 'Incident families', p: 'Repeated anomalies collapse into one family with a ×N count, so 200 identical errors are one line to read.', code: '' },
    { h: 'Severity, confidence and priority', p: GAP('precise definitions and ranges for severity vs confidence vs priority'), code: '' },
    { h: 'HTML report', p: 'A self-contained, offline dashboard: severity and per-service breakdown, score distribution, and the RCA narrative when --rca is used.', code: 'loglens analyze --source app.log --html report.html' },
  ] },
  benchmarks: { title: 'Benchmarks: measuring and reproducing results', desc: 'Reproduce LogLens AI accuracy on Loghub datasets: precision, recall and F1, speed benchmarks, and the --min-f1 CI gate.', blocks: [
    { h: 'Published results', p: 'Measured on Loghub BGL (500,000 lines, 206,847 labelled alerts): F1 0.948 for fast and turbo, 0.957 for deep, recall 1.000 in every mode. Accuracy is measured on Loghub line-level labels. Full method and harness in BENCHMARK.md in the repository.', code: '' },
    { h: 'Evaluate on labelled data', p: 'Precision, recall and F1, with an optional CI gate.', code: 'loglens benchmark labeled.log --min-f1 0.90\nloglens benchmark path/to/BGL.log --format bgl --supervised' },
    { h: 'Speed', p: 'Lines per second, time to insight and peak memory across modes.', code: 'loglens bench' },
    { h: 'Suites and datasets', p: 'bench-suite runs the full suite; bench-fetch downloads public datasets; bench-routineness runs the routineness benchmark. ' + GAP('arguments for each'), code: '' },
    { h: 'In CI', p: 'v0.13.0 ships a GitHub Action with sticky PR comments, SARIF upload, report artifacts and outputs. ' + GAP('Action name and workflow YAML'), code: '' },
  ] },
  docker: { title: 'Docker and the warm daemon', desc: 'Run LogLens AI in Docker: analyse files, watch other containers through the Docker socket, choose image tags, and use the warm daemon.', blocks: [
    { h: 'Analyse a file', p: 'Mount the folder that holds it.', code: 'docker run --rm -v "$PWD:/data" loglensai/loglens analyze --source app.log' },
    { h: 'Watch another container', p: 'Mount the Docker socket read-only.', code: 'docker run --rm -v /var/run/docker.sock:/var/run/docker.sock:ro \\\n  loglensai/loglens watch "docker logs -f my-api" --rca' },
    { h: 'Semantic mode image', p: 'The :deep tag adds transformer-based detection.', code: 'docker run --rm -v "$PWD:/data" loglensai/loglens:deep analyze --source app.log --deep' },
    { h: 'Tags', p: 'latest, version tags, and deep. Multi-arch: linux/amd64 and linux/arm64. ' + GAP('current version tag list'), code: '' },
    { h: 'The warm daemon', p: GAP('what the warm daemon is, how to start it, and when to use it'), code: '' },
  ] },
};

// ---------- Docs Academy ----------
const les = (slug, title, objective, commands, expected, outcomes, teaches = [], note = '') => ({ slug, title, objective, commands, expected, outcomes, teaches, note });
export const PATHS = [
  { slug: 'first-ten-minutes', title: 'Your first ten minutes', status: 'live', blurb: 'Install, analyse a file, and understand what just happened.', lessons: [
    les('install', 'Install', 'Get loglens on your machine and confirm it runs.', ['pipx install loglensai', 'loglens version'], 'loglens version prints the installed version.', ['Install loglens with pipx, pip or Docker', 'Confirm the version'], ['loglens version']),
    les('first-file', 'Analyse your first file', 'Run detection on a real log file.', ['loglens analyze --source app.log'], 'A list of anomalies, grouped into incident families, each with a reason. The format is detected for you.', ['Run analyze on any log file', 'Know that no configuration was needed'], ['loglens analyze']),
    les('read-output', 'Read the output', 'Know what each field in the output means.', ['loglens analyze --source app.log'], 'Each anomaly shows level, score, message and reasons.', ['Read level, score, message and reasons', 'Tell an anomaly from an incident family'], ['loglens analyze']),
    les('find-incident', 'Find the incident', 'Go from a long log to the one thing that matters.', ['loglens analyze --source app.log --html report.html'], 'A self-contained HTML report you can open offline, with severity and per-service breakdowns.', ['Spot the largest incident family', 'Share an offline HTML report'], ['loglens analyze']),
    les('what-engine-did', 'What the engine just did', 'Understand the pipeline behind one command.', [], 'Nothing to run — this lesson walks the pipeline: parse, template, embed, detect, group, explain, deliver.', ['Name the stages a line passes through', 'Explain why the result is the same every time'], []),
  ] },
  { slug: 'monitoring-live', title: 'Monitoring something live', status: 'live', blurb: 'watch, streams, containers and self-alerting.', lessons: [
    les('watch', 'watch', 'Monitor a running service and see only the problems.', ['loglens watch "docker logs -f my-api"'], 'Quiet until something is wrong. CRITICAL and FATAL appear immediately. Ctrl-C prints a summary.', ['Start and stop a live watch', 'Read the closing summary'], ['loglens watch']),
    les('streaming-sources', 'Streaming sources', 'Point watch at any command that streams logs.', ['loglens watch "Get-Content app.log -Wait"'], 'The same live behaviour on Windows, tailing a file.', ['Use docker logs, kubectl logs, journalctl or Get-Content as a source'], ['loglens watch']),
    les('docker-logs', 'Docker container logs', 'Watch another container from inside a container.', ['docker run --rm -v /var/run/docker.sock:/var/run/docker.sock:ro loglensai/loglens watch "docker logs -f my-api" --rca'], 'Live problems from my-api, with an RCA narrative on exit if a model key is set.', ['Mount the Docker socket read-only', 'Add --rca to the summary'], ['loglens watch']),
    les('warm-daemon', 'The warm daemon', 'Understand when to keep the engine warm.', [], '', ['Decide when a warm daemon helps'], [], GAP('warm daemon usage — lesson body pending')),
    les('self-alerting', 'Application self-alerting', 'Make your own app raise the alarm.', ['import loglens\nloglens.init(app_name="checkout-api")'], 'Slack, Teams or email alerts on serious events, including uncaught crashes — de-duplicated and rate-limited.', ['Add self-alerting in one line', 'Know it works offline with built-in cause hints'], []),
  ] },
  { slug: 'understanding-output', title: 'Understanding the output', status: 'live', blurb: 'Templates, evidence, grouping and reports.', lessons: [
    les('templates', 'Templates', 'See your logs as templates.', [], '', ['Explain what a template is and why detection runs on templates'], ['loglens explore'], GAP('explore usage')),
    les('evidence', 'Evidence', 'Trace a finding back to the lines that caused it.', ['loglens analyze --source app.log'], 'Each anomaly carries its message and reasons.', ['Find the source line behind an anomaly'], ['loglens analyze']),
    les('grouping', 'Incident grouping', 'Understand ×N families.', ['loglens analyze --source app.log'], 'Repeated anomalies appear once with a ×N count.', ['Read an incident family', 'Know why 200 identical errors become one'], ['loglens analyze']),
    les('severity-confidence-priority', 'Severity vs confidence vs priority', 'Tell three different numbers apart.', [], '', ['Distinguish severity, confidence and priority'], [], GAP('definitions pending')),
    les('why-flagged', 'Why something was flagged', 'Read the reason, not just the score.', ['loglens explain'], '', ['Read a plain-language reason'], ['loglens explain'], GAP('explain usage')),
    les('html-reports', 'HTML reports', 'Produce a report anyone can open offline.', ['loglens analyze --source app.log --html report.html'], 'One self-contained HTML file, no CDN.', ['Generate and share an offline report'], ['loglens analyze']),
  ] },
  { slug: 'going-deeper', title: 'Going deeper', status: 'live', blurb: 'Semantic detection, root cause, the SDK and baselines.', lessons: [
    les('deep', '--deep semantic detection', 'Trade some speed for precision.', ['pip install "loglensai[deep]"', 'loglens analyze --source app.log --deep'], 'The same report, scored with transformer embeddings on unique templates.', ['Install the deep extra', 'Know when deep is worth it'], ['loglens analyze']),
    les('rca', '--rca root-cause analysis', 'Add a narrative — knowing exactly what is sent.', ['loglens analyze --source app.log --turbo --rca --html report.html'], 'A root-cause narrative in the terminal and the HTML report.', ['Use your own model key', 'Know only grouped summaries are sent, never the full log'], ['loglens analyze', 'loglens ask']),
    les('sdk', 'The Python SDK', 'Call detection from code.', ['from loglens import analyze\nresult = analyze("app.log")'], 'A result object with anomalies, each with level, score, message and reasons.', ['Use analyze() and read result.anomalies'], []),
    les('train', 'Training baselines', 'Teach the engine what normal looks like here.', ['loglens train'], '', ['Build a baseline for an environment'], ['loglens train'], GAP('train usage')),
  ] },
  { slug: 'proving-it-works', title: 'Proving it works', status: 'live', blurb: 'Benchmark, reproduce, and read numbers honestly.', lessons: [
    les('labelled', 'Benchmarking against labelled data', 'Measure precision, recall and F1 on your own labels.', ['loglens benchmark labeled.log --min-f1 0.90'], 'Precision, recall and F1, and a failure if F1 is below 0.90.', ['Run a benchmark', 'Use --min-f1 as a CI gate'], ['loglens benchmark']),
    les('public-datasets', 'Public datasets', 'Fetch the same data the published numbers use.', ['loglens bench-fetch'], '', ['Download public benchmark datasets'], ['loglens bench-fetch'], GAP('bench-fetch arguments')),
    les('reproduce', 'Reproducing the published results', 'Re-run the BGL benchmark yourself.', ['loglens benchmark path/to/BGL.log --format bgl --supervised'], 'Numbers you can compare with BENCHMARK.md.', ['Reproduce a published figure'], ['loglens benchmark', 'loglens bench-suite']),
    les('numbers', 'What the numbers mean — and what they do not', 'Read benchmark results without over-reading them.', [], 'Line-level labels on Loghub data measure one thing well. They do not promise the same figure on your logs.', ['Explain precision, recall and F1', 'Say what a benchmark cannot tell you'], []),
  ] },
  { slug: 'apex-engine', title: 'The Apex engine', status: 'preview', blurb: 'The model behind lensd — documented ahead of general availability.', lessons: [
    les('what-changes', 'What changes when Apex arrives', 'See what lensd adds to the open-source engine.', [], 'A second engine with a log store, memory and an incident engine, sharing the same deterministic core.', ['Name what Apex adds'], ['lensd version']),
    les('verify', 'Determinism you can verify', 'Understand how lensd proves determinism.', ['lensd verify app.log --lanes 8'], 'Two hashes — one core and eight lanes — that match.', ['Explain what verify proves'], ['lensd verify', 'lensd run']),
    les('store-tenants', 'The log store and the tenant model', 'Learn Organisation → Tenant → Project.', ['lensd store init --data-dir ./lensd-data --tenant acme --project checkout', 'lensd store append --data-dir ./lensd-data --tenant acme --project checkout app.log', 'lensd store seal --data-dir ./lensd-data --tenant acme'], 'Writes land in the write-ahead log, then seal into an immutable segment.', ['Explain tenant isolation', 'Describe WAL → segment'], ['lensd store init', 'lensd store append', 'lensd store seal']),
    les('erase', 'Encryption and cryptographic erase', 'Understand why destroying a key erases everything.', ['lensd store keys --data-dir ./lensd-data --tenant acme', 'lensd store erase --data-dir ./lensd-data --tenant acme --confirm acme'], 'The tenant\'s key is destroyed; every copy of its data, backups included, is unreadable.', ['Explain per-tenant keys', 'Explain why erase covers backups'], ['lensd store keys', 'lensd store rotate-key', 'lensd store erase']),
    les('ctoie', 'The incident engine', 'Meet CTOIE: a deterministic, hashed alert stream.', ['lensd ctoie run', 'lensd ctoie explain'], '', ['Describe what a hashed alert stream gives an auditor'], ['lensd ctoie run', 'lensd ctoie explain'], GAP('ctoie inputs')),
  ] },
];
PATHS.forEach((p) => p.lessons.forEach((l, i) => { l.path = p.slug; l.key = p.slug + '/' + l.slug; l.href = '#/docs/academy/' + p.slug + '/' + l.slug; l.n = i + 1; }));

// ---------- Constellation layout (relative to the constellation centre) ----------
export function layout() {
  const nodes = [], edges = [];
  const engines = { loglens: [-34, 2, 14], lensd: [36, -2, -34] };
  Object.entries(engines).forEach(([e, p]) => nodes.push({ id: e, kind: 'engine', layer: e === 'loglens' ? 'oss' : 'apex', p }));
  Object.keys(engines).forEach((e) => {
    const cmds = COMMANDS.filter((c) => c.engine === e);
    const groups = [...new Set(cmds.map((c) => c.group))];
    groups.forEach((g, gi) => {
      const a = (gi / groups.length) * Math.PI * 2 + (e === 'lensd' ? 0.4 : 0);
      const ep = engines[e], R = e === 'lensd' ? 26 : 21;
      const gc = [ep[0] + Math.cos(a) * R, ep[1] + Math.sin(a) * R * 0.62, ep[2] + Math.sin(a + 1.1) * 9];
      const inG = cmds.filter((c) => c.group === g);
      inG.forEach((c, ci) => {
        const b = (ci / inG.length) * Math.PI * 2 + gi, r = inG.length === 1 ? 0 : 3.2 + inG.length * 0.55;
        const cp = [gc[0] + Math.cos(b) * r, gc[1] + Math.sin(b) * r * 0.8, gc[2] + Math.sin(b * 1.7) * 3];
        nodes.push({ id: c.id, kind: 'cmd', layer: c.status === 'live' ? 'oss' : 'apex', p: cp, group: g });
        edges.push([e, c.id, 'orbit']);
        const fl = c.flags;
        fl.forEach((f, fi) => {
          const t = (fi / fl.length) * Math.PI * 2, u = fi % 2 ? 0.7 : -0.7;
          nodes.push({ id: c.id + ' ' + FLAGS[f].name + '#' + fi, label: FLAGS[f].name, kind: 'flag', layer: c.status === 'live' ? 'oss' : 'apex', parent: c.id, flag: f, p: [cp[0] + Math.cos(t) * 2.8, cp[1] + Math.sin(t) * 2.2, cp[2] + u * 1.6] });
          edges.push([c.id, nodes[nodes.length - 1].id, 'flag']);
        });
      });
    });
  });
  EDGES.forEach(([a, b]) => edges.push([a, b, 'rel']));
  return { nodes, edges };
}

// ---------- Search index ----------
export function searchIndex() {
  const out = [];
  COMMANDS.forEach((c) => out.push({ type: 'Command', title: c.id, sub: c.summary, href: c.href, engine: c.engine, status: c.status, text: (c.id + ' ' + c.summary + ' ' + c.body.join(' ')).toLowerCase() }));
  COMMANDS.forEach((c) => c.flags.forEach((f) => out.push({ type: 'Flag', title: c.id + ' ' + FLAGS[f].name, sub: FLAGS[f].desc, href: c.href, engine: c.engine, status: c.status, text: (c.id + ' ' + FLAGS[f].name + ' ' + FLAGS[f].desc).toLowerCase() })));
  Object.entries(PAGES).forEach(([k, p]) => out.push({ type: 'Concept', title: p.title, sub: p.desc, href: '#/docs/' + k, engine: 'loglens', status: 'live', text: (p.title + ' ' + p.desc + ' ' + p.blocks.map((b) => b.h + ' ' + b.p + ' ' + b.code).join(' ')).toLowerCase() }));
  STAGES.forEach((s) => out.push({ type: 'Concept', title: 'Pipeline · ' + s.name, sub: s.what, href: '#/docs/pipeline', engine: s.apex ? 'lensd' : 'loglens', status: s.apex ? 'preview' : 'live', text: (s.name + ' ' + s.what).toLowerCase() }));
  PATHS.forEach((p) => p.lessons.forEach((l) => out.push({ type: 'Lesson', title: l.title, sub: p.title + ' · ' + l.objective, href: l.href, engine: p.status === 'preview' ? 'lensd' : 'loglens', status: p.status, text: (l.title + ' ' + l.objective + ' ' + p.title + ' ' + l.commands.join(' ')).toLowerCase() })));
  return out;
}
