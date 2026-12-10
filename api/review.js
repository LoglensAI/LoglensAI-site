const { send, guard, readJson, clip, validEmail } = require('./_mail');

module.exports = async (req, res) => {
  let b;
  try { b = await readJson(req); } catch (e) { return res.status(400).json({ error: 'bad json' }); }
  if (!guard(req, res, b)) return;
  const rating = Math.round(Number(b.rating));
  const text = clip(b.text, 2000).trim();
  if (!(rating >= 1 && rating <= 10) || text.length < 40 || !clip(b.name, 120).trim() || !validEmail(b.email)) return res.status(400).json({ error: 'invalid' });
  const c = b.categories || {};
  try {
    await send({
      subject: `New LogLens AI review — ${rating}/10 (pending approval)`,
      replyTo: clip(b.email, 200),
      rows: [
        ['Rating', `${rating}/10`],
        ['Setup / Detection / Docs / Value', [c.setup, c.detection, c.docs, c.value].map((v) => Number(v) || '-').join(' / ')],
        ['Name', clip(b.name, 120)], ['Role', clip(b.role, 120)], ['Company', clip(b.company, 120)], ['Email', clip(b.email, 200)],
        ['Consent to publish', b.consent ? 'YES' : 'no'],
        ['Review', text],
        ['Note', 'Publish only after manual approval. Add Review schema only for approved, published reviews.'],
      ],
    });
    res.status(200).json({ ok: true });
  } catch (e) {
    console.error('review mail failed', e.message);
    res.status(502).json({ error: 'mail' });
  }
};
