/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React from 'react';
import { Box, Text } from 'folds';
import * as css from './styles.css';
import { BRAND } from '../../brand';

export function AuthFooter() {
  return (
    <Box className={css.AuthFooter} justifyContent="Center" gap="400" wrap="Wrap">
      <Text as="a" size="T300" href={BRAND.sourceUrl} target="_blank" rel="noreferrer">
        About
      </Text>
      <Text as="a" size="T300" href={BRAND.releasesUrl} target="_blank" rel="noreferrer">
        v{BRAND.version}
      </Text>
      <Text as="a" size="T300" href={BRAND.upstreamUrl} target="_blank" rel="noreferrer">
        Based on {BRAND.upstreamName}
      </Text>
      <Text as="a" size="T300" href="https://matrix.org" target="_blank" rel="noreferrer">
        Powered by Matrix
      </Text>
      <Text as="a" size="T300" href={BRAND.privacyUrl} target="_blank" rel="noopener">
        Datenschutz
      </Text>
      <Text as="a" size="T300" href={BRAND.imprintUrl} target="_blank" rel="noopener">
        Impressum
      </Text>
    </Box>
  );
}
