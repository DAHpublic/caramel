/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React from 'react';
import { Box, Button, Icon, Icons, Text, config, toRem } from 'folds';
import { Page, PageHero, PageHeroSection } from '../../components/page';
import CaramelSVG from '../../../../public/res/svg/caramel.svg';
import { BRAND } from '../../brand';
import { t } from '../../i18n';

export function WelcomePage() {
  return (
    <Page>
      <Box
        grow="Yes"
        style={{ padding: config.space.S400, paddingBottom: config.space.S700 }}
        alignItems="Center"
        justifyContent="Center"
      >
        <PageHeroSection>
          <PageHero
            icon={<img width="70" height="70" src={CaramelSVG} alt="Caramel Logo" />}
            title={t('Welcome to {{name}}', { name: BRAND.name })}
            subTitle={
              <span>
                {t(BRAND.tagline)}{' '}
                <a href={BRAND.releasesUrl} target="_blank" rel="noreferrer noopener">
                  v{BRAND.version}
                </a>
              </span>
            }
          >
            <Box justifyContent="Center">
              <Box grow="Yes" style={{ maxWidth: toRem(300) }} direction="Column" gap="300">
                <Button
                  as="a"
                  href={BRAND.sourceUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  before={<Icon size="200" src={Icons.Code} />}
                >
                  <Text as="span" size="B400" truncate>
                    {t('Source Code')}
                  </Text>
                </Button>
                <Button
                  as="a"
                  href={BRAND.upstreamUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  fill="Soft"
                  before={<Icon size="200" src={Icons.Heart} />}
                >
                  <Text as="span" size="B400" truncate>
                    {t('Based on')} {BRAND.upstreamName}
                  </Text>
                </Button>
              </Box>
            </Box>
          </PageHero>
        </PageHeroSection>
      </Box>
    </Page>
  );
}
