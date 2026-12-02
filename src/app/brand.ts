/*
Caramel – a Discord-style Matrix client, based on Cinny.
SPDX-License-Identifier: AGPL-3.0-only
*/

export const BRAND = {
  name: 'Caramel',
  tagline: 'Chat, voice and files for your crew. Powered by Matrix.',
  version: '0.1.0',
  /** AGPL-3.0: users must be able to get the source code of what they run. */
  sourceUrl: 'https://github.com/DAHpublic/Caramel',
  releasesUrl: 'https://github.com/DAHpublic/Caramel/releases',
  upstreamName: 'Cinny',
  upstreamUrl: 'https://github.com/cinnyapp/cinny',
  upstreamVersion: '4.12.8',
  /** Rechtsseiten (statisches HTML aus public/legal, ohne Login erreichbar). */
  privacyUrl: '/public/legal/datenschutz.html',
  imprintUrl: '/public/legal/impressum.html',
} as const;
