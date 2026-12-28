// The legal pages. Change the date when a text changes.
export const UPDATED = '24 December 2026';
export const DOCS = [
 {
  "slug": "privacy",
  "title": "Privacy policy",
  "lede": "What this website and the software do with your data. The short answer for the software: nothing leaves your machines unless you set it up.",
  "links": [
   [
    "Write to us",
    "mailto:paras@loglensai.com?subject=Privacy"
   ]
  ],
  "blocks": [
   {
    "h": "Who is responsible",
    "p": [
     "LogLens AI, run by Paras Rajput, India. For everything about your data, write to paras@loglensai.com. We answer within 30 days."
    ],
    "li": []
   },
   {
    "h": "The software",
    "p": [
     "LogLens runs on your machines. There is no account, no telemetry and no server of ours, and we never receive your logs. This is true for Core and for every paid plan."
    ],
    "li": [
     "Data leaves your machine only when you set that up: an AI model for --rca and ask, a channel for alerts, or your own LogLens server.",
     "Passwords, tokens, card numbers and similar values are masked first. This works by pattern, so an unusual secret can get through.",
     "What LogLens keeps on your disk is encrypted. You can delete it with loglens vault purge, or by removing ~/.loglens."
    ]
   },
   {
    "h": "Visiting this website",
    "p": [
     "The site is hosted by Vercel. As with every website, the server sees your IP address, the page and your browser, and keeps short-lived technical logs to deliver the page and stop abuse. A small programming library is loaded from unpkg.com, which sees your IP address as well."
    ],
    "li": [
     "Google Analytics starts only if you press “Allow” in the notice. It counts visits and sets cookies. You can change your mind at any time on this page.",
     "Your theme, the lessons you have seen and your answer to that notice are stored in your browser. They are not sent to us.",
     "Approved reviews are stored in Supabase and synchronized to GitHub. Cloudflare Turnstile checks review submissions for automated abuse. Your browser may connect to Supabase for live updates and Cloudflare for verification."
    ]
   },
   {
    "h": "Messages and forms",
    "p": [
     "Forms marked “Continue on GitHub” open the public GitHub project with your text filled in. If you send it there, it is public, with your GitHub name. GitHub’s own privacy statement applies, and you can edit your text there, or ask us to remove it. A review can also be sent without a GitHub account. New website reviews are published immediately after submission and human-verification checks. No email confirmation or account is required. Earlier reviews submitted under the private-until-approved policy remain private until approved. We do not store the raw email in our review database; a secret-keyed identifier helps prevent duplicates. Published rating, text, name and optional public fields are shown here and synchronized to GitHub. Hashed abuse-control identifiers are retained briefly. Email providers may retain delivery records. You may request removal by contacting paras@loglensai.com.",
     "The form for the free log-cost audit is private. It sends your name, work email, company and answers to paras@loglensai.com, through the mail service Brevo. An email you write to us is private too."
    ],
    "li": []
   },
   {
    "h": "Why we may use it, and how long",
    "p": [
     "We use what you send only to answer you, to arrange what you asked for, and to keep to the law. We do not sell data, show advertising, or build profiles. Requests that lead to nothing are deleted after 12 months. Invoices are kept as long as tax law requires."
    ],
    "li": []
   },
   {
    "h": "Paid plans",
    "p": [
     "For a paid plan we need a name, an email address, a billing address and tax details. If a payment service is used, it handles your card. We never see the card number. If you send log lines for support, please mask them first. We delete them 30 days after the case is closed."
    ],
    "li": []
   },
   {
    "h": "Your rights",
    "p": [
     "You can ask what we hold about you, have it corrected or deleted, take it with you, object, or withdraw a consent. This applies wherever you live, and includes the rights under the GDPR and India’s Digital Personal Data Protection Act. If our answer does not satisfy you, you can complain to the data protection authority of your country."
    ],
    "li": []
   },
   {
    "h": "Changes",
    "p": [
     "If this policy changes, the date at the top changes, and important changes are named on the releases page."
    ],
    "li": []
   }
  ]
 },
 {
  "slug": "terms",
  "title": "Terms of use",
  "lede": "The rules for this website, its lessons and its documentation.",
  "links": [
   [
    "Core licence",
    "#/legal/licence"
   ],
   [
    "Premium agreement",
    "#/legal/premium"
   ]
  ],
  "blocks": [
   {
    "h": "What these terms cover",
    "p": [
     "They cover loglensai.com. The software has its own terms: the Core licence, or the premium agreement for paid plans."
    ],
    "li": []
   },
   {
    "h": "Using the site",
    "p": [
     "You may read, link to and quote it, and use the commands and examples in your work without asking. Please do not copy the site or the videos as a whole, attack it, or send automatic messages through its forms."
    ],
    "li": []
   },
   {
    "h": "What you send us",
    "p": [
     "You keep the rights to your reviews and ideas. You allow us to show them on this site and in the project, with your name as you gave it. If you want that to end, tell us. You allow us to use an idea without payment. For code, the contributor agreement applies."
    ],
    "li": []
   },
   {
    "h": "Reviews",
    "p": [
     "We publish good and bad reviews. We do not pay for them, write them, or change their words. A review must come from someone who used LogLens. We leave out advertising, insults, private data and texts that are not about LogLens, and record the reason. Private website reviews are not published just to explain a rejection. Website email addresses are not verified for new submissions. Reviewers must disclose their affiliation. We cannot confirm the identity or actual product use of reviewers."
    ],
    "li": []
   },
   {
    "h": "No promise for every case",
    "p": [
     "We work hard to keep the site correct, but it may contain mistakes, and examples may not fit your systems. Try a command on a copy first when it can change something. Features marked “in testing” or “coming” can change or be dropped."
    ],
    "li": []
   },
   {
    "h": "Other companies",
    "p": [
     "Names such as Datadog, Splunk, Grafana, Slack or Kubernetes belong to their owners. We name them to say what LogLens works with. No partnership is implied."
    ],
    "li": []
   },
   {
    "h": "Law",
    "p": [
     "The laws of India apply. If you are a consumer, the protection of the law where you live stays in place."
    ],
    "li": []
   }
  ]
 },
 {
  "slug": "licence",
  "title": "Core licence in plain words",
  "lede": "Core is source-available: free to use, open to read, not free to resell. The PolyForm Shield License 1.0.0 is the binding text; this page only explains it.",
  "links": [
   [
    "Read the licence",
    "https://github.com/LoglensAI/LogLens-AI/blob/main/LICENSE"
   ],
   [
    "LICENSING.md",
    "https://github.com/LoglensAI/LogLens-AI/blob/main/docs/LICENSING.md"
   ],
   [
    "Ask about the Platform licence",
    "#/community/premium/platform-licence"
   ]
  ],
  "blocks": [
   {
    "h": "You may, for free",
    "p": [],
    "li": [
     "Use it at home, in a company and in production, on as many machines as you like.",
     "Read the whole code, audit it, and build it yourself.",
     "Change it for yourself or inside your company.",
     "Pass it on, changed or not, with the licence and the notice.",
     "Use the SDK in a product of yours that is not about logs or errors.",
     "Set it up and run it for a customer, on the customer’s systems."
    ]
   },
   {
    "h": "You need another licence to",
    "p": [],
    "li": [
     "Sell LogLens, or a changed version of it.",
     "Offer it, or something made from it, as a hosted service.",
     "Publish a fork as a replacement for LogLens, also a free one.",
     "Publish it as a package or image of your own for others to use instead of the original."
    ]
   },
   {
    "h": "Is it open source?",
    "p": [
     "Not in the strict sense, because the licence does not allow you to compete with LogLens by using LogLens. The right word is source-available. You can read every line on GitHub, report problems and send changes."
    ],
    "li": []
   },
   {
    "h": "Older versions",
    "p": [
     "Everything up to 0.13.1 was released under the MIT licence. Those versions keep it, for everybody who has them."
    ],
    "li": []
   },
   {
    "h": "Need more?",
    "p": [
     "For anything in the second list, ask about the Platform licence. The binding text is LICENSE in the project, and LICENSING.md explains it further."
    ],
    "li": []
   }
  ]
 },
 {
  "slug": "premium",
  "title": "Premium agreement",
  "lede": "The terms for Solo, Team, Business and Enterprise plans, for the Platform licence, and for setup and training.",
  "links": [
   [
    "See the plans",
    "#/pricing"
   ],
   [
    "Ask for a quotation",
    "#/community/premium/enterprise"
   ]
  ],
  "blocks": [
   {
    "h": "1. Who agrees",
    "p": [
     "This is an agreement between you, or the company you act for, and LogLens AI, run by Paras Rajput, India (“we”). It starts when you accept a quotation or an order in writing. If a signed quotation says something else, the quotation counts."
    ],
    "li": []
   },
   {
    "h": "2. What you get",
    "p": [
     "A licence key for LogLens AI Apex for the plan and the time you paid for, all updates in that time, and support as named in the plan. The key is checked on your machine, without a connection to us. The licence is not exclusive, and it cannot be passed on without our written agreement, except to a company that takes over your business."
    ],
    "li": []
   },
   {
    "h": "3. How far a plan goes",
    "p": [],
    "li": [
     "A server is one machine or one cluster where the Apex engine runs. Machines that only send logs are not counted.",
     "A person is somebody who works with Apex directly. People who only receive alerts or reports are not counted.",
     "Copies for tests, backup and disaster recovery are included.",
     "If you outgrow a plan, tell us. We move you to the right one from the next month, without a penalty."
    ]
   },
   {
    "h": "4. What is not allowed",
    "p": [],
    "li": [
     "Selling, renting or hosting Apex for others, or building a competing product with it. The Platform licence can allow the first.",
     "Removing or going around the licence check, or passing the key to others.",
     "Taking the program apart, except where the law allows it."
    ]
   },
   {
    "h": "5. Price and payment",
    "p": [
     "Prices are in US dollars, without tax. Monthly and yearly plans are paid in advance. A plan renews for the same time unless you or we end it in writing before the last day. We announce a new price at least 60 days before your renewal, and it never applies to a time you have already paid for."
    ],
    "li": []
   },
   {
    "h": "6. Money back",
    "p": [
     "If Apex does not suit you, write to us within 30 days of your first payment for a plan, and we return it in full. After that, paid time is not refunded, unless we break this agreement and do not repair it within 30 days. Setup and training is refunded if it has not taken place."
    ],
    "li": []
   },
   {
    "h": "7. Support",
    "p": [
     "Support is by email, in English, on working days in India. The time in your plan is the time to our first answer, not to a solution. Enterprise plans can agree other times in the quotation. Problems of your own systems, or of versions older than 12 months, are not included."
    ],
    "li": []
   },
   {
    "h": "8. Your data stays yours",
    "p": [
     "Apex runs on your machines. We have no access to your logs and do not process them for you. If you send us log lines for support, mask them first. We use them only for your case and delete them 30 days after it is closed."
    ],
    "li": []
   },
   {
    "h": "9. When a plan ends",
    "p": [
     "Proposed Apex policy: detection goes on, with or without a licence. On expiry, premium functions become read-only. Your stored records remain on your disk, and you can still read and export them. Final commercial terms are subject to confirmation."
    ],
    "li": []
   },
   {
    "h": "10. Features in testing",
    "p": [
     "Apex is in testing. Functions marked “in testing” or “coming” are not promised for a date and may change. You are asked before you pay, and you do not pay for a function that is not there."
    ],
    "li": []
   },
   {
    "h": "11. Confidential information",
    "p": [
     "Each side keeps the other’s confidential information secret and uses it only for this agreement, during it and for three years after."
    ],
    "li": []
   },
   {
    "h": "12. Warranty and liability",
    "p": [
     "We deliver Apex with care, and repair or replace what does not work as documented. We do not promise that it finds every problem. You remain responsible for backups, and for what you do with a finding. Beyond that, neither side is liable for lost profit or indirect damage, and the total liability is limited to what you paid in the last 12 months. These limits do not apply where the law forbids them, such as for intent."
    ],
    "li": []
   },
   {
    "h": "13. Law",
    "p": [
     "The laws of India apply, and its courts decide, unless the quotation names another place. Please write to us first: most things can be settled in a week."
    ],
    "li": []
   }
  ]
 },
 {
  "slug": "community",
  "title": "Community rules",
  "lede": "For issues, reviews, discussions and pull requests.",
  "links": [
   [
    "Contributor agreement",
    "https://github.com/LoglensAI/LogLens-AI/blob/main/CLA.md"
   ],
   [
    "How to contribute",
    "https://github.com/LoglensAI/LogLens-AI/blob/main/CONTRIBUTING.md"
   ],
   [
    "Write to us in public",
    "#/community"
   ]
  ],
  "blocks": [
   {
    "h": "How we treat each other",
    "p": [
     "Everyone is welcome, whatever their experience, background or identity. Criticise code, not people. Assume good intentions. Accept when a maintainer decides."
    ],
    "li": []
   },
   {
    "h": "What we do not accept",
    "p": [
     "Insults, harassment, discrimination, threats, sexual remarks, private information of others, and spam."
    ],
    "li": []
   },
   {
    "h": "How reviews reach this site",
    "p": [
     "Write on this site without email verification or directly on GitHub using your account. New website reviews are immediately public and synchronized to the repository review board. Native GitHub issues are publicly visible on submission and listed after moderation. The rating plays no part. Advertising, insults, private data and texts that are not about LogLens are left out, and the reason is public. If you change a published review, we read it again."
    ],
    "li": []
   },
   {
    "h": "What happens to a suggestion",
    "p": [
     "Every suggestion gets one of these states: new, planned, in progress, done or not planned. A thumbs up on GitHub counts as a vote. Votes help us to decide, and do not decide alone."
    ],
    "li": []
   },
   {
    "h": "Contributing",
    "p": [
     "Ask first, then send a pull request. Once, you sign the contributor agreement: your work stays yours, and you allow LogLens AI to use it under the licence of the project and under other terms."
    ],
    "li": []
   },
   {
    "h": "Something went wrong?",
    "p": [
     "Write to paras@loglensai.com. Reports stay confidential, and you get an answer within five working days. Maintainers may edit or remove content, and warn or block people."
    ],
    "li": []
   }
  ]
 },
 {
  "slug": "security",
  "title": "Security and reporting",
  "lede": "How to report a security hole, and what we promise to do.",
  "links": [
   [
    "Report a hole privately",
    "https://github.com/LoglensAI/LogLens-AI/security/advisories/new"
   ],
   [
    "Security model",
    "https://github.com/LoglensAI/LogLens-AI/blob/main/docs/SECURITY_MODEL.md"
   ]
  ],
  "blocks": [
   {
    "h": "Report it privately",
    "p": [
     "Please do not open a public issue. Use the private report on GitHub, or write to paras@loglensai.com with the subject “LogLens AI security”. Tell us what it is, how to repeat it, and which version you use."
    ],
    "li": []
   },
   {
    "h": "What we do",
    "p": [
     "We confirm your report within five working days, and tell you what happens next after we have looked at it. We name you in the release if you like. We take no legal steps against people who look for holes in good faith, on their own systems, and give us time to repair them."
    ],
    "li": []
   },
   {
    "h": "Supported versions",
    "p": [
     "Fixes go into the latest version. Please update."
    ],
    "li": []
   },
   {
    "h": "What has not been done yet",
    "p": [
     "There is no certification such as SOC 2 or ISO 27001 so far, and no security audit by an outside company. We would rather tell you now than when you ask."
    ],
    "li": []
   }
  ]
 },
 {
  "slug": "trademarks",
  "title": "Name and logo",
  "lede": "The licence is about the code. It gives no right to the name “LogLens AI” or the logo.",
  "links": [
   [
    "TRADEMARKS.md",
    "https://github.com/LoglensAI/LogLens-AI/blob/main/TRADEMARKS.md"
   ]
  ],
  "blocks": [
   {
    "h": "The originals",
    "p": [
     "LogLens AI is published on github.com/LoglensAI, as loglensai on PyPI, as loglensai/loglens on Docker Hub, and on this site. Any other package or download called LogLens AI does not come from us."
    ],
    "li": []
   },
   {
    "h": "You may",
    "p": [],
    "li": [
     "Say that your work uses LogLens AI, fits it or is made from it, when that is true.",
     "Write and speak about it, with the name and the logo.",
     "Keep an unchanged copy on a mirror inside your company."
    ]
   },
   {
    "h": "You may not, without our written agreement",
    "p": [],
    "li": [
     "Publish our software, or something made from it, under this name or one that people take for it.",
     "Give a changed version this name or logo.",
     "Look as if we made, checked or support your product."
    ]
   },
   {
    "h": "Not us",
    "p": [
     "Other, independent projects are called LogLens too. We have nothing to do with them."
    ],
    "li": []
   }
  ]
 }
];
