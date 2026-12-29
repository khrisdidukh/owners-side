// Is the firm still there? What can be asked freely is asked; what cannot is a link for the owner, not a guess.
const VIES = 'https://ec.europa.eu/taxation_customs/vies/rest-api/ms';
export async function checkFirm(f, fetcher = fetch) {
  const checks = [];
  if (f.vatId) {
    const m = /^([A-Z]{2})([0-9A-Z+*]{2,12})$/.exec(f.vatId.replace(/\s/g, ''));
    if (!m) checks.push({ what: 'EU tax number', state: 'warn', say: 'The number does not have a valid form.' });
    else try {
      const r = await fetcher(`${VIES}/${m[1]}/vat/${m[2]}`, { signal: AbortSignal.timeout(15_000) });
      const j = r.ok ? await r.json() : undefined;
      const err = j?.userError && !['VALID', 'INVALID'].includes(j.userError);
      checks.push(!j || err || typeof j.isValid !== 'boolean' ? { what: 'EU tax number', state: 'unknown', say: 'The EU service did not answer. Will ask again tomorrow.' }
        : j.isValid ? { what: 'EU tax number', state: 'ok', say: 'Valid today.' } : { what: 'EU tax number', state: 'warn', say: 'Not valid today. Do not pay before the firm explains why.' });
    } catch { checks.push({ what: 'EU tax number', state: 'unknown', say: 'The EU service did not answer. Will ask again tomorrow.' }); }
  }
  if (f.country === 'AT') checks.push({ what: 'Insolvency register', state: 'you', say: 'Free to look up by name. Its automatic feed needs a paid licence, so this look stays with you: before you sign and before every payment.', link: 'https://edikte.justiz.gv.at' });
  return checks;
}
