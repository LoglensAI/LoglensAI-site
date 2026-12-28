const { send, guard, readJson, clip, validEmail } = require('../server/_mail');

module.exports = async (req, res) => {
  let b;
  try { b = await readJson(req); } catch (e) { return res.status(400).json({ error: 'bad json' }); }
  if (!guard(req, res, b)) return;
  if (!clip(b.name, 120).trim() || !validEmail(b.email) || !clip(b.company, 160).trim()) return res.status(400).json({ error: 'invalid' });
  try {
    await send({
      subject: `Log-cost audit request — ${clip(b.company, 80)}`,
      replyTo: clip(b.email, 200),
      rows: [
        ['Name', clip(b.name, 120)], ['Work email', clip(b.email, 200)], ['Company', clip(b.company, 160)],
        ['Current vendor', clip(b.vendor, 60)], ['Monthly logging spend', clip(b.spend, 40)],
        ['Environment', clip(b.environment, 40)], ['Primary goal', clip(b.goal, 60)],
        ['Log volume (optional)', clip(b.volume, 80)], ['Context (optional)', clip(b.notes, 2000)],
      ],
    });
    res.status(200).json({ ok: true });
  } catch (e) {
    console.error('audit mail failed', e.message);
    res.status(502).json({ error: 'mail' });
  }
};
