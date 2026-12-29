import { DEMOS } from './docs-demos.js';
import { CLI } from './docs-cli.js';
import { LESSONS } from './learn-data.js';
// LogLens AI documentation data. The loglens commands come from the program itself (docs-cli.js), the guides from the docs/ folder on GitHub.
// RULE: invent nothing. Unknown usage/flags/output are marked as GAP strings and rendered as visible gaps.
export const VERSION = 'v1.0.0';
const GAP = (s) => '[GAP · ' + s + ']';

// ---------- Pipeline (corridor) ----------
export const STAGES = [
  { id: 'sources', name: 'Sources', what: 'Lines arrive from files, running commands, containers, the system journal, the SDK and OpenTelemetry.', dataIn: 'Raw bytes from a file, stream or command', dataOut: 'Individual log lines' },
  { id: 'parse', name: 'Parse', what: 'A streaming parser auto-detects the format — Apache, Linux, Mac, HDFS, Spark, Zookeeper, OpenStack, Thunderbird, BGL, HealthApp and generic.', dataIn: 'One raw line', dataOut: 'Timestamp, level, component, message' },
  { id: 'templates', name: 'Templates', what: 'Each message is reduced to its template: the fixed shape with variables masked. Volume statistics are kept per template.', dataIn: 'Message text', dataOut: 'Template + extracted variables' },
  { id: 'detection', name: 'Detection', what: 'Several detectors work together: how serious a line is, how rare its form is, whether it comes more often, takes longer or is missing. deep adds a neural model. A model trained on your own examples can take part.', dataIn: 'Templates and their statistics', dataOut: 'Scored anomalies with reasons' },
  { id: 'judgment', name: 'Judgment', sub: 'investigation & root cause', what: 'Every problem carries a reason in plain words. The optional --rca and ask send a short digest to an AI model of your choice, with your own key.', dataIn: 'Scored anomalies', dataOut: 'Reasons, hypotheses, optional narrative' },
  { id: 'incident', name: 'Incident', what: 'The same problem is shown once, with how often it came and when. Output goes to the terminal, to JSON or to an HTML report that works offline.', dataIn: 'Anomalies with reasons', dataOut: 'Incident families, reports' },
  { id: 'store', name: 'Store', what: 'The agent and the server keep all lines, compressed and encrypted, for loglens logs and Grafana. Apex does it for many tenants, each with its own key.', dataIn: 'Every line', dataOut: 'Encrypted, searchable records' },
  { id: 'forward', name: 'Forward', what: 'Alerts go to Slack, Teams, Discord, PagerDuty, email or your own web hook. Grafana reads metrics and logs. Apex adds sending your existing vendor less.', dataIn: 'Incidents and selected lines', dataOut: 'Alerts, answers for Grafana, reports' },
];

// ---------- Flags ----------
// stages: which pipeline stations the flag changes (drives the 3D highlight). lanes: lights parallel lanes.
export const FLAGS = {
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
CLI.forEach((c) => c.flags.forEach((f) => { FLAGS['loglens:' + c.sub + ':' + f.n] = { name: f.n, value: f.v || undefined, desc: f.d, stages: c.stages, lanes: f.n === '--turbo' || f.n === '--parallel' }; }));

// ---------- Commands ----------
// group: analysis | monitoring | benchmarking | storage | diagnostics | incidents
// arg: positional placeholder. req: flags always included. flags: optional flags. store: part of the store visualiser it acts on.
const A = (sub, group, summary, o = {}) => ({ engine: 'lensd', sub, group, summary, status: 'preview', ...o });

const film = (id) => { const l = LESSONS.find((x) => x.id === id); return l && { id, slug: l.slug, title: l.title }; };
export const HAS_DEMO = new Set(Object.keys(DEMOS));
export const COMMANDS = [
  ...CLI.map((c) => ({ engine: 'loglens', status: 'live', sub: c.sub, group: c.group, summary: c.summary, body: c.body, arg: c.arg, stages: c.stages, examples: c.ex, videos: c.videos.map(film).filter(Boolean), flags: c.flags.map((f) => 'loglens:' + c.sub + ':' + f.n) })),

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
  flags: c.flags || [], req: c.req || [], repeat: c.repeat || [], examples: c.examples || [], body: c.body || [], gaps: (c.gaps || []).map(GAP), stages: c.stages || [], videos: c.videos || [],
}));

export const GROUP_NAMES = { logs: 'Look into logs', watching: 'Watch all the time', code: 'While you write code', teach: 'Teach it your logs', team: 'For a team', safety: 'Safety', computer: 'Your computer', itself: 'LogLens itself', analysis: 'Analysis', monitoring: 'Monitoring', benchmarking: 'Benchmarking', storage: 'Storage', incidents: 'Incident engine', diagnostics: 'Diagnostics' };

export const EDGES = [
  ['loglens analyze', 'loglens explain'], ['loglens analyze', 'loglens watch'], ['loglens analyze', 'loglens analyze-multi'], ['loglens analyze', 'loglens ask'], ['loglens analyze', 'loglens explore'], ['loglens analyze', 'loglens train'],
  ['loglens watch', 'loglens agent start'], ['loglens watch', 'loglens why'], ['loglens logs', 'loglens agent start'], ['loglens logs', 'loglens serve'], ['loglens cluster', 'loglens analyze-multi'], ['loglens timeline', 'loglens analyze-multi'], ['loglens demo', 'loglens analyze'],
  ['loglens agent start', 'loglens agent status'], ['loglens agent start', 'loglens agent stop'], ['loglens agent start', 'loglens agent install'], ['loglens agent install', 'loglens agent uninstall'], ['loglens agent start', 'loglens agent test-alert'], ['loglens agent start', 'loglens serve'], ['loglens serve', 'loglens grafana'],
  ['loglens setup', 'loglens errors'], ['loglens setup', 'loglens setup-js'], ['loglens setup', 'loglens serve'], ['loglens ship check', 'loglens ship watch'], ['loglens ship check', 'loglens review'], ['loglens ship watch', 'loglens agent start'], ['loglens why', 'loglens guard'], ['loglens why', 'loglens verdict'],
  ['loglens run', 'loglens blame'], ['loglens blame', 'loglens undo'], ['loglens run', 'loglens fixes'], ['loglens run', 'loglens rewind'], ['loglens debug', 'loglens errors'], ['loglens debug', 'loglens dev'], ['loglens debug', 'loglens blame'], ['loglens prove', 'loglens review'], ['loglens prove', 'loglens run'], ['loglens review', 'loglens logcheck'], ['loglens lsp', 'loglens errors'], ['loglens mcp', 'loglens run'], ['loglens undo', 'loglens rewind'],
  ['loglens train', 'loglens models list'], ['loglens models list', 'loglens models show'], ['loglens models show', 'loglens models test'], ['loglens models use', 'loglens models rollback'], ['loglens models rollback', 'loglens models list'], ['loglens models export', 'loglens models import'], ['loglens models delete', 'loglens models list'], ['loglens train', 'loglens benchmark'],
  ['loglens check', 'loglens same'], ['loglens check', 'loglens ship check'], ['loglens flow', 'loglens autopilot'], ['loglens flow', 'loglens fleet'], ['loglens autopilot', 'loglens fleet'], ['loglens autopilot', 'loglens audit'], ['loglens config', 'loglens check'],
  ['loglens seal', 'loglens audit'], ['loglens seal', 'loglens mcp'], ['loglens vault status', 'loglens vault rotate'], ['loglens vault rotate', 'loglens vault purge'], ['loglens vault purge', 'loglens vault open'], ['loglens vault status', 'loglens audit'],
  ['loglens verdict', 'loglens wrapped'], ['loglens daemon start', 'loglens daemon status'], ['loglens daemon status', 'loglens daemon restart'], ['loglens daemon restart', 'loglens daemon stop'], ['loglens version', 'loglens feedback'], ['loglens version', 'loglens help'], ['loglens help', 'loglens demo'], ['loglens benchmark', 'loglens bench'], ['loglens benchmark', 'loglens bench-suite'], ['loglens bench-fetch', 'loglens bench-suite'], ['loglens bench-suite', 'loglens bench-routineness'],
  ['lensd analyze', 'lensd run'], ['lensd run', 'lensd replay'], ['lensd run', 'lensd verify'], ['lensd mask', 'lensd templates'], ['lensd templates', 'lensd rate'], ['lensd rate', 'lensd baseline'],
  ['lensd watch', 'lensd pipe'], ['lensd store init', 'lensd store append'], ['lensd store append', 'lensd store wal'], ['lensd store wal', 'lensd store seal'],
  ['lensd store seal', 'lensd store segments'], ['lensd store segments', 'lensd store dump'], ['lensd store dump', 'lensd store query'], ['lensd store keys', 'lensd store rotate-key'],
  ['lensd store keys', 'lensd store erase'], ['lensd store init', 'lensd store info'], ['lensd secrets init', 'lensd secrets status'], ['lensd secrets init', 'lensd store init'],
  ['lensd ctoie run', 'lensd ctoie explain'], ['lensd ctoie run', 'lensd ctoie score'], ['lensd ctoie gen', 'lensd ctoie score'], ['lensd ctoie score', 'lensd ctoie labeleval'],
  ['lensd ctoie labeleval', 'lensd ctoie blockeval'], ['lensd rig', 'lensd parsebench'], ['lensd backup', 'lensd store segments'],
  ['loglens analyze', 'lensd analyze'], ['loglens watch', 'lensd watch'], ['loglens benchmark', 'lensd ctoie score'],
];

// ---------- Terminal recordings ----------
// Real output, taken from docs-demos.js (the short excerpt of each demo).
export const RECORDINGS = Object.fromEntries(Object.values(DEMOS).flat().filter((d) => d.o).reverse().map((d) => [d.cmd, d.o.slice(d.w[0], d.w[1])]));

// ---------- Concept pages ----------
export const PAGES = {
  install: { title: "Install LogLens AI", desc: "Install LogLens AI v1.0.0 on Ubuntu, Debian, WSL, Linux, Windows and Apple Silicon macOS. Signed APT, native installers, PyPI, Docker Hub, GitHub Packages, Kubernetes and offline installation.", blocks: [
    {"h":"Choose your installation","p":"LogLens AI Core v1.0.0 is published. Debian, Ubuntu and amd64 WSL: signed APT repository or standalone .deb. Other x86-64 Linux distributions: standalone archive or installer. Apple Silicon Macs: native arm64 archive or installer. Windows x64: MSI, portable ZIP or PowerShell installer. Python and Linux containers are alternatives on supported systems.","links":[["/releases","Release history"],["https://github.com/LoglensAI/LogLens-AI/releases/tag/v1.0.0","All verified v1.0.0 release assets"]]},
    {"h":"Debian, Ubuntu and WSL (amd64) — signed APT repository","p":"Recommended for package-manager upgrades. The official HTTPS package repository is hosted on Cloudflare R2. The command verifies the public key against LogLens AI's published fingerprint before trusting it. It configures only the LogLens APT source. Requires sudo; no Python is needed. If you previously configured Cloudsmith, disable only its old LogLens-specific source first (see migration below).","code":"(\nset -eu\n[ \"$(dpkg --print-architecture)\" = amd64 ] || {\n  echo \"The signed APT packages require amd64.\" >&2\n  exit 1\n}\nsudo apt update\nsudo apt install curl ca-certificates gnupg\n\nkey=$(mktemp)\ntrap 'rm -f \"$key\"' EXIT\ncurl -fsSL https://packages.loglensai.com/apt/loglens-archive-keyring.gpg -o \"$key\"\nexpected=\"0E2EE3B6F85A69A0D0BC4735B8539BC06A129DED\"\ninfo=$(gpg --batch --show-keys --with-colons \"$key\")\nfingerprint=$(printf '%s\\n' \"$info\" | awk -F: '$1==\"fpr\" {print $10; exit}')\ncount=$(printf '%s\\n' \"$info\" | awk -F: '$1==\"pub\" {n++} END{print n+0}')\n[ \"$fingerprint\" = \"$expected\" ] && [ \"$count\" = 1 ] || {\n  echo \"LogLens signing key verification failed.\" >&2\n  exit 1\n}\n\nsudo install -D -m 0644 \"$key\" /usr/share/keyrings/loglens-archive-keyring.gpg\necho 'deb [arch=amd64 signed-by=/usr/share/keyrings/loglens-archive-keyring.gpg] https://packages.loglensai.com/apt stable main' \\\n  | sudo tee /etc/apt/sources.list.d/loglens.list >/dev/null\nsudo apt update\nsudo apt install loglens\nloglens version\n)","links":[["https://packages.loglensai.com/apt/dists/stable/InRelease","Signed APT repository metadata"],["https://packages.loglensai.com/apt/loglens-archive-keyring.gpg","Public archive key"]]},
    {"h":"Public APT signing fingerprint","p":"Verify the entire fingerprint before installing or trusting the repository signing key. This is the public fingerprint provided by the LogLens AI maintainer; the private key and its passphrase are never distributed. If verification fails, stop.","code":"0E2EE3B6F85A69A0D0BC4735B8539BC06A129DED"},
    {"h":"APT upgrades, verification and removal","p":"After configuring the signed repository, use apt-cache policy to confirm the package source is packages.loglensai.com. Existing installations can be upgraded in place. To remove the software, run sudo apt remove loglens; your LogLens state is separate.","code":"sudo apt update\napt-cache policy loglens\nsudo apt install --only-upgrade loglens\nloglens version"},
    {"h":"Migrating from Cloudsmith","p":"The new repository replaces Cloudsmith for current Linux packages. Find old LogLens Cloudsmith entries and back up the relevant source file before disabling only those entries. Do not delete or change unrelated APT repositories. Then use the signed APT setup above.","code":"grep -R -n 'dl.cloudsmith.io/public/loglensai/loglensai-363o' \\\n  /etc/apt/sources.list /etc/apt/sources.list.d 2>/dev/null || true"},
    {"h":"Debian / Ubuntu — direct .deb download","p":"Install the published v1.0.0 amd64 package without adding an APT repository. This is useful for offline transfer or manually managed versions. Fetch future versions from GitHub Releases or use the signed repository above for upgrades.","code":"curl -fL https://github.com/LoglensAI/LogLens-AI/releases/download/v1.0.0/loglens_1.0.0_amd64.deb -o loglens_1.0.0_amd64.deb\nsudo apt install ./loglens_1.0.0_amd64.deb\nloglens version","links":[["https://github.com/LoglensAI/LogLens-AI/releases/download/v1.0.0/loglens_1.0.0_amd64.deb","Download Linux amd64 .deb"]]},
    {"h":"Linux (x86-64) — standalone, no Python","p":"For Fedora, RHEL-family distributions, Arch and other compatible x86-64 Linux hosts, download the official portable archive or use the per-user installer. The installer normally writes to ~/.local; review the downloaded script before executing it. Native arm64 Linux archives and RPM/DNF/YUM repositories are not published in this release; use Python or a compatible Linux container instead.","code":"curl -fL https://raw.githubusercontent.com/LoglensAI/LogLens-AI/v1.0.0/scripts/install.sh -o loglens-install.sh\n# Inspect the script before running it.\nsh loglens-install.sh --version 1.0.0\nloglens version","links":[["https://github.com/LoglensAI/LogLens-AI/releases/download/v1.0.0/loglens-linux-x86_64.tar.gz","Download Linux x86-64 archive"]]},
    {"h":"macOS — Apple Silicon (arm64)","p":"Native standalone support is for Apple Silicon Macs. Download the arm64 archive or run the official installer, without sudo. Native Intel macOS is not supported by the current release; use the Linux image in a compatible container runtime or a Linux VM. A Homebrew tap is not confirmed published for v1.0.0.","code":"curl -fL https://raw.githubusercontent.com/LoglensAI/LogLens-AI/v1.0.0/scripts/install.sh -o loglens-install.sh\n# Inspect the script before running it.\nsh loglens-install.sh --version 1.0.0\nloglens version","links":[["https://github.com/LoglensAI/LogLens-AI/releases/download/v1.0.0/loglens-macos-arm64.tar.gz","Download macOS Apple Silicon archive"]]},
    {"h":"Windows (x64) — MSI, portable ZIP","p":"The official x64 MSI is the simplest installation for a Windows machine without Python. Download and open it; follow the installer and start a new terminal. The ZIP is the portable alternative. Native Windows ARM64 is not a published binary target.","code":"$msi = Join-Path $env:TEMP 'loglens-windows-x86_64.msi'\nInvoke-WebRequest -Uri 'https://github.com/LoglensAI/LogLens-AI/releases/download/v1.0.0/loglens-windows-x86_64.msi' -OutFile $msi\nStart-Process -FilePath msiexec.exe -ArgumentList \"/i `\"$msi`\"\" -Wait","links":[["https://github.com/LoglensAI/LogLens-AI/releases/download/v1.0.0/loglens-windows-x86_64.msi","Download Windows x64 MSI"],["https://github.com/LoglensAI/LogLens-AI/releases/download/v1.0.0/loglens-windows-x86_64.zip","Download Windows portable ZIP"]]},
    {"h":"Windows (x64) — PowerShell user installer","p":"Use this alternative for a per-user install under %LOCALAPPDATA%\\Programs\\LogLens. Inspect the downloaded script before executing it. If your organization's PowerShell policy blocks scripts, use the MSI rather than bypassing policy. Open a new PowerShell window after installation. Scoop and WinGet distribution are not confirmed published for this release.","code":"Invoke-WebRequest -Uri 'https://raw.githubusercontent.com/LoglensAI/LogLens-AI/v1.0.0/scripts/install.ps1' -OutFile .\\loglens-install.ps1\n# Inspect the script before running it.\n.\\loglens-install.ps1 -Version '1.0.0'"},
    {"h":"Python — pipx (isolated CLI)","p":"Works on supported platforms with Python 3.10 or newer and compatible dependencies. Use pipx for an isolated CLI; install pipx first if needed. To upgrade later, run pipx upgrade loglensai.","code":"pipx install loglensai\nloglens version\nloglens demo","links":[["https://pypi.org/project/loglensai/","LogLens AI on PyPI"]]},
    {"h":"Python — pip in a virtual environment","p":"Linux, macOS or WSL: for Python development, create a virtual environment and install from PyPI. On Windows PowerShell use the alternative command in the next section. Do not install into a distro-managed Python environment.","code":"python3 -m venv .venv\n. .venv/bin/activate\npython -m pip install loglensai\nloglens version"},
    {"h":"Python — Windows PowerShell","p":"Install Python 3.10 or newer first. No change to PowerShell execution policy is required with this explicit virtual-environment Python path.","code":"py -3 -m venv .venv\n.\\.venv\\Scripts\\python.exe -m pip install loglensai\n.\\.venv\\Scripts\\loglens.exe version"},
    {"h":"Docker Hub — Linux containers (amd64 and arm64)","p":"Use Docker on supported Linux hosts, Docker Desktop on Windows/macOS, or a Linux VM. The published images run as Linux containers; use a pinned tag in production. For a read-only log directory, disable model loading and learning with the flags below. The same volume syntax works in Bash and PowerShell.","code":"docker pull loglensai/loglens:1.0.0\ndocker run --rm loglensai/loglens:1.0.0 demo\ndocker run --rm -v \"${PWD}:/data:ro\" loglensai/loglens:1.0.0 analyze app.log --no-model --no-learn","links":[["https://hub.docker.com/r/loglensai/loglens","Docker Hub"],["/docs/docker","Docker and warm daemon guide"]]},
    {"h":"GitHub Container Registry (GHCR)","p":"The same release pipeline publishes the Linux amd64 and arm64 image to GitHub Packages. If a GHCR package requires authentication, sign in with an account that has access; otherwise use the public Docker Hub image.","code":"docker pull ghcr.io/loglensai/loglens:1.0.0\ndocker run --rm ghcr.io/loglensai/loglens:1.0.0 version","links":[["https://github.com/LoglensAI/LogLens-AI/pkgs/container/loglens","GitHub Packages"]]},
    {"h":"Kubernetes — analyze pods and deploy monitoring","p":"Start with a local container reading your existing kubectl log stream. For continuous collection, use the versioned server and agent manifests, review storage, secrets, RBAC and alert configuration before deploying, and follow the deployment guide. The example below does not modify your cluster.","code":"kubectl logs deployment/my-app | docker run --rm -i loglensai/loglens:1.0.0 analyze -","links":[["https://github.com/LoglensAI/LogLens-AI/blob/v1.0.0/docs/AGENT.md#kubernetes","Kubernetes deployment guide"],["https://github.com/LoglensAI/LogLens-AI/tree/v1.0.0/deploy/kubernetes","Versioned Kubernetes manifests"]]},
    {"h":"Optional neural model","p":"The Core detector does not require a hosted LLM or neural model. With your Python environment activated, install the optional deep extra only if you want --deep; additional dependencies and model downloads require more disk space.","code":"python -m pip install 'loglensai[deep]'"},
    {"h":"Offline / air-gapped installation","p":"Download the appropriate native archive, MSI or .deb on a connected machine and carry it to the offline host. For Python, download wheels on a machine with matching OS, CPU architecture and Python version, then install from the transferred wheel folder. Optional models must be prepared separately.","code":"python -m pip download loglensai==1.0.0 -d ./wheels\n# On the offline machine:\npython -m pip install --no-index --find-links ./wheels loglensai==1.0.0","links":[["https://github.com/LoglensAI/LogLens-AI/releases/tag/v1.0.0","Download standalone release assets"]]},
    {"h":"Verify your installation","p":"loglens version reports the installed version, and loglens demo runs a built-in sample without needing your own log file. Use doctor to check your environment. For a container-only install, run the same commands through docker run.","code":"loglens version\nloglens demo\nloglens doctor","links":[["/docs/quickstart","Continue to quickstart"]]},
    {"h":"Verify PyPI build provenance","p":"An independent check for the Python wheel: use GitHub CLI to verify the public build attestation. Download the wheel for the exact release.","code":"python -m pip download --only-binary=:all: --no-deps loglensai==1.0.0\ngh attestation verify loglensai-*.whl --repo LoglensAI/LogLens-AI"},
  ] },
  quickstart: { title: 'Quickstart: your first result in a minute', desc: 'Install LogLens AI and look into your first log. No account, no agent, no cloud.', blocks: [
    { h: '1 · Install', p: 'No account and no key.', code: 'pipx install loglensai' },
    { h: '2 · Look into a log', p: 'Every problem once, the worst first. The format is found by itself.', code: 'loglens analyze app.log' },
    { h: '3 · Watch something live', p: 'It tells only what is unusual.', code: 'loglens watch "docker logs -f api"' },
    { h: '4 · Watch without a terminal', p: 'In the background, for all containers, with alerts.', code: 'loglens agent start --docker --alert-to https://hooks.slack.com/services/...' },
    { h: '5 · Find the change that broke it', p: 'Run your tests through LogLens. When they fail, blame finds the exact change.', code: 'loglens run pytest -q\nloglens blame' },
    { h: '6 · Let your program report its errors', p: 'setup finds the place in your project and puts the two lines in.', code: 'loglens setup' },
  ] },
  sdk: { title: 'Python SDK', desc: 'The LogLens AI Python SDK: init, context, steps, metrics, LogLensHandler, LiveDetector and analyze.', blocks: [
    { h: 'Start', p: 'app is your FastAPI, Flask, Starlette, Quart, WSGI or ASGI application, and may be left out. From then on every error is kept with the line that caused it, and requests are measured.', code: 'import loglens\n\nloglens.init("shop", app=app)' },
    { h: 'Django', p: 'Add "loglens.django" to the top of MIDDLEWARE, and this to settings.py.', code: 'import loglens\nloglens.init("shop")' },
    { h: 'Add details', p: 'They are shown with the next error. Without init these lines do nothing.', code: 'loglens.context(customer=42, plan="pro")\n\nwith loglens.step("charge the card", order=7):\n    ...\n\nloglens.count("orders", currency="EUR")\nloglens.note("cache was empty")' },
    { h: 'An error you handle yourself', p: '', code: 'try:\n    ...\nexcept PaymentError as error:\n    loglens.capture(error)' },
    { h: 'Only the logging handler', p: 'It works in a thread of its own.', code: 'import logging\nfrom loglens import LogLensHandler\n\nlogging.getLogger().addHandler(\n    LogLensHandler(on_anomaly=lambda a: print("unusual:", a.message)))' },
    { h: 'A stream of your own', p: 'Feed line by line. The model is optional.', code: 'from loglens import LiveDetector\n\nlive = LiveDetector(model="shop")\nfor line in lines:\n    for a in live.feed(line):\n        print(a.level, a.message, a.reasons)' },
    { h: 'A file from Python', p: 'Also lines=[...] or cmd="docker logs api".', code: 'from loglens import analyze\n\nresult = analyze("app.log")\nfor a in result.anomalies[:5]:\n    print(a.level, a.service, a.message)\nresult.save_html("report.html")' },
    { h: 'JavaScript', p: 'One file, without packages. It reports uncaught errors with the line of your code.', code: 'loglens setup-js > loglens.js' },
  ] },
  formats: { title: 'Log formats, and how a problem is found', desc: 'LogLens AI recognises common log formats by itself and explains why a line was chosen.', blocks: [
    { h: 'Formats', p: 'Plain text, JSON and logfmt, Kubernetes, Apache, Linux and macOS, HDFS, Spark, Zookeeper, OpenStack, BGL and others are recognised. Several lines that belong together, such as a traceback, stay together. --dry-run says what it is.', code: 'loglens analyze app.log --dry-run' },
    { h: 'Where logs may come from', p: 'Files, also compressed ones, web addresses, standard input and running commands. The agent adds containers, pods, the system journal, and everything that speaks OpenTelemetry.', code: 'docker logs api | loglens analyze -' },
    { h: 'How a problem is found', p: 'How serious the line is, how rare its form is, whether it comes more often than usual, takes longer, breaks the usual order, or is missing. --explain shows the points of each line.', code: 'loglens analyze app.log --explain' },
    { h: 'Three ways', p: 'The normal way is best for most logs. --turbo is a quick scan for very large files and knows less. --deep adds a neural model.', code: 'loglens analyze big.log --turbo' },
  ] },
  output: { title: 'Reading the output', desc: 'How to read what LogLens AI shows: problems, levels, times, places in the code, and reports.', blocks: [
    { h: 'One problem, once', p: 'Twenty lines with different order numbers are one problem. The second line says how often it came, and when.', code: 'loglens analyze app.log' },
    { h: 'The place in the code', p: 'explain adds the file and the line, the way there, and what the problem stopped.', code: 'loglens explain app.log' },
    { h: 'Live', p: 'watch says why it tells you: new, back, more often, slower, stopped, or another order than usual.', code: 'loglens watch "docker logs -f api"' },
    { h: 'For other people', p: 'One HTML file that works offline.', code: 'loglens analyze app.log --html report.html' },
    { h: 'For programs', p: 'JSON with every problem, its level, times and reasons. --fail-on sets the exit code.', code: 'loglens analyze app.log --format json\nloglens analyze build.log --fail-on error' },
  ] },
  agent: { title: 'Agent, containers and alerts', desc: 'Watch logs in the background with LogLens AI: files, containers, pods and the journal, with alerts to Slack, Teams, PagerDuty and others.', blocks: [
    { h: 'Start it', p: 'The same as watch, but without a terminal that stays open.', code: 'loglens agent start --docker\nloglens agent status' },
    { h: 'What it can follow', p: 'Repeat --log for more files. --kubernetes follows all pods of a node, --journal the system journal.', code: 'loglens agent start --log shop=/var/log/shop/*.log --docker' },
    { h: 'Alerts', p: 'A web hook of Slack, Teams, Discord or Google Chat, or telegram:, pagerduty: and opsgenie:. The same problem is told once, then less and less often, and never more than 30 times an hour.', code: 'export LOGLENS_SLACK_WEBHOOK=https://hooks.slack.com/services/...\nloglens agent start --docker --alert\nloglens agent test-alert' },
    { h: 'Search what it read', p: '', code: 'loglens logs timeout -retry --app shop --level error --since 2h\nloglens logs --apps' },
    { h: 'Start it with the computer', p: 'As a service of your user. uninstall takes that back.', code: 'loglens agent install --docker --alert' },
    { h: 'Several machines', p: 'Collect here, keep it there. The token may only send.', code: 'export LOGLENS_SEND_TOKEN=...\nloglens agent start --docker --to https://logs.example.com' },
    { h: 'Limits', p: 'One server, no cluster, no second copy. The files for Kubernetes were checked for their form, but not yet run on a real cluster by us.', code: '' },
  ] },
  grafana: { title: 'Grafana, metrics and logs', desc: 'LogLens AI as the data source of Grafana: metrics with PromQL, logs with LogQL, errors, and a ready dashboard.', blocks: [
    { h: 'A ready setup', p: 'It writes a folder with LogLens, Grafana, the data source and a dashboard.', code: 'loglens grafana\ncd monitoring\nexport LOGLENS_TOKEN=$(openssl rand -hex 24) LOGLENS_KEY=$(openssl rand -base64 32)\ndocker compose up -d' },
    { h: 'You already have Grafana', p: 'It sets up the data source and the dashboard there.', code: 'GRAFANA_TOKEN=... loglens grafana --push https://grafana.example.com --source http://loglens:9464' },
    { h: 'Send to it', p: 'OpenTelemetry, Prometheus (scraping and remote write), Promtail, Grafana Alloy, Fluent Bit, Vector, Filebeat and Logstash work without our code.', code: 'OTEL_EXPORTER_OTLP_ENDPOINT=http://loglens:9464\nOTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf' },
    { h: 'Logs in Grafana', p: 'A data source of the type Loki with the same address. Selection by app and level, text filters, and counting over time.', code: '{app="shop", level="error"} |= "timeout" != "retry"' },
    { h: 'When to stay with Prometheus', p: 'About 27,000 samples a second on two processor cores, and at most 200,000 time series. No native histograms, recording rules or alert rules. Both can run side by side.', code: '' },
  ] },
  training: { title: 'Train a model on your own logs', desc: 'Teach LogLens AI what a problem is for you, with honest tests, versions and a way back.', blocks: [
    { h: 'Say which lines were problems', p: 'A small text file: line numbers, a text, or a /regular expression/, one per row.', code: '# problems.txt\n120\n340-355\nasked twice\n/payment \\d+ (lost|stuck)/' },
    { h: 'Train', p: 'It learns from the first part and is tested on what came later. A worse model does not take over.', code: 'loglens train shop.log --problems problems.txt --name shop' },
    { h: 'Use it', p: 'Also live. While it runs, a new version is taken over by itself.', code: 'loglens analyze new.log --model shop\nloglens watch "docker logs -f api" --model shop\nloglens agent start --docker --alert --model web=shop' },
    { h: 'Versions', p: '', code: 'loglens models list\nloglens models rollback shop\nloglens models use shop 2\nloglens models test shop last_week.log --problems p.txt --min-f1 0.9' },
    { h: 'Limits', p: 'One training runs on one computer and in memory: a million lines take 50 seconds and 2 GB.', code: '' },
  ] },
  code: { title: 'From error to fix', desc: 'Find the change that broke it, the line that caused it, and take only that one out, with LogLens AI.', blocks: [
    { h: 'Which change broke it?', p: 'run remembers when a command works. blame then tries the changes in private copies and proves which one it was.', code: 'loglens run pytest -q\nloglens blame' },
    { h: 'Take it out', p: 'Only that change. All other work stays.', code: 'loglens undo' },
    { h: 'Which line caused it?', p: 'A traceback shows where the program noticed the error. debug follows the wrong value back to where it came from.', code: 'loglens debug python app.py' },
    { h: 'Are my changes tested?', p: 'prove takes each change out again. If the tests still pass, nobody checks it.', code: 'loglens prove pytest -q' },
    { h: 'Back to a state that worked', p: 'Every time a command works under run, LogLens keeps the state.', code: 'loglens rewind' },
    { h: 'Read the right part first', p: 'review finds security holes, calls that cannot work and names that do not exist.', code: 'loglens review' },
  ] },
  ci: { title: 'Pipelines and GitHub', desc: 'Use LogLens AI in a pipeline: exit codes, the GitHub Action, reviews of pull requests, and checks after a deployment.', blocks: [
    { h: 'Stop a build', p: 'Exit code 2 if something is this serious or worse.', code: 'loglens analyze build.log --fail-on error' },
    { h: 'GitHub Action', p: 'It analyses the logs, comments on the pull request, and can stop the build. It runs on your runner.', code: '- uses: LoglensAI/LogLens-AI@v1.0.0\n  with:\n    source: logs/*.log\n    fail-on: error\n    comment-on-pr: "true"' },
    { h: 'Review a pull request', p: '', code: 'loglens review --pr 42' },
    { h: 'The same checks for everyone', p: 'In .loglens.toml, for the team and the pipeline.', code: 'loglens check --init\nloglens check --since origin/main' },
    { h: 'Before and after a deployment', p: 'watch compares with the time before, and can take the deployment back.', code: 'loglens ship check\n./deploy.sh 2.5.0\nloglens ship watch --app shop --rollback "./deploy.sh 2.4.0"' },
    { h: 'Compare two versions live', p: '', code: 'loglens watch "./app-v1" --for 10m --save-as good\nloglens watch "./app-v2" --for 10m --compare good --fail' },
  ] },
  editor: { title: 'Editors and AI assistants', desc: 'LogLens AI in VS Code, Neovim and other editors, and as a server for AI coding assistants.', blocks: [
    { h: 'VS Code', p: 'The extension LogLens AI shows the errors of your programs on the line that caused them, reviews your change, and starts the dev server with explanations.', code: 'code --install-extension loglens.vsix' },
    { h: 'Other editors', p: 'loglens lsp is a language server. For Neovim:', code: 'vim.lsp.start({ name = "loglens", cmd = { "loglens", "lsp" },\n  root_dir = vim.fs.root(0, ".git") })' },
    { h: 'AI coding assistants', p: 'It gives Claude Code, Cursor, VS Code and others the real errors and test results. It runs only the commands you allow.', code: 'loglens mcp --config\nloglens mcp --allow "pytest*"' },
  ] },
  config: { title: 'Settings and rules', desc: 'Settings of LogLens AI for a project, a person and a whole machine.', blocks: [
    { h: 'For a project', p: '.loglens.toml stays with the code. config shows what applies. Settings that send data away are not accepted from this file.', code: '[analyze]\nmodel = "shop"\nfail-on = "error"\n\n[check.tests]\nrun = "pytest -q"' },
    { h: 'For a person', p: 'LOGLENS_STATE_DIR says where LogLens keeps its data, LOGLENS_URL and LOGLENS_TOKEN name your own server.', code: 'export LOGLENS_STATE_DIR=~/.loglens' },
    { h: 'For a whole machine', p: '/etc/loglens/policy.toml, which users can’t lift. It limits where LogLens may connect and whether an AI model may be used.', code: '[network]\nallow = ["hooks.slack.com"]\n\n[ai]\nenabled = false\n\n[data]\nkeep-days = 90' },
  ] },
  security: { title: 'Security and your data', desc: 'What LogLens AI keeps, how it is protected, what can leave the machine, and what is not covered.', blocks: [
    { h: 'What stays here', p: 'Everything. There is no account, no telemetry and no server of ours. Data leaves only when you set up an AI model, a channel for alerts, or your own LogLens server.', code: '' },
    { h: 'Encryption', p: 'Log lines, models and results are encrypted with AES-256-GCM. Give it a key of your own in production.', code: 'export LOGLENS_KEY_FILE=/run/secrets/loglens\nloglens vault status' },
    { h: 'Commands you do not trust', p: 'seal runs a command without network, secrets, or writing outside of the project. Linux and WSL only.', code: 'loglens seal sh setup.sh' },
    { h: 'What LogLens did by itself', p: 'Every entry is chained to the one before, so a change is noticed.', code: 'loglens audit' },
    { h: 'What is not covered', p: 'No certification and no audit by an outside company so far. No user accounts or single sign-on: the server knows two tokens. The metrics file is not encrypted. Secrets are masked by pattern, so an unusual one can get through.', code: '' },
  ] },
  benchmarks: {"title": "Benchmarks: measuring and reproducing Core and Apex results", "desc": "Current Core accuracy and capacity, the pinned BGL gate, and historical Go engine data with clear limitations.", "blocks": [{"h": "Core accuracy — public log-file suite", "p": "49 public log files, 32,209 lines: fast precision 0.958, recall 0.944, F1 0.951; turbo precision 0.969, recall 0.929, F1 0.949. On pinned BGL 2k, 2,000 lines, 143 labeled anomalies: precision 0.481, recall 1.000, F1 0.650. CI threshold 0.640.", "code": "loglens benchmark benchmarks/BGL_2k.log --format bgl --min-f1 0.64"}, {"h": "Offline public dataset evaluation", "p": "BGL first half F1 0.923 and second half 0.845 (development-exposed). HDFS block F1 0.643 without training and 0.764 with training. Block and line F1 are not interchangeable. Synthetic micro-F1 0.995 is a regression measurement, not independent validation.", "code": "loglens benchmark labelled.log --format labeled"}, {"h": "Sustained Core ingest and detection", "p": "250,000 high-cardinality synthetic lines: 17,348 lines/s ingestion, ~3,031 lines/s including final drain; all stored and processed, zero observed skips or failures. Peak process-tree RSS 282.8 MiB; p95 batch latency 1,078.54 ms. This is a local benchmark, not a production SLA.", "code": ""}, {"h": "Native Go — historical measured baseline", "p": "The October 2026 public lensd M0 grouping benchmark measured HDFS GA 0.958 vs Python 0.001, Zookeeper 0.975 vs 0.849, and mean GA 0.564 vs 0.655 across 16 datasets. It is a historical masker comparison, not current anomaly detection or throughput parity. Current like-for-like Apex results are pending.", "code": ""}, {"h": "Reproducibility and production acceptance", "p": "Use the pinned fixture; verify exact line counts and labels; measure on representative logs, record hardware and configuration, measure cold and warm runs and separate ingest from detection completion. See /benchmarks and the public LogLens Bench scoreboard. Test failover, alerting and independent detector health before relying on critical incident coverage.", "code": ""}]},
  docker: { title: 'Docker and the warm daemon', desc: 'Run LogLens AI in Docker, next to your containers, and understand the warm daemon.', blocks: [
    { h: 'Look into a file', p: 'Mount the folder that holds it.', code: 'docker run --rm -v "$PWD:/data" loglensai/loglens analyze app.log' },
    { h: 'Next to your containers', p: 'One more service in your compose file. A small proxy lets it read logs and nothing else, so it never gets Docker’s socket.', code: 'curl -O https://raw.githubusercontent.com/LoglensAI/LogLens-AI/main/docker-compose.yml\nexport LOGLENS_TOKEN=$(openssl rand -hex 24) LOGLENS_KEY=$(openssl rand -base64 32)\ndocker compose -f compose.yml -f docker-compose.yml up -d' },
    { h: 'Leave one out, or rename it', p: 'With labels on the container.', code: 'loglens.enable=false\nloglens.name=shop' },
    { h: 'The warm daemon', p: 'It keeps LogLens in memory between commands. That matters only for --deep. It ends by itself after 30 quiet minutes.', code: 'loglens daemon start\nloglens daemon status\nloglens daemon stop' },
  ] },
};

// Release-oriented operational guidance shared by the interactive and static docs.
for (const key of ['install', 'quickstart', 'agent', 'security', 'config', 'ci', 'grafana']) {
  PAGES[key].blocks.push({h:'1.0.0 operational acceptance',p:'Use the published version and verify it with loglens version. Core includes basic detector heartbeat/watchdog, alert delivery and local data protection. On critical systems validate independent health checks, source freshness, alert retry and recovery, permissions, retention and replay on representative workloads. Passing CI is not a production availability guarantee.',code:''});
}
PAGES.security.blocks.push({h:'Apex safety and governance roadmap',p:'Planned: signed egress audits, versioned redaction policy, data-class rules, per-team and per-incident token budgets, local-first model routing, tenant crypto-erase and automated licensing and signing. Verify key lifecycle, backup scope and retention before relying on erasure or compliance evidence. Deterministic detection stays LLM-free.',code:''});
PAGES.agent.blocks.push({h:'Detector liveness',p:'Monitor the detector independently of its own alert path. In production, use the documented health endpoint, external probes and an end-to-end canary that must actually reach the alert recipient. Test alert destination failure and recovery.',code:''});

// ---------- Docs Academy ----------
const les = (slug, title, objective, commands, expected, outcomes, teaches = [], note = '') => ({ slug, title, objective, commands, expected, outcomes, teaches, note });
export const PATHS = [
  { slug: 'first-ten-minutes', title: 'Your first ten minutes', status: 'live', blurb: 'Install, analyse a file, and understand what just happened.', lessons: [
    les('install', 'Install', 'Get loglens on your machine and confirm it runs.', ['pipx install loglensai', 'loglens version'], 'loglens version prints the installed version.', ['Install loglens with pipx, pip or Docker', 'Confirm the version'], ['loglens version']),
    les('first-file', 'Analyse your first file', 'Run detection on a real log file.', ['loglens analyze app.log'], 'A short list of problems, the worst first. The format is found for you.', ['Run analyze on any log file', 'Know that no configuration was needed'], ['loglens analyze']),
    les('read-output', 'Read the output', 'Know what each field in the output means.', ['loglens analyze app.log'], 'Each problem shows its level, the program, the message, how often it came and when.', ['Read level, program, message and times', 'Tell an anomaly from an incident family'], ['loglens analyze']),
    les('find-incident', 'Find the incident', 'Go from a long log to the one thing that matters.', ['loglens analyze app.log --html report.html'], 'A self-contained HTML report you can open offline, with severity and per-service breakdowns.', ['Spot the largest incident family', 'Share an offline HTML report'], ['loglens analyze']),
    les('what-engine-did', 'What the engine just did', 'Understand the pipeline behind one command.', [], 'Nothing to run — this lesson walks the pipeline: parse, template, embed, detect, group, explain, deliver.', ['Name the stages a line passes through', 'Explain why the result is the same every time'], []),
  ] },
  { slug: 'monitoring-live', title: 'Monitoring something live', status: 'live', blurb: 'watch, streams, containers and self-alerting.', lessons: [
    les('watch', 'watch', 'Monitor a running service and see only the problems.', ['loglens watch "cat app.log"'], 'Quiet until something is unusual, and then the reason. Ctrl-C ends it.', ['Start and stop a live watch', 'Read the closing summary'], ['loglens watch']),
    les('streaming-sources', 'Streaming sources', 'Point watch at any command that streams logs.', ['loglens watch "Get-Content app.log -Wait"'], 'The same live behaviour on Windows, tailing a file.', ['Use docker logs, kubectl logs, journalctl or Get-Content as a source'], ['loglens watch']),
    les('docker-logs', 'Docker container logs', 'Watch another container from inside a container.', ['docker run --rm -v /var/run/docker.sock:/var/run/docker.sock:ro loglensai/loglens watch "docker logs -f my-api" --rca'], 'Live problems from my-api, with an RCA narrative on exit if a model key is set.', ['Mount the Docker socket read-only', 'Add --rca to the summary'], ['loglens watch']),
    les('warm-daemon', 'The warm daemon', 'Understand when to keep the engine warm.', ['loglens daemon start', 'loglens daemon status'], 'The daemon reports that it is ready. Later commands skip the loading time.', ['Decide when a warm daemon helps'], ['loglens daemon start', 'loglens daemon status']),
    les('self-alerting', 'Application self-alerting', 'Make your own app raise the alarm.', ['import loglens\nloglens.init("checkout")'], 'Slack, Teams or email alerts on serious events, including uncaught crashes — de-duplicated and rate-limited.', ['Add self-alerting in one line', 'Know it works offline with built-in cause hints'], []),
  ] },
  { slug: 'all-the-time', title: 'Watching all the time', status: 'live', blurb: 'The agent, alerts, Grafana, and deployments that take themselves back.', lessons: [
    les('agent', 'The agent', 'Watch logs without a terminal that stays open.', ['loglens agent start --docker', 'loglens agent status'], 'Every container with the number of lines it has sent.', ['Start, check and stop the agent'], ['loglens agent start', 'loglens agent status', 'loglens agent stop']),
    les('search', 'Search what it kept', 'Find lines of all programs at once.', ['loglens logs "timed out" --limit 5', 'loglens logs --level error --count'], 'The lines that fit, newest last.', ['Search by word, program, level and time'], ['loglens logs']),
    les('alerts', 'Alerts that stay quiet', 'Get one message for a problem, not eighty.', ['export LOGLENS_WEBHOOK_URL=http://localhost:9000/hook; loglens agent test-alert'], 'A check mark for each channel that works.', ['Set up a channel and test it'], ['loglens agent test-alert']),
    les('grafana', 'Grafana', 'Get a dashboard without Prometheus or Loki.', ['loglens grafana'], 'A folder with everything that Docker needs to start it.', ['Start Grafana with LogLens as its data source'], ['loglens grafana', 'loglens serve']),
    les('deploy', 'Before and after a deployment', 'Know if a version may go out, and if it should stay.', ['loglens ship check; echo "exit code $?"'], 'One answer: it can go out, or it should wait.', ['Use ship check and ship watch in a pipeline'], ['loglens ship check', 'loglens ship watch']),
  ] },
  { slug: 'error-to-fix', title: 'From error to fix', status: 'live', blurb: 'Which change, which line, and how to take only that one out.', lessons: [
    les('run', 'Run it through LogLens', 'Let LogLens remember when your tests worked.', ['loglens run pytest -q'], 'Your normal output. When it fails, a box with what is new and what was changed.', ['Use run for any command'], ['loglens run']),
    les('blame', 'Find the change', 'Prove which change broke it.', ['loglens blame --yes'], 'The exact lines, and a proof in both directions.', ['Read the proof'], ['loglens blame']),
    les('undo', 'Take only that one out', 'Repair it and keep all other work.', ['loglens undo --yes'], 'The tests that had failed run again, and pass.', ['Undo one change'], ['loglens undo', 'loglens rewind']),
    les('debug', 'Find the line', 'See where a wrong value came from.', ['loglens debug python hello.py 2>/dev/null'], 'The cause, the line where it broke, and the way between them.', ['Tell the cause from the place of the crash'], ['loglens debug', 'loglens errors']),
    les('prove', 'Is it tested?', 'See which of your changes no test checks.', ['loglens prove --yes pytest -q'], 'Each change that can be taken out without a test noticing it.', ['Find missing tests'], ['loglens prove']),
  ] },
  { slug: 'understanding-output', title: 'Understanding the output', status: 'live', blurb: 'Templates, evidence, grouping and reports.', lessons: [
    les('templates', 'Templates', 'See your logs as templates.', ['loglens explore app.log.loglens.json'], 'A small menu where you can browse and search the problem families in a saved result.', ['Explain what a template is and why detection runs on templates'], ['loglens explore']),
    les('evidence', 'Evidence', 'Trace a finding back to the lines that caused it.', ['loglens analyze app.log'], 'Each anomaly carries its message and reasons.', ['Find the source line behind an anomaly'], ['loglens analyze']),
    les('grouping', 'Incident grouping', 'Understand why twenty lines are one problem.', ['loglens analyze app.log'], 'A repeated problem appears once, with how often it came and when.', ['Read an incident family', 'Know why 200 identical errors become one'], ['loglens analyze']),
    les('why-flagged', 'Why something was flagged', 'Read the reason, not just the score.', ['loglens explain app.log'], 'One card per problem: what happened, its impact, when, how often, and the reason it was flagged.', ['Read a plain-language reason'], ['loglens explain']),
    les('html-reports', 'HTML reports', 'Produce a report anyone can open offline.', ['loglens analyze app.log --html report.html'], 'One self-contained HTML file, no CDN.', ['Generate and share an offline report'], ['loglens analyze']),
  ] },
  { slug: 'going-deeper', title: 'Going deeper', status: 'live', blurb: 'Semantic detection, root cause, the SDK and baselines.', lessons: [
    les('deep', '--deep semantic detection', 'Trade some speed for precision.', ['pip install "loglensai[deep]"', 'loglens analyze app.log --deep'], 'The same report, scored with transformer embeddings on unique templates.', ['Install the deep extra', 'Know when deep is worth it'], ['loglens analyze']),
    les('rca', '--rca root-cause analysis', 'Add a narrative — knowing exactly what is sent.', ['loglens analyze app.log --rca --html report.html'], 'A root-cause narrative in the terminal and the HTML report.', ['Use your own model key', 'Know only grouped summaries are sent, never the full log'], ['loglens analyze', 'loglens ask']),
    les('sdk', 'The Python SDK', 'Call detection from code.', ['from loglens import analyze\nresult = analyze("app.log")'], 'A result object with anomalies, each with level, score, message and reasons.', ['Use analyze() and read result.anomalies'], []),
    les('train', 'Training your own model', 'Teach the engine from logs you have labelled.', ['loglens train old.log --problems problems.txt --name shop'], 'How well it did on lines it had not seen, and a first version of the model for analyze --model.', ['Train a model on your own examples'], ['loglens train']),
  ] },
  { slug: 'proving-it-works', title: 'Proving it works', status: 'live', blurb: 'Benchmark, reproduce, and read numbers honestly.', lessons: [
    les('labelled', 'Benchmarking against labelled data', 'Measure precision, recall and F1 on your own labels.', ['loglens benchmark shop.labeled --format labeled'], 'Precision, recall and F1. Add --min-f1 0.90 to fail below that.', ['Run a benchmark', 'Use --min-f1 as a CI gate'], ['loglens benchmark']),
    les('public-datasets', 'Public datasets', 'Fetch the same data the published numbers use.', ['loglens bench-fetch --system bgl --sample'], 'A labelled log and a labels.json file in the benchdata folder.', ['Download public benchmark datasets'], ['loglens bench-fetch']),
    les('reproduce', 'Reproducing the published results', 'Re-run the BGL benchmark yourself.', ['loglens benchmark path/to/BGL.log --format bgl --supervised'], 'Numbers you can compare with BENCHMARK.md.', ['Reproduce a published figure'], ['loglens benchmark', 'loglens bench-suite']),
    les('numbers', 'What the numbers mean — and what they do not', 'Read benchmark results without over-reading them.', [], 'Line-level labels on Loghub data measure one thing well. They do not promise the same figure on your logs.', ['Explain precision, recall and F1', 'Say what a benchmark cannot tell you'], []),
  ] },
  { slug: 'apex-engine', title: 'The Apex engine', status: 'preview', blurb: 'The model behind lensd — documented ahead of general availability.', lessons: [
    les('what-changes', 'What changes when Apex arrives', 'See what lensd adds to the free Core engine.', [], 'A second engine with a log store, memory and an incident engine, sharing the same deterministic core.', ['Name what Apex adds'], ['lensd version']),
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
  const engines = { loglens: [-46, 2, 14], lensd: [44, -2, -34] };
  Object.entries(engines).forEach(([e, p]) => nodes.push({ id: e, kind: 'engine', layer: e === 'loglens' ? 'oss' : 'apex', p }));
  Object.keys(engines).forEach((e) => {
    const cmds = COMMANDS.filter((c) => c.engine === e);
    const groups = [...new Set(cmds.map((c) => c.group))];
    groups.forEach((g, gi) => {
      const a = (gi / groups.length) * Math.PI * 2 + (e === 'lensd' ? 0.4 : 0);
      const ep = engines[e], R = e === 'lensd' ? 26 : 34;
      const gc = [ep[0] + Math.cos(a) * R, ep[1] + Math.sin(a) * R * 0.62, ep[2] + Math.sin(a + 1.1) * 9];
      const inG = cmds.filter((c) => c.group === g);
      inG.forEach((c, ci) => {
        const b = (ci / inG.length) * Math.PI * 2 + gi, r = inG.length === 1 ? 0 : 3.2 + inG.length * 0.55;
        const cp = [gc[0] + Math.cos(b) * r, gc[1] + Math.sin(b) * r * 0.8, gc[2] + Math.sin(b * 1.7) * 3];
        nodes.push({ id: c.id, kind: 'cmd', layer: c.status === 'live' ? 'oss' : 'apex', p: cp, group: g });
        edges.push([e, c.id, 'orbit']);
        const fl = c.flags.slice(0, 5); // more would hide the map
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
