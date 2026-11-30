/**
 * Création d'un espace (reprend site : CommunityCreateSpacePage.jsx). Toujours
 * public : un espace privé est créable côté Worker mais inutilisable (rapport
 * §11.6), il n'est donc pas proposé.
 */

import React, {useState} from 'react';
import {ScrollView, View, StyleSheet} from 'react-native';
import {Text, TextField, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {CommunityButton} from '../components/CommunityButton';
import {CommunityGate} from '../components/CommunityGate';
import {
  createSpaceAction,
  SPACE_DESCRIPTION_MAX_LENGTH,
  SPACE_NAME_MAX_LENGTH,
} from '../store/spaceActions';

type Props = {
  onCreated: (id: string, name: string) => void;
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

export function CommunityCreateSpaceScreen({onCreated, onOpenProfile, onOpenSubscription}: Props) {
  const {t} = useTranslation();
  const {spacing} = useTheme();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorKey, setErrorKey] = useState('');

  const submit = async () => {
    if (saving) {
      return;
    }
    setSaving(true);
    setErrorKey('');
    try {
      const res = await createSpaceAction({name, description});
      if (!res.ok) {
        setErrorKey(res.errorKey);
        return;
      }
      onCreated(res.id, res.name);
    } finally {
      setSaving(false);
    }
  };

  const nameInvalid = errorKey === 'communityApp.spaces.nameRequired';

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{padding: spacing.lg, gap: spacing.md}}
        testID="screen-community-create-space">
        <Text variant="bodySmall" color="secondary">
          {t('communityApp.spaces.createHint')}
        </Text>
        <TextField
          label={t('communityApp.spaces.nameLabel')}
          value={name}
          onChangeText={setName}
          maxLength={SPACE_NAME_MAX_LENGTH}
          error={nameInvalid ? t(errorKey, {max: SPACE_NAME_MAX_LENGTH}) : undefined}
          testID="community-space-name"
        />
        <TextField
          label={t('communityApp.spaces.descriptionLabel')}
          value={description}
          onChangeText={setDescription}
          maxLength={SPACE_DESCRIPTION_MAX_LENGTH}
          multiline
          helper={t('communityApp.spaces.descriptionHint', {
            count: description.length,
            max: SPACE_DESCRIPTION_MAX_LENGTH,
          })}
          testID="community-space-description"
        />
        {errorKey && !nameInvalid ? (
          <Text variant="bodySmallStrong" color="error" accessibilityRole="alert">
            {t(errorKey)}
          </Text>
        ) : null}
        <View style={styles.view1}>
          <CommunityButton
            variant="primary"
            label={saving ? t('communityApp.spaces.creating') : t('communityApp.spaces.submit')}
            onPress={() => { submit(); }}
            disabled={saving}
            testID="community-space-submit"
          />
        </View>
      </ScrollView>
    </CommunityGate>
  );
}

const styles = StyleSheet.create({
  view1: {flexDirection: 'row'},
});
