/**
 * Client-safe canonical Indian mobile number validator & normalizer.
 * Mirrors server-side `parseCanonicalIndianMobile` strictly.
 */
export function validateIndianMobileClient(raw: string):
  | { ok: true; mobile10: string; e164: string; masked: string }
  | { ok: false; message: string } {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { ok: false, message: 'Please enter a valid 10-digit Indian mobile number.' };
  }
  if (/[a-zA-Z]/.test(trimmed)) {
    return { ok: false, message: 'Mobile number must contain digits only (optional +91).' };
  }
  if (/[^0-9+\s-]/.test(trimmed)) {
    return { ok: false, message: 'Mobile number contains unsupported characters.' };
  }
  const compact = trimmed.replace(/[\s-]/g, '');
  if ((compact.match(/\+/g)?.length ?? 0) > 1 || (compact.includes('+') && !compact.startsWith('+'))) {
    return { ok: false, message: 'Use +91 followed by your 10-digit Indian mobile number.' };
  }

  let national10 = '';
  if (compact.startsWith('+')) {
    if (!compact.startsWith('+91')) {
      return { ok: false, message: 'Only Indian mobile numbers (+91) are supported.' };
    }
    national10 = compact.slice(3);
  } else if (compact.length === 12 && compact.startsWith('91')) {
    national10 = compact.slice(2);
  } else if (compact.length === 10) {
    national10 = compact;
  } else if (compact.length > 10) {
    return { ok: false, message: 'Enter +91 followed by 10 digits, or a 10-digit Indian number.' };
  } else {
    return { ok: false, message: 'Please enter a complete 10-digit Indian mobile number.' };
  }

  if (!/^[6-9][0-9]{9}$/.test(national10)) {
    return {
      ok: false,
      message: 'Indian mobile numbers must be 10 digits starting with 6, 7, 8, or 9.',
    };
  }

  return {
    ok: true,
    mobile10: national10,
    e164: `+91${national10}`,
    masked: `••••••${national10.slice(-4)}`,
  };
}
