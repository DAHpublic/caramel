/*
Caramel: Profil-Personalisierung (Banner, Akzentfarbe, Über mich, Pronomen, Zeitzone).

Alles landet als erweitertes Profilfeld (Matrix v1.16 / MSC4133) im Matrix-Profil
und ist damit für andere Nutzer in der Profilkarte sichtbar.
*/

import React, { FormEventHandler, useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Button, config, Input, Spinner, Text, TextArea, color, toRem } from 'folds';
import { useQueryClient } from '@tanstack/react-query';
import { parseMatrixResp, printMatrixError } from 'neurone/lib/matrix-request';
import { SettingTile } from '../../../components/setting-tile';
import { UserProfile } from '../../../hooks/useUserProfile';
import { useClient } from '../../../hooks/useClient';
import { useCapabilities } from '../../../hooks/useCapabilities';
import { useMediaAuthentication } from '../../../hooks/useMediaAuthentication';
import { mxcToHttp } from '../../../../client/mxcToHttp';
import { useFilePicker } from '../../../hooks/useFilePicker';
import { createUploadAtom, UploadSuccess } from '../../../state/upload';
import { CompactUploadCardRenderer } from '../../../components/upload-card';
import { AsyncState, AsyncStatus, useAsyncCallback } from '../../../hooks/useAsyncCallback';
import {
  ACCENT_PRESETS,
  BIO_MAX_LENGTH,
  deleteProfileField,
  isHexColor,
  makeBiographyValue,
  makePronounsValue,
  PRONOUNS_MAX_LENGTH,
  ProfileFieldKey,
  putProfileField,
} from '../../../utils/profileFields';
import colorMXID from '../../../../util/colorMXID';
import {
  UserHero,
  UserHeroAvatar,
  UserHeroBiography,
  UserHeroCover,
  UserHeroName,
  UserTimezone,
} from '../../../components/user-profile/UserHero';
import { t } from '../../../i18n';

/** Speichert (value !== undefined) oder entfernt (undefined) ein Profilfeld. */
function useProfileFieldSaver(userId: string) {
  const ct = useClient();
  const queryClient = useQueryClient();

  return useCallback(
    async (field: string, value: unknown | undefined) => {
      const endpoint =
        value === undefined
          ? deleteProfileField(userId, field)
          : putProfileField(userId, field, value);
      const response = await ct.requestAuthJSON(endpoint);
      // Löschen eines nie gesetzten Felds ist kein Fehler.
      if (value === undefined && response.status === 404) {
        await queryClient.invalidateQueries({ queryKey: ['profile', userId] });
        return;
      }
      const [err] = await parseMatrixResp(response);
      if (err) throw new Error(printMatrixError(err));
      await queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    },
    [ct, queryClient, userId]
  );
}

function SaveError({ state }: { state: AsyncState<unknown, unknown> }) {
  if (state.status !== AsyncStatus.Error) return null;
  const message = state.error instanceof Error ? state.error.message : String(state.error);
  return (
    <Text size="T200" style={{ color: color.Critical.Main }}>
      {t('Saving failed: {{message}}', { message })}
    </Text>
  );
}

/** Fehler werden im State angezeigt, nicht als unhandled rejection geworfen. */
const ignoreRejection = (promise: Promise<unknown>) => {
  promise.catch(() => undefined);
};

type FieldProps = {
  userId: string;
  profile?: UserProfile;
};

export function ProfileBanner({ userId, profile }: FieldProps) {
  const ct = useClient();
  const useAuthentication = useMediaAuthentication();
  const saveField = useProfileFieldSaver(userId);
  const [imageFile, setImageFile] = useState<File>();
  const pickFile = useFilePicker(setImageFile, false);

  const uploadAtom = useMemo(
    () => (imageFile ? createUploadAtom(imageFile) : undefined),
    [imageFile]
  );

  const [state, save] = useAsyncCallback(
    useCallback((mxc: string | undefined) => saveField(ProfileFieldKey.Banner, mxc), [saveField])
  );
  const saving = state.status === AsyncStatus.Loading;

  const handleUploaded = useCallback(
    (upload: UploadSuccess) => {
      ignoreRejection(save(upload.mxc));
      setImageFile(undefined);
    },
    [save]
  );

  const bannerUrl = profile?.bannerUrl
    ? mxcToHttp(ct.session.baseUrl, profile.bannerUrl, useAuthentication).url()
    : undefined;

  return (
    <SettingTile
      title={
        <Text as="span" size="L400">
          {t('Profile banner')}
        </Text>
      }
      description={t('Shown at the top of your profile card. A wide image works best (about 3:1).')}
    >
      <Box direction="Column" gap="200">
        <div
          style={{
            height: toRem(96),
            borderRadius: config.radii.R400,
            overflow: 'hidden',
            backgroundColor: profile?.accentColor ?? colorMXID(userId),
          }}
        >
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt={t('Profile banner')}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              draggable="false"
            />
          )}
        </div>
        {uploadAtom ? (
          <CompactUploadCardRenderer
            uploadAtom={uploadAtom}
            onRemove={() => setImageFile(undefined)}
            onComplete={handleUploaded}
          />
        ) : (
          <Box gap="200" alignItems="Center">
            <Button
              onClick={() => pickFile('image/*')}
              size="300"
              variant="Secondary"
              fill="Soft"
              outlined
              radii="300"
              disabled={saving}
            >
              <Text size="B300">{bannerUrl ? t('Change banner') : t('Upload banner')}</Text>
            </Button>
            {profile?.bannerUrl && (
              <Button
                size="300"
                variant="Critical"
                fill="None"
                radii="300"
                disabled={saving}
                onClick={() => ignoreRejection(save(undefined))}
              >
                <Text size="B300">{t('Remove')}</Text>
              </Button>
            )}
            {saving && <Spinner size="200" variant="Secondary" />}
          </Box>
        )}
        <SaveError state={state} />
      </Box>
    </SettingTile>
  );
}

export function ProfileAccentColor({ userId, profile }: FieldProps) {
  const saveField = useProfileFieldSaver(userId);
  const current = profile?.accentColor;
  const [custom, setCustom] = useState(current ?? '#c8843a');

  useEffect(() => {
    if (current) setCustom(current);
  }, [current]);

  const [state, save] = useAsyncCallback(
    useCallback(
      (value: string | undefined) => saveField(ProfileFieldKey.AccentColor, value),
      [saveField]
    )
  );
  const saving = state.status === AsyncStatus.Loading;

  const swatch = (hex: string, label: string) => {
    const active = current?.toLowerCase() === hex.toLowerCase();
    return (
      <button
        key={hex}
        type="button"
        title={label}
        aria-label={label}
        aria-pressed={active}
        disabled={saving}
        onClick={() => ignoreRejection(save(hex))}
        style={{
          width: toRem(28),
          height: toRem(28),
          borderRadius: '50%',
          backgroundColor: hex,
          cursor: 'pointer',
          border: 'none',
          outline: active ? `2px solid ${color.Primary.Main}` : 'none',
          outlineOffset: 2,
          boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.15)',
        }}
      />
    );
  };

  return (
    <SettingTile
      title={
        <Text as="span" size="L400">
          {t('Accent color')}
        </Text>
      }
      description={t('Tints your profile card, even without a banner.')}
    >
      <Box direction="Column" gap="200">
        <Box gap="200" wrap="Wrap" alignItems="Center">
          {ACCENT_PRESETS.map((p) => swatch(p.color, t(p.name)))}
          <Box as="label" gap="100" alignItems="Center" title={t('Custom color')}>
            <input
              type="color"
              value={custom}
              disabled={saving}
              onChange={(e) => setCustom(e.currentTarget.value)}
              style={{
                width: toRem(32),
                height: toRem(28),
                padding: 0,
                border: 'none',
                background: 'none',
                cursor: 'pointer',
              }}
            />
            {isHexColor(custom) && custom.toLowerCase() !== current?.toLowerCase() && (
              <Button
                size="300"
                variant="Success"
                fill="Soft"
                radii="300"
                disabled={saving}
                onClick={() => ignoreRejection(save(custom))}
              >
                <Text size="B300">{t('Apply')}</Text>
              </Button>
            )}
          </Box>
          {current && (
            <Button
              size="300"
              variant="Critical"
              fill="None"
              radii="300"
              disabled={saving}
              onClick={() => ignoreRejection(save(undefined))}
            >
              <Text size="B300">{t('Reset')}</Text>
            </Button>
          )}
          {saving && <Spinner size="200" variant="Secondary" />}
        </Box>
        <SaveError state={state} />
      </Box>
    </SettingTile>
  );
}

export function ProfileAbout({ userId, profile }: FieldProps) {
  const saveField = useProfileFieldSaver(userId);

  const savedBio = profile?.biography?.body ?? '';
  const savedPronouns = (profile?.pronouns ?? [])
    .map((p) => p.summary)
    .filter(Boolean)
    .join(', ');

  const [bio, setBio] = useState(savedBio);
  const [pronouns, setPronouns] = useState(savedPronouns);

  useEffect(() => setBio(savedBio), [savedBio]);
  useEffect(() => setPronouns(savedPronouns), [savedPronouns]);

  const [state, save] = useAsyncCallback(
    useCallback(
      async (nextBio: string, nextPronouns: string) => {
        if (nextBio !== savedBio) {
          await saveField(
            ProfileFieldKey.Biography,
            nextBio.trim() ? makeBiographyValue(nextBio.trim()) : undefined
          );
        }
        if (nextPronouns !== savedPronouns) {
          const value = makePronounsValue(nextPronouns);
          await saveField(ProfileFieldKey.Pronouns, value.length > 0 ? value : undefined);
        }
      },
      [saveField, savedBio, savedPronouns]
    )
  );
  const saving = state.status === AsyncStatus.Loading;
  const hasChanges = bio !== savedBio || pronouns !== savedPronouns;

  const handleSubmit: FormEventHandler<HTMLFormElement> = (evt) => {
    evt.preventDefault();
    if (saving || !hasChanges) return;
    ignoreRejection(save(bio, pronouns));
  };

  return (
    <SettingTile
      title={
        <Text as="span" size="L400">
          {t('About me')}
        </Text>
      }
    >
      <Box as="form" onSubmit={handleSubmit} direction="Column" gap="300">
        <Box direction="Column" gap="100">
          <Text size="T200" priority="300">
            {t('Pronouns (separate several with commas)')}
          </Text>
          <Input
            value={pronouns}
            onChange={(e) => setPronouns(e.currentTarget.value)}
            maxLength={PRONOUNS_MAX_LENGTH}
            placeholder={t('e.g. he/him')}
            variant="Secondary"
            radii="300"
            readOnly={saving}
          />
        </Box>
        <Box direction="Column" gap="100">
          <Box justifyContent="SpaceBetween">
            <Text size="T200" priority="300">
              {t('Tell people about yourself')}
            </Text>
            <Text size="T200" priority="300">
              {bio.length}/{BIO_MAX_LENGTH}
            </Text>
          </Box>
          <TextArea
            value={bio}
            onChange={(e) => setBio(e.currentTarget.value)}
            maxLength={BIO_MAX_LENGTH}
            placeholder={t('Hobbies, favourite games, what makes you you …')}
            variant="Secondary"
            radii="300"
            rows={4}
            readOnly={saving}
            style={{ resize: 'vertical' }}
          />
        </Box>
        <Box gap="200" alignItems="Center">
          <Button
            type="submit"
            size="300"
            variant={hasChanges ? 'Success' : 'Secondary'}
            fill={hasChanges ? 'Solid' : 'Soft'}
            outlined
            radii="300"
            disabled={!hasChanges || saving}
          >
            {saving && <Spinner variant="Success" fill="Solid" size="200" />}
            <Text size="B300">{t('Save')}</Text>
          </Button>
          {hasChanges && !saving && (
            <Button
              type="button"
              size="300"
              variant="Secondary"
              fill="None"
              radii="300"
              onClick={() => {
                setBio(savedBio);
                setPronouns(savedPronouns);
              }}
            >
              <Text size="B300">{t('Discard')}</Text>
            </Button>
          )}
        </Box>
        <SaveError state={state} />
      </Box>
    </SettingTile>
  );
}

const getTimezones = (): string[] => {
  try {
    return Intl.supportedValuesOf('timeZone');
  } catch {
    return [];
  }
};

export function ProfileTimezone({ userId, profile }: FieldProps) {
  const saveField = useProfileFieldSaver(userId);
  const timezones = useMemo(getTimezones, []);
  const detected = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  const current = profile?.timezone;

  const [state, save] = useAsyncCallback(
    useCallback(
      (value: string | undefined) => saveField(ProfileFieldKey.Timezone, value),
      [saveField]
    )
  );
  const saving = state.status === AsyncStatus.Loading;

  return (
    <SettingTile
      title={
        <Text as="span" size="L400">
          {t('Time zone')}
        </Text>
      }
      description={t('Others can see in your profile what time it is for you.')}
    >
      <Box direction="Column" gap="200">
        <Box gap="200" alignItems="Center" wrap="Wrap">
          <select
            value={current ?? ''}
            disabled={saving}
            onChange={(e) => ignoreRejection(save(e.currentTarget.value || undefined))}
            style={{
              minWidth: toRem(200),
              padding: `${config.space.S100} ${config.space.S200}`,
              borderRadius: config.radii.R300,
              border: `${config.borderWidth.B300} solid ${color.SurfaceVariant.ContainerLine}`,
              backgroundColor: color.SurfaceVariant.Container,
              color: color.SurfaceVariant.OnContainer,
              font: 'inherit',
            }}
          >
            <option value="">{t("Don't show")}</option>
            {current && !timezones.includes(current) && <option value={current}>{current}</option>}
            {timezones.map((tz) => (
              <option key={tz} value={tz}>
                {tz.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          {detected && detected !== current && (
            <Button
              size="300"
              variant="Secondary"
              fill="Soft"
              radii="300"
              disabled={saving}
              onClick={() => ignoreRejection(save(detected))}
            >
              <Text size="B300">Automatisch ({detected.replace(/_/g, ' ')})</Text>
            </Button>
          )}
          {saving && <Spinner size="200" variant="Secondary" />}
        </Box>
        <SaveError state={state} />
      </Box>
    </SettingTile>
  );
}

/** Hinweis, falls der Homeserver keine erweiterten Profilfelder kann. */
export function useProfileFieldsSupported(): boolean {
  const capabilities = useCapabilities();
  const cap = capabilities['m.profile_fields'] ?? capabilities['uk.tcpip.msc4133.profile_fields'];
  // Ältere Server melden die Capability gar nicht; dann trotzdem versuchen.
  return cap?.enabled !== false;
}

/** So sehen andere deine Profilkarte. */
export function ProfilePreview({ userId, profile }: FieldProps) {
  const ct = useClient();
  const useAuthentication = useMediaAuthentication();
  const toHttp = (mxc?: string) =>
    mxc ? mxcToHttp(ct.session.baseUrl, mxc, useAuthentication).url() : undefined;

  const avatarUrl = toHttp(profile?.avatarUrl);
  const bannerUrl =
    toHttp(profile?.bannerUrl) ?? (profile && !profile.accentColor ? avatarUrl : undefined);
  const accentColor = profile?.accentColor;

  return (
    <SettingTile
      title={
        <Text as="span" size="L400">
          {t('Preview')}
        </Text>
      }
      description={t('This is how others see your profile card when they click your name.')}
    >
      <Box
        direction="Column"
        style={{
          width: '100%',
          maxWidth: toRem(340),
          borderRadius: config.radii.R400,
          overflow: 'hidden',
          backgroundColor: color.Surface.Container,
          color: color.Surface.OnContainer,
          boxShadow: `0 0 0 ${config.borderWidth.B300} ${color.Surface.ContainerLine}`,
          backgroundImage: accentColor
            ? `linear-gradient(180deg, ${accentColor}40 0%, ${accentColor}14 60%, transparent 100%)`
            : undefined,
        }}
      >
        <UserHero>
          <UserHeroCover
            userId={userId}
            avatarUrl={avatarUrl}
            bannerUrl={bannerUrl}
            accentColor={accentColor}
            hasStatus={false}
          />
          <UserHeroAvatar userId={userId} avatarUrl={avatarUrl} />
        </UserHero>
        <Box direction="Column" gap="300" style={{ padding: config.space.S400 }}>
          <UserHeroName
            displayName={profile?.displayName}
            userId={userId}
            pronouns={profile?.pronouns}
          />
          {profile?.biography && <UserHeroBiography bio={profile.biography} />}
          {profile?.timezone && <UserTimezone timezone={profile.timezone} />}
        </Box>
      </Box>
    </SettingTile>
  );
}
