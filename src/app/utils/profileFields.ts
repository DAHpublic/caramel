/*
Caramel: erweiterte Profilfelder (Matrix v1.16, MSC4133).

Die Felder liegen direkt im globalen Matrix-Profil des Nutzers und werden über
GET /_matrix/client/v3/profile/{userId} von allen abgerufen, die das Profil
sehen dürfen. Wo es bereits Felder anderer Clients gibt (MSC-Entwürfe), schreiben
wir diese, damit z. B. Cinny die Angaben ebenfalls anzeigt.
*/

import { MatrixEndpointStruct } from 'neurone/lib/api/MatrixEndpoint';
import { t } from '../i18n';

export const ProfileFieldKey = {
  /** Zeitzone, seit Matrix v1.16 im Spec (MSC4175). */
  Timezone: 'm.tz',
  /** Pronomen (MSC-Entwurf, unstable-Präfix wie von Cinny gelesen). */
  Pronouns: 'io.fsky.nyx.pronouns',
  /** Über mich (MSC-Entwurf, unstable-Präfix wie von Cinny gelesen). */
  Biography: 'gay.fomx.biography',
  /** Profilbanner als mxc://-URL (Caramel-eigen). */
  Banner: 'io.github.dahpublic.caramel.banner_url',
  /** Akzentfarbe des Profils als #rrggbb (Caramel-eigen). */
  AccentColor: 'io.github.dahpublic.caramel.accent_color',
} as const;

export type ProfileFieldKeyType = typeof ProfileFieldKey[keyof typeof ProfileFieldKey];

const fieldPath = (userId: string, field: string) =>
  `/_matrix/client/v3/profile/${encodeURIComponent(userId)}/${encodeURIComponent(field)}`;

export const putProfileField = (
  userId: string,
  field: string,
  value: unknown
): MatrixEndpointStruct => ({
  method: 'PUT',
  path: fieldPath(userId, field),
  rateLimited: true,
  requireAuthentication: true,
  body: JSON.stringify({ [field]: value }),
});

export const deleteProfileField = (userId: string, field: string): MatrixEndpointStruct => ({
  method: 'DELETE',
  path: fieldPath(userId, field),
  rateLimited: true,
  requireAuthentication: true,
});

export const BIO_MAX_LENGTH = 600;
export const PRONOUNS_MAX_LENGTH = 40;

export const makeBiographyValue = (body: string) => ({
  'm.text': [{ body }],
});

/** "sie/ihr, they/them" -> [{ summary: 'sie/ihr' }, { summary: 'they/them' }] */
export const makePronounsValue = (text: string) =>
  text
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .slice(0, 3)
    .map((summary) => ({ language: 'de', summary }));

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
export const isHexColor = (value: unknown): value is string =>
  typeof value === 'string' && HEX_COLOR.test(value);

/** Farbvorschläge passend zu den Caramel-Themes. */
export const ACCENT_PRESETS: { name: string; color: string }[] = [
  { name: t('Caramel brown'), color: '#c8843a' },
  { name: 'Blurple', color: '#5865f2' },
  { name: 'Mint', color: '#23a55a' },
  { name: 'Raspberry', color: '#e0457b' },
  { name: 'Sun', color: '#f0b232' },
  { name: 'Ocean', color: '#1e9bd7' },
  { name: 'Lavender', color: '#9b6dd6' },
  { name: 'Espresso', color: '#4a3426' },
];

/** Lesbare Textfarbe (schwarz/weiß) für einen Hintergrund. */
export const onAccentColor = (hex: string): string => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#111111' : '#ffffff';
};
