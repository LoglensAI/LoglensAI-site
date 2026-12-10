// LogLens AI Academy — lesson catalogue and full lesson bodies.
export const CATALOGUE = [
  { slug: 'what-is-log-anomaly-detection', title: 'What log anomaly detection actually is', level: 'Foundations', mins: 9, ready: true },
  { slug: 'log-templates', title: 'Log templates and why they matter', level: 'Foundations', mins: 8, ready: true },
  { slug: 'observability-bill-grows-faster-than-traffic', title: 'Why your observability bill grows faster than your traffic', level: 'Cost', mins: 8, ready: true },
  { slug: 'reading-an-incident', title: 'Reading an incident: evidence, hypotheses, confidence', level: 'Investigation', mins: 10, ready: true },
  { slug: 'deterministic-vs-ml-detection', title: 'Deterministic vs machine-learning detection', level: 'Foundations', mins: 9, ready: true },
  { slug: 'air-gapped-monitoring', title: 'Monitoring in air-gapped and regulated environments', level: 'Deployment', mins: 10, ready: true },
  { slug: 'self-hosted-observability-guide', title: 'Self-hosted observability: a practical guide', level: 'Deployment', mins: 12, ready: true },
  { slug: 'what-self-healing-should-mean', title: 'What "self-healing" should and should not mean', level: 'Operations', mins: 8, ready: true },
  { slug: 'monitoring-in-the-ai-era', title: 'What monitoring is, why we need it, and how it changes in the AI era', level: 'Foundations', mins: 9, ready: true },
];

export const LESSONS = {
  'observability-bill-grows-faster-than-traffic': {
    description: 'Log volume grows faster than traffic because of fan-out, retries, verbosity and duplication. Learn where the cost comes from and how to measure it.',
    lede: 'Traffic doubled. The logging bill tripled. That gap is not bad luck — it is structural, and once you can see the structure you can do something about it.',
    diagram: 'bill',
    takeaways: [
      'Log volume scales with traffic multiplied by fan-out, verbosity and failure rate — so it grows faster than traffic.',
      'Failures are the most expensive moments: retries and error storms multiply volume exactly when you can least afford noise.',
      'Most volume is a small number of repeated templates. Measure that first.',
      'Sampling and dropping save money by losing evidence. Detecting first and forwarding less keeps the evidence.',
      'Any reduction claim should come from your own logs, measured — not from a vendor’s average.',
    ],
    sections: [
      { h: 'The puzzle', ps: [
        'Most engineering teams have had the same uncomfortable conversation with finance. Requests grew by some healthy percentage over the year, the business is happy, and then the observability invoice arrives having grown by a much larger percentage. Nobody turned on anything new. Nobody did anything obviously wrong. The bill simply outran the traffic.',
        'It is tempting to treat this as a pricing problem and go looking for a cheaper vendor. Sometimes that helps for a quarter. But the underlying cause is not the price per gigabyte — it is the number of gigabytes, and that number is driven by the shape of your system far more than by the number of users hitting it. This lesson explains that shape, shows how to measure it on your own logs, and compares the ways teams try to bend the curve.',
      ] },
      { h: 'Volume is traffic multiplied by everything else', ps: [
        'A useful first approximation is that log volume is the product of several factors: requests per second, times the number of services each request touches, times the lines each service writes per request, times the average size of a line, times a failure multiplier. Traffic is only the first term. Every other term tends to grow on its own as a system matures.',
        'Fan-out grows as a monolith is split into services. A request that used to produce three log lines in one process now produces three lines in each of eight services, plus the lines the gateway, the service mesh and the queue write about it. Verbosity grows because every incident ends with someone adding more logging so the next one is easier to diagnose, and almost nobody removes it afterwards. Line size grows as structured logging adds fields — trace identifiers, tenant identifiers, feature flags, full request context.',
        'Multiply those together and a doubling of traffic can easily become a tripling or quadrupling of bytes. None of the individual changes looked expensive when it was made. Each was a reasonable engineering decision. The cost is in the product.',
      ] },
      { h: 'Failures are the most expensive moments', ps: [
        'The failure multiplier deserves its own section, because it is the term that makes logging costs spiky rather than merely high. When something goes wrong, healthy systems become very talkative. Clients retry, and each retry is logged by every hop it passes through. Circuit breakers open and log that they opened. Health checks fail and log every attempt. Stack traces — often dozens of lines each — appear at every layer that catches and re-raises an exception.',
        'This is why a single fault can produce hundreds of alerts and a very large burst of volume. In one public dataset we examined, a single fault produced 299 separate alerts, 126 of which were the same repeated message. The cost of an incident is therefore paid twice: once in engineering time, and once in ingest. And because the noise arrives exactly when people are trying to read the logs, it makes the incident itself harder to resolve.',
      ] },
      { h: 'Pricing models amplify the shape', ps: [
        'Hosted platforms typically charge along several dimensions at once: bytes ingested, bytes indexed for search, and how long data is retained. Some add charges for high-cardinality fields or for rehydrating archived data. Each dimension is reasonable on its own, but they compound. A line that is ingested, indexed and retained for thirty days is paid for three times.',
        'The important point is not which vendor is cheaper. It is that every pricing model is, in the end, a function of volume. Reducing what you send reduces every term. Negotiating the rate reduces one.',
      ] },
      { h: 'Most of the volume is a handful of templates', ps: [
        'If you strip the variable parts out of every log line — timestamps, identifiers, durations, user IDs — you are left with its template: the fixed shape that the code wrote. A service that emits millions of lines a day usually has only a few hundred distinct templates, and a very small number of them account for most of the bytes.',
        'This is the single most useful fact for cost work. It means the question "where is our volume going?" has a short, concrete answer. It is usually a health check, a per-request debug line someone forgot to downgrade, a retry loop, or a chatty dependency. Fixing three or four templates at the source can matter more than any amount of downstream optimisation.',
      ] },
      { h: 'How to measure it on your own logs', ps: [
        'You do not need a vendor to run this analysis, and you should not trust a reduction figure that was not measured on your data. Take a representative window — a normal day and a day that included an incident — and build a template census: for each template, count the lines and the bytes, and note which service wrote it.',
        'Sort by bytes. Look at the top twenty templates and ask three questions of each. Does anyone ever read this line? Would we miss it during an incident? Does it carry information that is not already in another line? You will typically find that a large share of bytes belongs to lines that are never read, and that during an incident the share belonging to repeated error lines rises sharply. Those two numbers — steady-state waste and incident amplification — are your real cost profile.',
        'LogLens AI Core does the template mining part of this for free: run it over a log file and it reports the templates it found and how often each occurred. That is enough to produce the census without sending anything anywhere.',
      ] },
      { h: 'Ways to bend the curve, and what each one costs', ps: [
        'Fixing at the source is the cleanest option: downgrade or delete the noisy line in code. It is also the slowest, because it needs a code change in every team that owns a noisy service, and it does nothing about failure amplification.',
        'Sampling keeps a fraction of lines — one in ten, say. It cuts cost predictably but loses evidence randomly. The line you needed during an incident has a nine-in-ten chance of not being there.',
        'Dropping by rule removes whole categories, such as debug lines or health checks. It is effective for steady-state waste and dangerous for anything that might matter later, because the data is gone.',
        'Tiered storage keeps everything but moves older data to cheaper storage. It helps with retention cost but not with ingest, and rehydrating data during an incident can be slow or expensive.',
        'Detecting first, then forwarding less, is the approach LogLens AI takes. Every line is read locally and kept in a local store; detection and incident grouping happen before anything is sent; only a fraction is forwarded to the existing vendor, together with an audit of what was held back and why. Nothing is lost, because the complete record stays on your own disk, and the vendor keeps doing the jobs it is good at.',
      ] },
      { h: 'A worked example', ps: [
        'Consider a checkout system with a gateway, a checkout service, a payments service and a Postgres database, each writing in a different format. On a normal day, the gateway writes one JSON line per request, checkout writes a logfmt line per order, payments writes a plain-text line per charge, and Postgres writes syslog lines for slow statements. A template census shows that a gateway health-check line and a payments debug line account for a large share of bytes and are never read.',
        'Then the database connection pool is exhausted. Within seconds, every service starts logging errors and retries. Naive alerting fires once per error line. Volume spikes; alerts number in the hundreds. With detection running locally first, those hundreds of lines fold into one incident with a cited explanation, and the forwarded stream carries the incident and its evidence rather than every repetition. [Measured reduction for this scenario: to be published from the benchmark repository.]',
      ] },
      { h: 'What to do next', ps: [
        'Start by measuring. Build the template census on a normal day and an incident day, and write down the two numbers that matter: what share of bytes is never read, and how much volume multiplies during a failure. Those numbers tell you whether your problem is waste, amplification, or both — and therefore which of the options above is worth the effort.',
        'If you want a second opinion on your own numbers, the free log-cost audit does exactly this analysis, without your logs ever leaving your machines.',
      ] },
    ],
  },

  'monitoring-in-the-ai-era': {
    description: 'What monitoring is, why every production system needs it, and how it is changing as AI models and agents become part of the systems we run.',
    lede: 'Monitoring is how a system tells you the truth about itself. As more of our systems include models and agents that do not behave the same way twice, that truth becomes more valuable — and harder to get.',
    diagram: 'eras',
    takeaways: [
      'Monitoring exists to shorten the time between something going wrong and someone understanding why.',
      'Metrics say that something is wrong; logs and traces say why. Mature teams use all three.',
      'AI components are non-deterministic, so the monitoring around them must be deterministic and replayable.',
      'AI agents are becoming consumers of monitoring data. Give them compact, cited evidence, not raw logs.',
      'The more autonomous a system becomes, the more important a human approval step is before it changes production.',
    ],
    sections: [
      { h: 'What monitoring is', ps: [
        'Monitoring is the practice of continuously collecting signals from a running system and turning them into knowledge about whether it is healthy. The signals are usually grouped into three kinds. Metrics are numbers sampled over time: requests per second, error rate, memory in use. Logs are the lines a program writes about what it is doing. Traces follow a single request as it moves through many services.',
        'Each kind answers a different question. Metrics are cheap and fast and tell you that something has changed. Traces tell you where in a chain of services time is being spent. Logs carry the detail — the error message, the identifier, the stack trace — that tells you why. A monitoring setup is useful to the extent that it moves you quickly from "something is wrong" to "this is what is wrong".',
      ] },
      { h: 'Why every production system needs it', ps: [
        'Software in production fails in ways that testing does not predict, because production contains things tests do not: real traffic patterns, real data, real neighbours on the same hardware, and real dependencies that change without warning. A system without monitoring is not a system without failures; it is a system whose failures are discovered by users.',
        'The value of monitoring is measured in time. Every minute between a fault starting and someone understanding it is a minute of lost revenue, broken trust, or, in regulated industries, a reportable event. Good monitoring shortens detection; great monitoring shortens diagnosis. The second is harder and worth more.',
        'There is also a quieter benefit: monitoring is a record. When an auditor, a regulator or a customer asks what happened last Tuesday, the answer comes from the same data. That turns monitoring from an operational tool into an evidential one — and evidence has stricter requirements than dashboards do.',
      ] },
      { h: 'How we got here', ps: [
        'Early monitoring was mostly checks: is the host up, is the disk full, does this port answer? Tools polled servers and raised an alarm when a threshold was crossed. This worked when a system was a handful of long-lived machines.',
        'As systems became fleets of short-lived instances and then hundreds of microservices, checks were not enough. Time-series metrics and dashboards took over, followed by centralised log platforms and distributed tracing. The word observability became popular to describe the goal: being able to ask new questions of a system without shipping new code.',
        'That era solved visibility and created two new problems. The first is cost, because collecting everything from everywhere is expensive. The second is noise: when every signal can alert, alerts multiply until people stop reading them. A single fault can easily produce hundreds of alerts for the same underlying cause.',
      ] },
      { h: 'What changes when systems include AI', ps: [
        'Language models and other machine-learning components are now ordinary parts of production systems. They differ from traditional code in one important way: the same input does not always produce the same output. Temperature, sampling, model updates and retrieved context all introduce variation.',
        'That changes what monitoring has to do. It is no longer enough to know that a request succeeded; you need to know what the model was given, what it returned, how long it took, what it cost, and whether the output was acted on. Failures are often silent — a plausible but wrong answer looks exactly like a correct one in a latency graph. Cost is volatile, because token usage varies per request.',
        'The more of a system is non-deterministic, the more valuable it becomes for the monitoring itself to be deterministic. If your detection layer is also a model that may answer differently tomorrow, you cannot replay an incident and get the same conclusion. An auditor cannot re-run last Tuesday. Deterministic detection — the same logs always producing the same incidents — becomes the fixed reference point against which variable components are judged.',
      ] },
      { h: 'Agents become consumers of monitoring', ps: [
        'A newer shift is that AI agents are starting to read monitoring data themselves: summarising incidents, proposing causes, drafting tickets. This is genuinely useful, and it raises two practical questions.',
        'The first is what to give them. Raw logs are large, repetitive and full of sensitive values. Passing them to a model is slow, expensive and, in many environments, not permitted. A better input is a compact digest of an incident: the grouped signals, the first occurrence, the affected services, and citations back to the exact source lines. The agent reasons over evidence; a human can follow every claim back to a line.',
        'The second is where the model runs. In regulated, private and air-gapped environments, sending logs to a hosted model is not an option. Monitoring in this era therefore needs to work completely with every model switched off, and to run any model it does use on the organisation’s own hardware.',
      ] },
      { h: 'Autonomy needs a gate', ps: [
        'As agents become capable of proposing fixes, there is pressure to let them apply those fixes too. Automatic remediation sounds efficient, and for a narrow class of well-understood actions it can be. For most changes to production, it is a risk: a confident but wrong model can turn a small incident into a large one, and in regulated environments an unapproved change can itself be a compliance failure.',
        'The pattern that holds up is propose, then approve. The system drafts the remediation — a ticket written from the incident, or a pull request for a code-level cause — and a human reviews and approves it. The draft carries its evidence, so review is fast. Nothing changes until a person decides. This keeps the speed benefit of automation while keeping accountability where it belongs.',
      ] },
      { h: 'A practical checklist', ps: [
        'If you are designing monitoring for systems that include AI components, a few principles go a long way. Keep detection deterministic so that incidents can be replayed. Log model inputs, outputs, latency and token cost alongside ordinary application logs, with sensitive values handled deliberately. Group related signals into incidents rather than alerting on every line. Give agents cited digests rather than raw data. Run models locally where data cannot leave. And put a human approval step in front of any change to production.',
        'LogLens AI is built around these principles — it is used as the worked example throughout the Academy — but they apply whatever tools you choose. The goal of monitoring has not changed: shorten the time between something going wrong and someone understanding why. What has changed is how much of the system is unpredictable, and how much more the monitoring itself needs to be trustworthy.',
      ] },
    ,
    {"h":"Key terms","ps":["Metric: a number sampled over time, such as error rate. Log: a line a program writes about what it did. Trace: the path of one request across services. Determinism: the property that the same input always gives the same output. Evidence digest: a compact, cited summary of an incident that tools and agents can query instead of raw logs."]}
  ],
  },
  "what-is-log-anomaly-detection": {
    "description": "Log anomaly detection explained from first principles: what counts as an anomaly in logs, the main families of detectors, and how to judge whether a tool is any good.",
    "lede": "Every system writes a diary. Log anomaly detection is the discipline of reading that diary fast enough, and carefully enough, to notice the entry that matters before a customer does.",
    "flow": {
      "aria": "Diagram: raw lines are parsed, reduced to templates, scored against what is normal, grouped into incidents and explained.",
      "caption": "The shape of almost every log anomaly detector, whatever it is called.",
      "steps": [
        {
          "k": "01",
          "t": "Raw lines",
          "d": "Text in many formats"
        },
        {
          "k": "02",
          "t": "Parse",
          "d": "Time, level, source, message"
        },
        {
          "k": "03",
          "t": "Template",
          "d": "Shape with variables removed"
        },
        {
          "k": "04",
          "t": "Score",
          "d": "Compared with normal"
        },
        {
          "k": "05",
          "t": "Group & explain",
          "d": "One incident, one reason"
        }
      ]
    },
    "takeaways": [
      "An anomaly is a departure from what is normal for this system, not a line that contains the word ERROR.",
      "Most useful detectors work on templates — the fixed shape of a line — rather than raw text.",
      "There are four broad signals: frequency, novelty, absence and degradation. Good tools cover all four.",
      "Detection is only half the job. Grouping related anomalies into one incident is what makes the output readable.",
      "Judge a detector by precision, recall and whether it can explain itself, on data that resembles yours."
    ],
    "sections": [
      {
        "h": "Logs are a diary nobody reads",
        "ps": [
          "A busy service can write millions of log lines a day. Almost all of them say the same few things: a request arrived, a query ran, a job finished. Buried among them are the lines that describe something going wrong — a connection refused, a retry that never succeeds, a process that quietly stopped writing anything at all. Humans cannot read at that rate, so for most of the day nobody reads the logs. They are opened after an incident, when someone is already in trouble and searching backwards.",
          "Log anomaly detection turns that around. Instead of waiting for a person to ask a question, software reads every line as it arrives and raises its hand when something is unusual. The goal is not to replace the engineer who investigates; it is to make sure the investigation starts earlier, and starts in the right place."
        ]
      },
      {
        "h": "What an anomaly actually is",
        "ps": [
          "The intuitive definition — an anomaly is an error — is wrong in both directions. Many systems log errors constantly as part of normal operation: a health check that fails once a minute, a cache miss logged at WARN, a client that disconnects rudely. Alerting on every error produces noise that teams learn to ignore. Meanwhile, some of the most serious failures produce no error lines at all. A payment processor that silently stops processing writes nothing; the absence is the signal.",
          "A better definition is that an anomaly is a meaningful departure from what is normal for this particular system. That makes the detector responsible for learning what normal looks like — which lines appear, how often, in what order, with what values — and for noticing when reality drifts away from it. It also explains why the same line can be ordinary in one service and alarming in another."
        ]
      },
      {
        "h": "Templates: the trick that makes it tractable",
        "ps": [
          "Two lines such as \"user 4512 logged in from 10.0.3.7\" and \"user 88 logged in from 10.0.9.1\" are different strings but the same event. If a detector treated every unique string as unique, it would see millions of distinct things and learn nothing. Template mining solves this by separating the fixed part of a line from its variables, producing a template such as \"user <*> logged in from <*>\".",
          "Once lines are reduced to templates, a log stream that looked like an endless river of text becomes a manageable set of a few hundred event types, each with a count over time. That is something statistics can reason about. Nearly every serious log anomaly detector, open source or commercial, does some version of this step first. The lesson on log templates goes into how it works and where it breaks."
        ]
      },
      {
        "h": "The four families of signal",
        "ps": [
          "Frequency anomalies are changes in how often a template appears: a sudden spike in timeouts, or a drop in successful logins. Novelty anomalies are templates that have never been seen before, or that are extremely rare — the first appearance of a new stack trace is often the earliest sign of a bad deploy. Absence anomalies are things that should have happened and did not: a heartbeat that stops, a nightly job that never logs its completion, a sequence of steps where one step is missing.",
          "Degradation anomalies hide inside the variables. A template like \"query took <*> ms\" may appear at a perfectly normal rate while the number inside it creeps from 40 to 4,000. A detector that only counts templates will miss it; one that also tracks numeric fields will not. Mature tools combine all four families, because real incidents usually show up in more than one at once, and agreement between signals is a strong hint that something is genuinely wrong."
        ]
      },
      {
        "h": "From anomalies to incidents",
        "ps": [
          "A single fault rarely produces a single anomaly. A database running out of connections causes errors in every service that talks to it, retries in the clients, timeouts at the gateway and a drop in completed orders. A detector that reports each of those separately has technically succeeded and practically failed: the on-call engineer now has two hundred alerts and still has to work out that they are one problem.",
          "Grouping is therefore part of detection, not an optional extra. Good systems cluster anomalies that start close together in time, share services or share identifiers, collapse repeats of the same template into one family with a count, and present the result as a small number of incidents. In LogLens AI, used here as the worked example, a measured public-dataset fault that produced 299 naive alerts becomes one incident with the evidence attached."
        ]
      },
      {
        "h": "Statistical, machine-learning and deterministic approaches",
        "ps": [
          "Detectors differ in how they decide what is unusual. Statistical approaches keep counts and distributions per template and flag values far outside the expected range. Machine-learning approaches train models — sometimes deep sequence models — to predict the next line or embed lines in a vector space and flag those that land far from their neighbours. Both can work well. The important practical difference is whether the same input always produces the same output.",
          "If detection is deterministic, an auditor can replay last Tuesday and get exactly the same result, and an engineer can trust that a change in output means a change in the system rather than a change in the model. That property matters most in regulated environments and in post-incident review. The lesson on deterministic versus machine-learning detection compares the two in detail."
        ]
      },
      {
        "h": "How to judge a detector",
        "ps": [
          "Ask three questions. First, precision: of the things it flags, how many are real problems? Low precision trains people to ignore it. Second, recall: of the real problems, how many does it catch? Low recall means it fails exactly when you need it. Third, explanation: when it flags something, can it tell you why in a sentence a tired engineer can act on at three in the morning?",
          "Measure on data that resembles yours. Public datasets such as those in the Loghub collection are useful because results can be reproduced, but they are not your system. Run any candidate tool on a week of your own logs, including a week that contained a known incident, and see whether it finds that incident, how much else it reports, and whether its reasons make sense. That exercise teaches more than any benchmark table, including ours."
        ]
      }
    ,
    {"h":"Common misconceptions","ps":["\"We already have alerts\" is the most common objection. Threshold alerts on metrics catch the failures you predicted; anomaly detection on logs catches the ones you did not. The two complement each other. Another misconception is that anomaly detection requires machine learning. Many effective detectors are statistical and deterministic, which makes them easier to explain and to audit."]}
  ,
    {"h":"Key terms","ps":["Anomaly: a meaningful departure from what is normal for a particular system. Baseline: the learned picture of normal — which templates appear, how often, with what values. Template: a log line with its variables masked, representing one event type. Novelty: the first appearance of a template, often the earliest clue after a change. Absence: something that should have been logged and was not, such as a missed heartbeat.","Precision: the share of flagged items that are real problems. Recall: the share of real problems that were flagged. F1: a single score that balances the two. Incident: a group of related anomalies presented as one problem with a start time, affected services and an explanation. Each of these terms reappears throughout the Academy, so it is worth being precise about them now."]}
  ]
  },
  "log-templates": {
    "description": "What log templates are, how template mining works, why detection runs on templates rather than raw text, and the edge cases that trip parsers up.",
    "lede": "A million log lines usually say a few hundred things. A template is one of those things with the specifics taken out — and learning to see logs as templates is the single most useful idea in log analysis.",
    "flow": {
      "aria": "Diagram: three raw lines with different user IDs and addresses are masked into a single template with placeholders, which then gets a count over time.",
      "caption": "Variables are masked; what remains is the event type.",
      "steps": [
        {
          "k": "line",
          "t": "user 4512 login from 10.0.3.7",
          "d": "raw"
        },
        {
          "k": "line",
          "t": "user 88 login from 10.0.9.1",
          "d": "raw"
        },
        {
          "k": "mask",
          "t": "user <*> login from <*>",
          "d": "template"
        },
        {
          "k": "count",
          "t": "× 18,402 today",
          "d": "statistics"
        }
      ]
    },
    "takeaways": [
      "A template is the constant part of a log line; the variables are masked out.",
      "Template mining turns an unbounded stream of strings into a few hundred countable event types.",
      "Counting templates over time is what makes spikes, drops, rare events and new events detectable.",
      "Masking rules matter: under-masking explodes the template count, over-masking hides real differences.",
      "Templates make results explainable, because every finding can point at a readable event type and its source lines."
    ],
    "sections": [
      {
        "h": "The problem with raw text",
        "ps": [
          "Treat each log line as a unique string and you have nothing to reason with. Every line carries a timestamp, most carry an identifier, many carry an address, a duration or a byte count. Two lines describing exactly the same event almost never match character for character. A system that tries to learn \"normal\" from raw strings sees an infinite vocabulary and learns that everything is unusual.",
          "Search engines get around this by indexing words, which is good for finding a needle you already know about. Anomaly detection needs something different: a way to recognise that two lines are instances of the same kind of event, so that it can count how often that event happens and notice when the count, the order or the values change."
        ]
      },
      {
        "h": "What a template is",
        "ps": [
          "A template is a log line with its variable parts replaced by placeholders. \"Connection to 10.0.4.12:5432 timed out after 5000 ms\" and \"Connection to 10.0.7.3:5432 timed out after 3000 ms\" share the template \"Connection to <*> timed out after <*> ms\". The template is the event type; the masked values are its parameters.",
          "Developers create these templates implicitly every time they write a logging call with a format string. Template mining reverses the process, recovering the format string from the output without access to the source code. Done well, a service that writes millions of lines a day reduces to a few hundred templates, each meaningful to a human reading it."
        ]
      },
      {
        "h": "How template mining works",
        "ps": [
          "Most practical miners work in a single streaming pass. Each incoming line is tokenised, obvious variables are masked with rules — numbers, hexadecimal identifiers, IP addresses, UUIDs, paths, timestamps — and the result is compared with existing templates of the same length and similar leading tokens. If it is close enough to an existing template, positions that differ become placeholders; if not, a new template is created. Tree-structured approaches such as Drain popularised this because they are fast and need no training data.",
          "The mask-first step matters more than it looks. Strong masking rules mean the clustering step has less work to do and makes fewer mistakes. In LogLens AI, used as the worked example, the lensd engine exposes this step directly: running it with the mask command shows the template each line reduces to, which is a useful sanity check before trusting any detector built on top."
        ]
      },
      {
        "h": "What templates make possible",
        "ps": [
          "Once you have templates, the log stream becomes a set of time series. You can count each template per minute and notice a spike or a drop. You can notice the first ever appearance of a template, which is often the earliest sign of a bad deployment. You can notice a template that normally appears every minute and has gone quiet. You can learn which templates usually follow which, and notice when a step is skipped.",
          "Templates also carry their variables, and those can be tracked too. A query-duration template whose numbers drift upward is a degradation signal even if its rate is unchanged. None of this is possible on raw text, and all of it is cheap on templates. That is why template mining is the first stage of nearly every serious log analysis pipeline."
        ]
      },
      {
        "h": "Where template mining goes wrong",
        "ps": [
          "Under-masking is the common failure: a variable that the rules did not recognise, such as a customer name or a free-text field, leaks into the template and creates thousands of near-identical templates that should be one. The symptom is a template count that keeps growing without limit. Over-masking is the opposite failure: masking something that is actually meaningful, such as an error code or an HTTP status, so that \"status 200\" and \"status 500\" become the same event.",
          "Multi-line entries, such as stack traces, need to be joined before mining or each frame becomes its own template. Mixed formats in one stream — JSON from one service, plain text from another — need format detection first. A useful habit is to look at the top fifty templates for a new log source before trusting any alerts built on them; if they do not read like sensible event types, fix the parsing first."
        ]
      },
      {
        "h": "Templates and explanation",
        "ps": [
          "The final benefit is the easiest to overlook. When a detector flags something, an engineer needs to know what it saw. \"Anomaly score 0.93 on vector 4182\" is not actionable. \"The template connection to <*> timed out appeared 126 times in two minutes, against a normal rate of zero\" is. Templates are readable, so findings built on them can be explained in plain language and traced to the exact source lines.",
          "That traceability is also what makes detection auditable. If every finding points at templates and lines, a reviewer can check the reasoning by hand. If detection is also deterministic, the same logs will always produce the same templates and the same findings, which is the property regulated teams need. The next step is to learn how those findings are grouped and read, covered in the lesson on reading an incident."
        ]
      }
    ,
    {"h":"A worked example","ps":["Take three lines from a payment service: \"charge ch_81 authorised amount=42.10\", \"charge ch_93 authorised amount=7.99\" and \"charge ch_12 failed: upstream 503\". Masking identifiers and numbers gives two templates: \"charge <*> authorised amount=<*>\" and \"charge <*> failed: upstream <*>\". Over a normal hour the first appears thousands of times and the second a handful. When the second jumps to hundreds per minute, a frequency detector fires. When its first ever appearance coincides with a deploy, a novelty detector fires earlier still. When the amount variable in the first template suddenly drops to zero for every charge, a degradation detector notices something no error message would have said.","Notice what the templates gave you: three readable event types, each with a rate and a set of values, and a direct path back to the raw lines that produced them."]},
    {"h":"Practical habits","ps":["Keep log formats stable; changing a message string changes its template and resets its history. Put variables at the end of messages where possible. Use structured fields for identifiers. Log one event per line. These small habits make every downstream tool, including humans with grep, more effective.","When adding a new service, run a template miner over a day of its logs and review the top templates with the team that owns it. That half-hour conversation usually finds noisy messages worth removing, missing messages worth adding, and at least one variable that the masking rules need to learn about."]}
  ,
    {"h":"Key terms","ps":["Token: one word-like unit of a log line after splitting on spaces and punctuation. Mask: a rule that replaces a variable token, such as a number or an IP address, with a placeholder. Placeholder: the <*> marker standing in for a variable. Template: the sequence of constant tokens and placeholders that defines an event type. Template count: how many distinct templates a source produces, a useful health check for parsing.","Parameter: a value extracted from a placeholder position, which can itself be tracked for degradation. Format detection: recognising whether a line is JSON, logfmt, syslog or plain text before parsing it. Multi-line entry: a single event spread over several lines, such as a stack trace, which must be joined before mining. Knowing these terms makes it much easier to diagnose why a detector is noisy or blind."]}
  ]
  },
  "reading-an-incident": {
    "description": "How to read an incident report: the evidence, the hypotheses, what confidence means, and how to move from a grouped alert to a cause you can defend.",
    "lede": "An incident report is an argument. It claims that something went wrong, proposes why, and shows its working. Reading it well means checking the working, not just the conclusion.",
    "flow": {
      "aria": "Diagram: an incident card leads to evidence lines, then ranked hypotheses with supporting and contradicting lines, then a decision.",
      "caption": "Read from evidence to hypothesis to decision, never the other way round.",
      "steps": [
        {
          "k": "01",
          "t": "Incident",
          "d": "What, where, since when"
        },
        {
          "k": "02",
          "t": "Evidence",
          "d": "The lines that triggered it"
        },
        {
          "k": "03",
          "t": "Hypotheses",
          "d": "Ranked, each with for and against"
        },
        {
          "k": "04",
          "t": "Confidence",
          "d": "How well the evidence fits"
        },
        {
          "k": "05",
          "t": "Decision",
          "d": "A human acts"
        }
      ]
    },
    "takeaways": [
      "Start with the timeline: the first signal is usually closer to the cause than the loudest one.",
      "Evidence is the source lines; everything else is interpretation built on them.",
      "A good hypothesis lists what supports it and what contradicts it.",
      "Confidence describes how well a hypothesis fits the evidence, not how likely the fix is to work.",
      "The decision belongs to a person, who should be able to defend it from the evidence alone."
    ],
    "sections": [
      {
        "h": "What an incident is",
        "ps": [
          "An incident is a group of related anomalies presented as one problem. It has a start time, a set of affected services, a severity and, ideally, a short description in plain language. It exists because a single fault produces many symptoms, and reading two hundred symptoms one at a time is how teams lose the first hour of an outage.",
          "An incident is not yet a diagnosis. It says \"these things went wrong together, starting here\". The work of reading it is to go from that grouped observation to a cause you can act on, and to be able to explain afterwards why you believed it."
        ]
      },
      {
        "h": "Start with the timeline",
        "ps": [
          "The loudest symptom is rarely the cause. When a database runs out of connections, the gateway logs thousands of timeouts and the database logs a handful of refusals. The gateway is louder; the database is earlier. Sort the evidence by first appearance, not by volume, and look hard at whatever started first.",
          "Look also at what changed shortly before the first signal: a deploy, a configuration change, a traffic shift, a new template that had never appeared before. New templates in the minutes before an incident are among the most valuable clues in any log, because they often describe the change that caused it."
        ]
      },
      {
        "h": "Evidence: the only ground truth",
        "ps": [
          "Evidence is the set of source lines that triggered the anomalies, with their timestamps, services and templates. Everything else in an incident report — the title, the severity, the hypotheses — is interpretation built on top of those lines. When interpretations disagree, go back to the lines.",
          "Good tooling makes this easy by citing evidence everywhere: every claim points at a file and line number you can open. If a report makes a claim you cannot trace to a line, treat it as a suggestion rather than a finding. This matters doubly when a language model has written part of the report, because fluent text is not the same as supported text."
        ]
      },
      {
        "h": "Hypotheses: for and against",
        "ps": [
          "A hypothesis is a candidate explanation: \"payments is holding database connections on its error path\". A useful hypothesis comes with the evidence that supports it and the evidence that contradicts it. The second list is the one people skip, and it is the one that prevents confident mistakes.",
          "In the worked example used throughout the Academy, LogLens AI ranks hypotheses deterministically and shows both lists for each. A hypothesis with strong support and no contradictions deserves attention first. A hypothesis with strong support and one clear contradiction — such as upstream errors that appear only after the database errors — is probably a consequence rather than a cause."
        ]
      },
      {
        "h": "What confidence means, and what it does not",
        "ps": [
          "Confidence is a measure of how well a hypothesis fits the available evidence. A confidence of 0.91 means the evidence lines up well with that explanation and poorly with the alternatives considered. It does not mean there is a 91 per cent chance the proposed fix will work, and it does not account for causes the system had no evidence about.",
          "Treat confidence as a ranking aid, not a verdict. When the top two hypotheses are close, the honest reading is \"we do not yet know\", and the right action is to collect more evidence — a metric, a trace, a question to the team that deployed last — before acting."
        ]
      },
      {
        "h": "From reading to deciding",
        "ps": [
          "The final step is a decision made by a person: roll back, scale up, fix forward, or wait and watch. Write down which evidence you relied on. If the decision turns out wrong, the review can then ask whether the evidence was misleading or the reading was, which are different lessons.",
          "Tools can draft the next step — a ticket, a pull request — but should not take it. The lesson on what self-healing should mean explains why that boundary is a feature, especially in regulated environments where every change to production needs an accountable human."
        ]
      },
      {
        "h": "A practice routine",
        "ps": [
          "Take a past incident your team already understands. Feed the logs from that window into a detector and read its report cold, as if you did not know the answer. Note where the timeline pointed, which hypothesis ranked first, and whether its supporting lines were the ones your team actually used. Do this a few times and you will learn both how to read reports and how far to trust the tool producing them."
        ]
      }
    ,
    {"h":"A worked example","ps":["Suppose an incident groups 214 alerts across gateway, checkout, payments and postgres, starting at 14:02:13. Sorted by first appearance, the earliest line is a postgres refusal: remaining connection slots are reserved. Payments errors follow 180 milliseconds later, checkout failures after that, and gateway 502s last. The loudest service is gateway; the earliest is postgres.","Three hypotheses are offered. The top one says payments holds database connections on its error path, supported by connection-acquisition timeouts in payments and the postgres refusals, with no contradicting lines. The second blames the upstream payment provider, supported by upstream 503 messages in checkout but contradicted by the fact that every 503 appears after the database errors. The third blames a gateway timeout setting and is contradicted by normal gateway latency until payments failed. Reading the for-and-against lists makes the ranking easy to accept, and easy to explain to the rest of the team."]},
    {"h":"Common mistakes","ps":["Acting on the title without reading the evidence. Treating the top hypothesis as proven when its confidence is barely above the second. Ignoring contradicting lines because the story is satisfying. Fixing the loudest symptom and declaring victory while the cause continues. Each of these is avoidable with one habit: before acting, say out loud which lines support your decision and which lines argue against it.","Afterwards, write the incident review from the same evidence. If the tool, the responders and the review all point at the same lines, the reasoning was sound even if the outcome was painful."]}
  ,
    {"h":"Where to go next","ps":["To practise these skills, pair this lesson with Log templates and why they matter, which explains where the evidence lines come from, and with What self-healing should and should not mean, which picks up where reading ends: deciding what to change and who approves it. If you want to see the whole chain end to end, the How it works page walks through sources, engine, evidence and incident in the 3D model of LogLens AI."]},
    {"h":"Key terms","ps":["First signal: the earliest anomaly in an incident, often closest to the cause. Blast radius: the set of services and users affected. Evidence line: a source log line cited in support of a finding, with its file, line number and timestamp. Hypothesis: a candidate explanation for the incident. Supporting evidence: lines consistent with a hypothesis. Contradicting evidence: lines inconsistent with it.","Confidence: how well a hypothesis fits the available evidence relative to the alternatives, not the probability that a fix will work. Lifecycle state: where an incident stands, from first detection through investigation and mitigation to resolved. Narrative: an optional written summary, sometimes produced by a language model; it should always cite evidence and never replace it. Post-incident review: the written account of what happened and why, built from the same evidence."]}
  ]
  },
  "deterministic-vs-ml-detection": {
    "description": "Deterministic and machine-learning approaches to log anomaly detection compared: accuracy, explainability, auditability, cost and where each one fits.",
    "lede": "Two detectors can flag the same anomaly for very different reasons. Whether the reasoning is fixed and replayable, or learned and probabilistic, decides who can trust it and how.",
    "flow": {
      "aria": "Diagram comparing deterministic detection, where the same input always gives the same output, with machine-learning detection, where output depends on model weights, training data and sometimes randomness.",
      "caption": "Same logs in. Is the same answer guaranteed out?",
      "steps": [
        {
          "k": "in",
          "t": "Same logs",
          "d": "Tuesday 14:00–15:00"
        },
        {
          "k": "det",
          "t": "Deterministic",
          "d": "Same rules → same result, always"
        },
        {
          "k": "ml",
          "t": "Learned model",
          "d": "Result depends on weights and data"
        },
        {
          "k": "audit",
          "t": "Replay",
          "d": "Can an auditor reproduce it?"
        }
      ]
    },
    "takeaways": [
      "Deterministic means the same input always produces the same output, on any machine, at any time.",
      "Machine-learning detectors can find subtle patterns but their output depends on training data and model state.",
      "Explainability and auditability are much easier when detection is deterministic.",
      "Accuracy is an empirical question; measure both kinds on labelled data that resembles yours.",
      "A strong design uses deterministic detection for decisions and optional models only for explanation."
    ],
    "sections": [
      {
        "h": "Two ways to decide what is unusual",
        "ps": [
          "A deterministic detector applies fixed procedures: mine templates, count them, compare counts and values with baselines learned from the data, and combine the results with documented rules. Given the same logs and the same configuration, it produces the same findings every time. A machine-learning detector trains a model — a sequence model predicting the next event, an autoencoder reconstructing windows of logs, or embeddings measuring distance between lines — and flags what the model finds surprising.",
          "The distinction is not \"simple versus clever\". Deterministic systems can be statistically sophisticated, and many use embeddings or clustering as deterministic computations. The real distinction is whether the decision can change when nothing about the input has changed."
        ]
      },
      {
        "h": "What machine learning is good at",
        "ps": [
          "Learned models can capture patterns that are hard to write down: unusual combinations of otherwise normal events, subtle shifts in sequence, semantic similarity between lines that share no words. On some research benchmarks, sequence models have reported strong results, especially when trained on large volumes of labelled data from the same system.",
          "They also have costs. They need training data that represents normal behaviour, and they degrade when the system changes — a new release can look anomalous for days. Retraining changes the output. Some models include randomness, so two runs on the same data can disagree. And when they flag something, the reason is often a score rather than a sentence."
        ]
      },
      {
        "h": "What determinism buys you",
        "ps": [
          "Reproducibility is the headline benefit. An auditor, a regulator or your own post-incident review can re-run last Tuesday and get exactly what the on-call engineer saw. A change in output always means a change in the logs or the configuration, never an invisible change in a model.",
          "Explainability follows naturally. Because the procedure is fixed, every finding can state its reason: this template appeared for the first time, this count tripled, this value drifted past its range. Testability follows too. You can write regression tests for a detector the way you test any other software, and run them in continuous integration with a gate on precision and recall."
        ]
      },
      {
        "h": "Accuracy is an empirical question",
        "ps": [
          "Neither approach is automatically more accurate. Results depend on the data, the labels and the tuning. The honest way to compare is to run both on labelled data — public datasets such as those in the Loghub collection, plus a sample of your own incidents — and look at precision, recall and F1 together, along with how many findings each produces per day.",
          "As a worked example, LogLens AI publishes its results on the Loghub BGL dataset together with the harness to reproduce them, and reports recall alongside precision. Whatever tool you evaluate, prefer published numbers you can re-run over numbers you have to take on trust."
        ]
      },
      {
        "h": "Where language models fit",
        "ps": [
          "Large language models are now part of many observability tools. They are excellent at turning structured findings into readable prose and at answering questions about an incident. They are poor candidates for making the detection decision itself, because their output can vary between runs and they can produce fluent statements that are not supported by the evidence.",
          "A robust pattern is to keep detection and ranking deterministic, and to use a model — ideally running on your own hardware — only to write a narrative that cites the deterministic evidence. That way the model can make the report easier to read without being able to change what the report concludes."
        ]
      },
      {
        "h": "Choosing for your environment",
        "ps": [
          "If you operate in a regulated industry, need to justify alerts to auditors, or cannot send data to a hosted service, deterministic detection is usually the right foundation. If you have abundant labelled data, a stable system and a team to maintain models, learned detectors can add value on top. Many teams end up with both: a deterministic core they can defend, and learned or language-model layers that help humans read the output."
        ]
      }
    ,
    {"h":"A worked comparison","ps":["Imagine the same hour of logs analysed twice, a week apart, by two detectors. The deterministic detector reports the same three incidents both times, with the same reasons, because nothing about the input or configuration changed. The learned detector was retrained in between on newer data; this time it reports two of the three incidents and one new one, and its scores have shifted. Neither result is necessarily wrong, but only the first can be used to answer the question an auditor will ask: \"show me exactly what your system saw on that day\".","Now imagine a genuinely new kind of failure, an odd combination of individually normal events. A learned sequence model may notice it before any rule does. This is why the most practical systems combine approaches: deterministic decisions that can be defended, plus learned or semantic signals that feed into them as documented, reproducible inputs."]},
    {"h":"Operational cost","ps":["Learned detectors carry ongoing costs: collecting and labelling training data, retraining after releases, monitoring for drift, and often specialised hardware. Deterministic detectors carry different costs: tuning baselines and thresholds, and keeping parsing rules current as log formats change. For many teams, the deciding factor is who will maintain the system in two years, and whether they will be able to explain its decisions when it matters.","Whichever you choose, insist on the same evidence: reproducible benchmarks, plain-language reasons for each finding, and a way to run it on your own data before you commit."]},
    {"h":"Questions to ask a vendor","ps":["Will the same logs produce the same result next month? Can I re-run a past window and get identical findings? Does any part of detection depend on a hosted model? What happens to accuracy after a major release of my own software? Can you show precision and recall on a public dataset with a harness I can run? The answers tell you more than any feature list."]}
  ,
    {"h":"Where to go next","ps":["Read next: What log anomaly detection actually is, for the four families of signal any detector should cover; Reading an incident, for how deterministic hypotheses are presented with evidence for and against; and Monitoring in air-gapped and regulated environments, which explains why reproducibility is often a hard requirement rather than a preference. For hands-on practice, the Docs Academy path on proving it works shows how to benchmark a detector on labelled data with a CI gate on F1."]},
    {"h":"Key terms","ps":["Deterministic: the same input and configuration always produce the same output. Stochastic: output can vary between runs because of randomness in training or inference. Baseline: the learned picture of normal behaviour used for comparison. Drift: a change in the system or data over time that makes a learned model less accurate. Retraining: updating a model with new data, which changes its output even on old inputs.","Embedding: a numerical representation of a line or template that places similar items close together; it can be computed deterministically. Reproducibility: the ability to re-run a past analysis and get identical results. Regression test: an automated check that detection results on a known dataset have not changed unexpectedly. CI gate: a rule that fails a build if accuracy falls below a threshold. Explainability: the ability to state, in plain language, why a finding was produced. These are the axes on which any two detectors should be compared."]}
  ]
  },
  "air-gapped-monitoring": {
    "description": "How to monitor systems in air-gapped and regulated environments: constraints, architecture, offline installation and updates, licensing, data residency and audit.",
    "lede": "In an air-gapped environment the monitoring tool cannot phone home, download a model or upload a log. Every assumption a SaaS product makes has to be removed — and what remains has to be provable to an auditor.",
    "flow": {
      "aria": "Diagram: logs, detection, storage and incidents all sit inside a boundary; updates enter only as signed packages carried across; nothing leaves.",
      "caption": "Inside the line: everything. Across the line: signed updates in, nothing out.",
      "steps": [
        {
          "k": "in",
          "t": "Signed package",
          "d": "Carried across, verified"
        },
        {
          "k": "01",
          "t": "Logs",
          "d": "Read where they are"
        },
        {
          "k": "02",
          "t": "Detect & store",
          "d": "Local engine, local disk"
        },
        {
          "k": "03",
          "t": "Incidents",
          "d": "Local people, local tools"
        },
        {
          "k": "out",
          "t": "Nothing leaves",
          "d": "No telemetry, no upload"
        }
      ]
    },
    "takeaways": [
      "Air-gapped means no network path to the internet, in either direction, at any time.",
      "Installation, updates, licensing and models must all work offline.",
      "Data residency is easiest when logs never leave the disks they were written to.",
      "Auditors need reproducible results and a record of who changed what.",
      "Choose tools that are complete with every external integration switched off."
    ],
    "sections": [
      {
        "h": "What air-gapped really means",
        "ps": [
          "An air-gapped network has no path to the public internet. Not a firewall with exceptions, not a proxy for updates — no path. Such networks are common in defence, critical infrastructure, parts of finance and healthcare, industrial control systems and some government research. Many more environments are \"regulated but connected\": they can reach the internet, but policy forbids sending certain data out.",
          "Both share a requirement that breaks most modern monitoring: the tool must do all of its work locally. Products that assume they can upload logs for analysis, fetch model weights at startup, check a licence server or send usage telemetry either fail outright or need exceptions that security teams are right to refuse."
        ]
      },
      {
        "h": "The constraints, listed plainly",
        "ps": [
          "No outbound connections at runtime. No inbound connections from vendors for support. No automatic updates. No cloud language models. Often, no container registry access, so images must be imported by hand. Frequently, strict separation between tenants or projects inside the environment, and data retention rules that require both keeping some records for years and destroying others on demand.",
          "Add to that the human constraints. Change control boards approve every installation and upgrade. Security teams review every binary. Operators may not be specialists in the monitoring tool. Whatever you deploy has to be simple to install from a package, simple to verify, and simple to run."
        ]
      },
      {
        "h": "Architecture that fits",
        "ps": [
          "The architecture that works keeps everything on the inside: the detection engine runs next to the logs, results and history are stored on local disks, and incidents are delivered to people and tools inside the boundary. Ideally the whole thing is one process or one binary with no external database to operate. Every integration that could cross the boundary — chat, ticketing, an external vendor — is off by default and can only point at endpoints inside.",
          "LogLens AI, the worked example in this Academy, was designed for exactly this case: it installs and runs without an internet connection, makes no runtime network calls, keeps its store on the customer's disk and verifies its licence offline. Whatever tool you choose, verify these properties yourself by running it on a machine with networking disabled."
        ]
      },
      {
        "h": "Installing and updating offline",
        "ps": [
          "Offline installation usually means carrying packages across the boundary: wheels for Python tools, images exported to tar files for containers, or signed binaries. Download them on a connected machine, verify checksums and signatures, transfer them by the approved route, and install with the package manager pointed at a local directory rather than a remote index.",
          "Updates follow the same path, so they are slower and must be deliberate. Prefer tools that publish signed releases, keep a changelog that security reviewers can read, and do not require online activation after upgrade. Keep the previous version's package so you can roll back without a second transfer."
        ]
      },
      {
        "h": "Data residency and erasure",
        "ps": [
          "The simplest way to satisfy data residency is never to move the data. Detection that runs where the logs are written, and storage that stays on the same disks, avoids a whole class of questions about where copies live. Where multiple teams or customers share infrastructure, isolate their data with separate encryption keys so that one tenant's data can never be read with another's key.",
          "Erasure is harder than it looks, because backups exist. Cryptographic erase — destroying a tenant's key so that every copy of its encrypted data, including backups, becomes unreadable — is the practical answer, and it is worth asking any vendor whether they support it."
        ]
      },
      {
        "h": "Proving it to an auditor",
        "ps": [
          "Auditors ask two questions: can you show me what the system did, and can you show me why? The first needs records — who installed what, which version ran, which alerts fired, who approved which change. The second needs explanations that a non-specialist can follow and, ideally, the ability to reproduce a past result exactly.",
          "Deterministic detection makes the second question straightforward: re-run the same logs through the same version and you get the same findings. Combine that with a human approval step before anything changes production, and you have a monitoring story that stands up in a regulated review."
        ]
      }
    ,
    {"h":"Licensing without a network","ps":["Commercial tools usually check a licence. In an air-gapped network that check must happen offline: a signed licence file or key verified locally against a public key shipped with the software. Ask vendors exactly what happens when a licence expires. The safest answer is that core detection keeps running and only paid features stop, so a paperwork delay never blinds the operators."]},
    {"h":"Language models inside the boundary","ps":["Language models are increasingly part of monitoring products, usually to summarise incidents or answer questions. In an air-gapped environment a hosted model is not an option. Either the product must be complete with models switched off, or it must support a model running on local hardware. Even then, keep the model out of the decision: let deterministic detection decide what is an incident, and let the model only describe it, with citations to the evidence."]},
    {"h":"A deployment checklist","ps":["Before approving a monitoring tool for an air-gapped or regulated environment, check that it installs from local packages with verifiable signatures; runs with networking disabled; stores data only on disks you control; isolates tenants with separate keys; supports cryptographic erase; keeps detection working if the licence lapses; produces reproducible results; and records who approved every change it proposes. If any answer is \"it depends\", ask for a demonstration on a disconnected machine."]}
  ,
    {"h":"Where to go next","ps":["Read next: Self-hosted observability, a practical guide, for sizing and running the stack once it is approved; Deterministic versus machine-learning detection, for the reproducibility argument in depth; and What self-healing should and should not mean, for keeping a human approval step in front of every production change. The Docs Academy also has a hands-on path for installing LogLens AI offline from wheels and verifying the version before first use, which is a useful dry run for a security review."]},
    {"h":"Key terms","ps":["Air gap: the absence of any network path between an environment and the internet. Data residency: the requirement that data stays within a defined location or jurisdiction. Signed package: software accompanied by a cryptographic signature that proves who built it and that it has not been altered. Offline licence: a licence verified locally without contacting a server. Tenant: an isolated unit of data, typically a team or customer, with its own encryption key.","Cryptographic erase: making data unreadable everywhere, backups included, by destroying the key that encrypts it. Change control: the formal process for approving changes to production. Telemetry: usage data a product sends back to its vendor, which must be absent in air-gapped deployments. Reproducible result: a finding that can be re-created exactly from the same inputs and version. Keeping this vocabulary consistent in security reviews saves weeks of back-and-forth with auditors."]}
  ]
  },
  "self-hosted-observability-guide": {
    "description": "A practical guide to self-hosted observability: what to run, how to size it, how to control cost, and how to combine logs, metrics and traces on your own infrastructure.",
    "lede": "Self-hosting observability is not about saving money on day one. It is about owning your data, your costs and your failure modes — and doing it without building a second product to maintain.",
    "flow": {
      "aria": "Diagram: collect, filter and detect at the edge, store locally with retention rules, visualise and alert, and optionally forward a fraction to an existing vendor.",
      "caption": "A practical self-hosted shape. The forwarding step is optional.",
      "steps": [
        {
          "k": "01",
          "t": "Collect",
          "d": "Agents, files, streams"
        },
        {
          "k": "02",
          "t": "Detect & reduce",
          "d": "Find the signal early"
        },
        {
          "k": "03",
          "t": "Store",
          "d": "Retention by value"
        },
        {
          "k": "04",
          "t": "See & alert",
          "d": "Dashboards, incidents"
        },
        {
          "k": "opt",
          "t": "Forward less",
          "d": "Optional, to your vendor"
        }
      ]
    },
    "takeaways": [
      "Decide why you are self-hosting: control, cost, compliance or all three.",
      "Size for retention and query patterns, not just ingest rate.",
      "Reduce early: detection and deduplication before storage cut cost the most.",
      "Keep the moving parts few; every extra database is another thing to page on.",
      "Self-hosting can sit alongside a vendor rather than replace it."
    ],
    "sections": [
      {
        "h": "Why teams self-host",
        "ps": [
          "Teams self-host observability for three reasons, usually in combination. Control: they want their logs on their own disks and their monitoring to keep working when an external service does not. Cost: hosted pricing that scales with ingested volume grows faster than traffic, as the Academy lesson on observability bills explains. Compliance: some data simply may not leave the organisation, or may not leave the country.",
          "Be explicit about which reason applies, because it changes the design. A cost-driven project should start by reducing volume. A compliance-driven project should start with where data lives and who can read it. A control-driven project should start with reliability of the monitoring itself."
        ]
      },
      {
        "h": "The building blocks",
        "ps": [
          "A self-hosted stack typically has collectors that read logs, metrics and traces from hosts and containers; a processing layer that parses, filters and enriches; storage for each signal type; a query and dashboard layer; and alerting. Open standards such as OpenTelemetry make it easier to swap components without rewriting instrumentation. Prometheus-style metrics stores, log stores and trace stores are all available as open-source projects with active communities.",
          "The catch is operational weight. Each component is a service to deploy, upgrade, back up and monitor. Many teams underestimate this and end up with a fragile stack that fails during exactly the incidents it was meant to help with. Prefer fewer, simpler components, and prefer tools that embed their own storage over tools that require you to run a separate cluster."
        ]
      },
      {
        "h": "Sizing it honestly",
        "ps": [
          "Start from the questions you need to answer and how far back you need to answer them. Ingest rate tells you how much enters per day; retention tells you how much you keep; query patterns tell you how fast it must be searchable. A store sized only for ingest will be overwhelmed by a week of retention or a burst of searches during an incident.",
          "Measure compression and deduplication on your own data before committing to hardware. Logs compress well, and repeated lines deduplicate even better, but the ratios vary widely between systems. Plan for growth and for incidents, which produce many times the normal volume exactly when storage and query performance matter most."
        ]
      },
      {
        "h": "Reduce before you store",
        "ps": [
          "The cheapest log line is the one you never store in a hot, expensive tier. Running detection at the edge — close to where logs are written — lets you keep the complete record in cheap local storage while sending only what matters to expensive systems. Deduplicating repeated lines, collapsing incident families and dropping known noise all reduce volume without losing information.",
          "Reduction must be auditable. If you send less to a downstream system, you should be able to say exactly what was held back and why. In the worked example, LogLens AI Apex keeps the complete record locally and produces an audit of what was forwarded, which lets teams keep their existing vendor while sending it less."
        ]
      },
      {
        "h": "Living alongside a vendor",
        "ps": [
          "Self-hosting is not all or nothing. Many organisations keep a hosted observability vendor for dashboards and on-call workflows the team already knows, and add self-hosted detection and storage in front of it to control what is sent. This avoids a risky migration, preserves existing alerts and lets the team move gradually.",
          "The alternative — ripping out a vendor — is rarely worth the disruption unless the vendor itself is the problem. Start in front of it, measure the effect on volume and on incident quality, and decide later whether anything else needs to change."
        ]
      },
      {
        "h": "Running it well",
        "ps": [
          "Monitor the monitoring. Your observability stack should have its own health checks, ideally reported somewhere that does not depend on it. Test restores of your log store. Practise upgrades in a staging copy. Keep configuration in version control. Write down retention and deletion rules and check they are enforced.",
          "Most of all, keep it small. Every component you add is something to understand at three in the morning. A stack that does slightly less but never falls over will serve you better than an impressive one that needs its own on-call rotation."
        ]
      }
    ,
    {"h":"A minimal starting point","ps":["A small team can start with very little: an open-source detector reading log files on each host, writing incidents to a local report and alerting into the chat tool the team already uses. That alone often catches problems the team was missing, costs nothing in licences and creates no new database to run. Add metrics and traces once you know which questions you cannot yet answer.","Grow deliberately. Each addition should answer a specific question: \"how far back can we search?\" leads to a log store, \"which service is slow?\" leads to tracing. Avoid installing a full stack because a diagram suggested it."]},
    {"h":"Security and access","ps":["Logs contain secrets more often than anyone intends: tokens, personal data, internal hostnames. Self-hosting does not make that safe automatically. Restrict who can read which logs, encrypt stored data, scrub known secret patterns at collection time and keep an access log for the observability system itself. Treat the log store as a sensitive database, because it is one.","Plan retention by value. Keep incident evidence and audit records longer than routine debug output, and make deletion as reliable as storage. Regulations increasingly require both, and self-hosting puts both responsibilities on you."]}
  ,
    {"h":"Where to go next","ps":["Read next: Why your observability bill grows faster than your traffic, for the cost model behind reducing early; Monitoring in air-gapped and regulated environments, if compliance is the main driver; and Log templates and why they matter, which explains the deduplication and reduction steps that make local storage affordable. If you already run a vendor, the Compare pages show how LogLens AI can sit in front of it and send it less while the full record stays on your own disk."]},
    {"h":"Key terms","ps":["Ingest rate: the volume of telemetry arriving per unit time. Retention: how long data is kept, often different per tier and per data type. Hot and cold tiers: fast, expensive storage for recent data and slower, cheaper storage for older data. Deduplication: storing repeated content once. Compression ratio: how much smaller data becomes when compressed, which varies by system and must be measured.","Edge processing: parsing, detecting and reducing data close to where it is produced, before it travels or is stored. Forwarding: sending a selected subset of data to another system, such as an existing vendor. Forwarding audit: a record of what was sent, what was held back and why. OpenTelemetry: an open standard for collecting telemetry, which reduces lock-in. Meta-monitoring: monitoring the health of the observability system itself. Each of these is a lever on cost, reliability or compliance, and a good design is explicit about which levers it pulls."]}
  ]
  },
  "what-self-healing-should-mean": {
    "description": "What \"self-healing\" infrastructure should and should not mean: automation, approval gates, audit trails and why proposing a fix is safer than applying one.",
    "lede": "\"Self-healing\" sounds like a system that fixes itself. In practice, the systems worth trusting propose a fix, show their evidence, and wait for a person to say yes.",
    "flow": {
      "aria": "Diagram: detect, diagnose, draft a fix, a human approval gate, then the change is applied by the normal pipeline and verified.",
      "caption": "The gate is the point, not an obstacle.",
      "steps": [
        {
          "k": "01",
          "t": "Detect",
          "d": "An incident, grouped"
        },
        {
          "k": "02",
          "t": "Diagnose",
          "d": "Ranked cause, cited"
        },
        {
          "k": "03",
          "t": "Draft",
          "d": "Ticket or pull request"
        },
        {
          "k": "04",
          "t": "Human gate",
          "d": "Approve or reject"
        },
        {
          "k": "05",
          "t": "Apply & verify",
          "d": "Your pipeline, your rules"
        }
      ]
    },
    "takeaways": [
      "Automatic remediation is safe only for narrow, well-understood, reversible actions.",
      "For anything else, a drafted fix plus human approval is faster in practice and safer.",
      "Every proposed change should carry its evidence and its reasoning.",
      "Changes should flow through the same review and deployment pipeline as human changes.",
      "An audit trail of what was proposed, approved and rejected is a feature for regulated teams."
    ],
    "sections": [
      {
        "h": "Where the phrase came from",
        "ps": [
          "Self-healing began with simple, reliable mechanisms: a supervisor restarts a crashed process, an orchestrator reschedules a failed container, an autoscaler adds capacity when load rises. These work because the action is narrow, well understood and easy to undo. Nobody worries about a pod being restarted.",
          "The phrase has since stretched to cover much more ambitious ideas: systems that diagnose novel failures and change code or configuration to fix them, increasingly with language models choosing the action. That is a different kind of claim, and it deserves a different level of scrutiny."
        ]
      },
      {
        "h": "Why fully automatic fixes are risky",
        "ps": [
          "Novel failures are, by definition, ones the system has not seen before. A diagnosis that is wrong, or right but incomplete, can lead to a change that makes things worse — and an automatic change made during an incident can hide evidence, trigger cascading effects or violate change-control rules that exist for good reasons.",
          "Language models add specific risks. Their output can vary between runs, and they can produce confident, well-formatted proposals that are not supported by the evidence. Letting such a system change production on its own concentrates risk exactly where you can least afford it."
        ]
      },
      {
        "h": "What it should mean instead",
        "ps": [
          "A better definition: self-healing means the system does all the work that leads up to a fix, and a person makes the decision to apply it. The system detects the incident, ranks the likely causes with evidence, and drafts the remediation — a ticket with acceptance criteria, or a pull request with the change and a test. The human reviews it, approves or rejects, and the change then goes through the same pipeline as any other.",
          "In practice this is often faster than full automation, because the slowest part of most incidents is understanding and writing the fix, not clicking approve. It is also far easier to adopt, because it fits existing review and deployment processes instead of bypassing them."
        ]
      },
      {
        "h": "What a good proposal contains",
        "ps": [
          "A proposal worth approving states the incident it came from, the evidence lines that justify it, the hypothesis and how well the evidence supports it, and what the change will do. It should be reversible, scoped to the problem, and include a way to verify that it worked — a test, a metric or a log pattern that should disappear.",
          "In the worked example, LogLens AI Apex drafts a Jira story or a pull request on GitHub or Bitbucket from an incident and attaches the cited evidence. It never merges, deploys or runs commands itself. That design choice is deliberate: it is what makes the feature deployable in regulated environments."
        ]
      },
      {
        "h": "The approval gate as a feature",
        "ps": [
          "In regulated industries, every production change needs an accountable person and a record. An approval gate provides both automatically: who approved, when, on what evidence. Rejections are recorded too, which is valuable — a record of fixes that were proposed and declined, and why, is useful in reviews and audits.",
          "The gate also builds trust over time. Teams can see how often proposals are right, which kinds they routinely approve, and which they reject. That evidence, not marketing, is what should decide whether any class of action ever becomes automatic."
        ]
      },
      {
        "h": "When automation is fine",
        "ps": [
          "Automatic action is reasonable when the action is narrow, well tested, reversible and has a known blast radius: restarting a stateless process, scaling within limits, failing over to a healthy replica. Keep those, document them, and monitor them like any other change. For everything else — code, configuration, data, permissions — propose, then wait for a person."
        ]
      }
    ,
    {"h":"A worked example","ps":["An incident shows the payment service exhausting its database connection pool whenever its upstream provider returns errors. The diagnosis, with cited lines, is that a connection is acquired before each charge but released only on success. The system drafts two things: a ticket describing the bug, the evidence and acceptance criteria, and a pull request that moves the release into a finally block and adds a test for the error path.","An engineer reads the evidence, agrees with the diagnosis, reviews the diff, and approves. The pull request goes through normal code review and continuous integration and is deployed by the usual pipeline. Afterwards the system confirms from the logs that connection errors stopped. Had the engineer disagreed, a rejection with a reason would have been recorded alongside the incident, useful to the next person who sees the same pattern."]},
    {"h":"Measuring whether it helps","ps":["Track time from detection to an approved fix, the share of proposals approved without changes, the share rejected and why, and whether approved fixes actually resolved incidents. These numbers show whether drafted remediation is saving time, and they provide the evidence needed before any category of action is ever considered for automation.","If proposals are often wrong, improve diagnosis before anything else. If they are often right but slow to review, improve the evidence attached to them. Either way the human stays in the loop, and the loop gets faster."]},
    {"h":"Questions to ask","ps":["Can the tool change anything on its own? If so, what, and can that be switched off? Does every proposal carry evidence? Do changes go through my existing review and deployment pipeline? Is there a record of approvals and rejections? Does any language model decide what to change, or only describe it? The safest answers keep a person accountable for every change to production."]}
  ,
    {"h":"Where to go next","ps":["Read next: Reading an incident, for how a diagnosis should be presented before anyone drafts a fix; Deterministic versus machine-learning detection, for why the decision layer should be reproducible; and Monitoring and its future in the AI era, which argues that as systems become more autonomous, the human approval step becomes more important, not less. The home page includes an interactive walk-through of a drafted ticket, a drafted pull request and the approval gate."]},
    {"h":"Key terms","ps":["Remediation: an action that resolves or mitigates an incident. Automatic remediation: an action taken without human approval, suitable only for narrow, reversible cases. Drafted remediation: a proposed change, such as a ticket or pull request, prepared by a system for a person to review. Approval gate: the explicit point at which a person approves or rejects a proposed change. Blast radius: the scope of systems and users a change can affect.","Rollback: returning to the previous known-good state. Audit trail: the record of what was proposed, who approved or rejected it, when, and on what evidence. Verification: checking, from logs or metrics, that a change actually resolved the incident. Accountability: the principle that a named person is responsible for each change to production. Together these define the difference between automation you can defend and automation you merely hope will behave."]}
  ]
  },
};
