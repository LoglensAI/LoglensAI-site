// Everything between this site and the public GitHub project: the forms, and the board of reviews and suggestions.
export const REPO = 'LoglensAI/LogLens-AI';
export const WEB = 'https://github.com/' + REPO;
const q = (s) => WEB + '/issues?q=' + encodeURIComponent('is:issue ' + s);
export const LISTS = { reviews: q('label:review'), suggestions: q('label:enhancement'), contributions: q('label:contribution'), issues: q('label:bug'), premium: q('label:premium'), board: q('label:community-board'), reviewRules: WEB + '/blob/main/REVIEWS.md' };

// id: the field in .github/ISSUE_TEMPLATE/<template> of the project. Texts and one-line fields can be filled in from a link.
export const FORMS = {
  review: { tab: 'Write a review', template: 'review.yml', title: 'Write a review', lede: 'Good or bad, both help. Reviews about LogLens are shown on this site with a link to the original.', subject: (v) => 'Review: ' + (v.rating || ''), fields: [
    { id: 'rating', label: 'Your rating, 1 to 10', kind: 'rating', req: true },
    { id: 'text', label: 'What did you use it for, and how did it go?', kind: 'text', req: true, min: 40, hint: 'What it found, what it missed, what got in the way.' },
    { id: 'who', label: 'Who are you? (optional)', kind: 'line', hint: 'For example: Priya S., SRE at a logistics company' },
  ] },
  issue: { tab: 'Report a problem', template: 'bug_report.yml', title: 'Report a problem', lede: 'Something broke or gave a wrong answer. The exact command helps most.', subject: (v) => (v['what-happened'] || '').split('\n')[0].slice(0, 80), fields: [
    { id: 'what-happened', label: 'What happened, and what did you expect?', kind: 'text', req: true, min: 15 },
    { id: 'repro', label: 'The command, and how to repeat it', kind: 'text', req: true, min: 5, mono: true, hint: 'loglens analyze app.log --turbo' },
    { id: 'version', label: 'Version', kind: 'line', req: true, hint: 'What loglens version prints' },
    { id: 'logs', label: 'Output or error message (optional)', kind: 'text', mono: true, hint: 'Please remove passwords, names and customer data first.' },
  ] },
  suggestion: { tab: 'Suggest something', template: 'feature_request.yml', title: 'Suggest something', lede: 'A command, an option, a tutorial, a better sentence in the docs. Others can vote for it with a thumbs up.', subject: (v) => (v.proposal || '').split('\n')[0].slice(0, 80), fields: [
    { id: 'problem', label: 'What do you want to do, and what is missing today?', kind: 'text', req: true, min: 15 },
    { id: 'proposal', label: 'What would you like to see?', kind: 'text', req: true, min: 10 },
    { id: 'alternatives', label: 'What do you do instead now? (optional)', kind: 'text' },
  ] },
  contribution: { tab: 'Contribute', template: 'contribution.yml', title: 'Ask to contribute', lede: 'Code, docs, translations, example logs or tests. Ask first, so that nobody does the same work twice. Your first pull request asks you to sign a short contributor agreement.', subject: (v) => 'Contribution: ' + (v.what || '').split('\n')[0].slice(0, 70), fields: [
    { id: 'what', label: 'What would you like to do?', kind: 'text', req: true, min: 15 },
    { id: 'plan', label: 'How would you go about it? (optional)', kind: 'text' },
    { id: 'experience', label: 'What have you done before? (optional)', kind: 'line', hint: 'Beginners are welcome.' },
  ] },
  premium: { tab: 'Ask about a paid plan', template: 'premium_request.yml', title: 'Ask about a paid plan', lede: 'Request access to Apex, ask for a quotation, or ask what fits. Nothing is charged for asking.', subject: (v) => 'Plan request: ' + (v.plan || 'not sure yet'), privateFirst: true, fields: [
    { id: 'plan', label: 'Plan', kind: 'plan', req: true },
    { id: 'size', label: 'How many people and servers?', kind: 'line', req: true, hint: 'For example: 12 people, 3 servers' },
    { id: 'environment', label: 'Where would it run? (optional)', kind: 'line', hint: 'Kubernetes, own servers, no internet' },
    { id: 'need', label: 'What do you need it for?', kind: 'text', req: true, min: 15 },
  ] },
};
export const PLANS = ['Solo', 'Team', 'Business', 'Enterprise', 'Platform licence', 'Setup and training', 'Not sure yet'];

export function link(kind, v) {
  const f = FORMS[kind], p = new URLSearchParams({ template: f.template, title: f.subject(v) });
  f.fields.forEach((x) => { const t = (v[x.id] || '').trim(); if (t) p.set(x.id, t.slice(0, 1800)); });
  return WEB + '/issues/new?' + p.toString().replace(/\+/g, '%20').slice(0, 7900);
}
export function mail(kind, v) {
  const f = FORMS[kind], body = f.fields.map((x) => x.label.replace(' (optional)', '') + '\n' + ((v[x.id] || '').trim() || '-')).join('\n\n');
  return 'mailto:paras@loglensai.com?subject=' + encodeURIComponent('LogLens AI: ' + f.subject(v)) + '&body=' + encodeURIComponent(body.slice(0, 1700));
}

// ---------- the reviews ----------
// api/_review.js makes words harmless before they go to GitHub; this turns them back into what the person wrote.
const undo = (s) => s.replace(/\u200b/g, '').replace(/\\\[/g, '[').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const HIDE = ['spam', 'off-topic', 'private-data', 'insult', 'duplicate', 'invalid'];
export function tidyReviews(list) {
  return list.filter((x) => !x.pull_request).map((x) => ({ x, labels: x.labels.map((l) => (l.name || l).toLowerCase()) }))
    .filter(({ labels }) => labels.includes('review') && labels.includes('published') && !labels.some((l) => HIDE.includes(l)))
    .map(({ x, labels }) => {
      const site = labels.includes('from-website'), t = site ? undo : (s) => s, n = parseInt(section(x.body, 'Your rating'), 10);
      return { id: x.number, url: WEB + '/issues/' + Number(x.number), rating: n >= 1 && n <= 10 ? n : 0, text: t(section(x.body, 'What did you use it for')).slice(0, 1500), who: t(section(x.body, 'Who are you')).slice(0, 200) || (site ? 'No name given' : x.user.login), check: site ? 'Email address confirmed' : 'GitHub account ' + x.user.login, date: x.created_at.slice(0, 10), answers: x.comments > 0 };
    }).filter((r) => r.text && r.rating >= 1 && Number.isSafeInteger(r.id) && r.id > 0).sort((a, b) => b.id - a.id);
}
export async function reviews() {
  try { const c = JSON.parse(sessionStorage.getItem('ll-reviews') || 'null'); if (c && Date.now() - c.at < 3e5) return Promise.resolve(c.data); } catch (e) {}
  const all = [];
  for (let page = 1; page <= 20; page++) {
    const r = await fetch('https://api.github.com/repos/' + REPO + '/issues?labels=review,published&state=all&per_page=100&page=' + page, { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const l = await r.json();
    if (!Array.isArray(l)) throw new Error('Unexpected GitHub review response');
    all.push(...l);
    if (l.length < 100) {
      const data = tidyReviews([...new Map(all.map(x => [x.number, x])).values()]);
      try { sessionStorage.setItem('ll-reviews', JSON.stringify({ at: Date.now(), data })); } catch (e) {}
      return data;
    }
  }
  throw new Error('Review pagination limit reached; use the public GitHub review page.');
}

// The address of the review page on GitHub: the open issue that the workflow writes. Without it, the rules, which link to it.
let page;
export function reviewPage() {
  try { const u = sessionStorage.getItem('ll-review-page'); if (u) return Promise.resolve(u); } catch (e) {}
  return page || (page = fetch('https://api.github.com/repos/' + REPO + '/issues?labels=reviews-page&state=open&per_page=5', { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : [])).then((l) => {
      const hit = l.find((x) => !x.pull_request && x.user && x.user.login === 'github-actions[bot]' && x.html_url.startsWith(WEB + '/issues/'));
      if (!hit) { page = null; return LISTS.reviewRules; }
      try { sessionStorage.setItem('ll-review-page', hit.html_url); } catch (e) {} return hit.html_url;
    }).catch(() => { page = null; return LISTS.reviewRules; }));
}

// ---------- the board ----------
const section = (body, name) => { const m = ('\n' + (body || '').replace(/\r/g, '')).split(/\n### /).find((s) => s.startsWith(name)); const t = m ? m.slice(m.indexOf('\n')).trim() : ''; return t === '_No response_' ? '' : t; };
const STATES = [['done', 'Done'], ['in progress', 'In progress'], ['planned', 'Planned']];
export function tidy(list) {
  const items = list.filter((x) => !x.pull_request).map((x) => ({ x, labels: x.labels.map((l) => (l.name || l).toLowerCase()) })).filter(({ labels }) => !labels.some((l) => ['spam', 'invalid', 'duplicate', 'community-board'].includes(l)));
  const has = (l) => items.filter((o) => o.labels.includes(l));
  const reviews = tidyReviews(list).map(r => ({ ...r, login: r.who, text: r.text.slice(0, 900), who: r.who.slice(0, 90) }));
  const suggestions = has('enhancement').map(({ x, labels }) => {
    const s = x.state === 'closed' ? (x.state_reason === 'not_planned' ? 'Not planned' : 'Done') : (STATES.find(([l]) => labels.includes(l)) || [0, 'New'])[1];
    return { id: x.number, url: x.html_url, title: x.title.replace(/^\[[^\]]*\]\s*/, '').slice(0, 140), state: s, votes: (x.reactions && x.reactions['+1']) || 0, comments: x.comments, date: x.created_at.slice(0, 10) };
  }).sort((a, b) => b.votes - a.votes || b.id - a.id);
  return { reviews, waiting: has('review').length - reviews.length, suggestions, contributions: has('contribution').length, issuesOpen: has('bug').filter((o) => o.x.state === 'open').length, issuesDone: has('bug').filter((o) => o.x.state === 'closed').length };
}
let pending;
export function board() {
  try { const c = JSON.parse(sessionStorage.getItem('ll-board') || 'null'); if (c && Date.now() - c.at < 6e5) return Promise.resolve(c.data); } catch (e) {}
  return pending || (pending = fetch('https://api.github.com/repos/' + REPO + '/issues?state=all&per_page=100&sort=updated', { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => { if (!r.ok) throw new Error('GitHub ' + r.status); return r.json(); })
    .then((l) => { const data = tidy(l); try { sessionStorage.setItem('ll-board', JSON.stringify({ at: Date.now(), data })); } catch (e) {} return data; })
    .catch((e) => { pending = null; throw e; }));
}
