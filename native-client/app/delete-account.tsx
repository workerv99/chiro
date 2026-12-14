/**
 * Pantalla de eliminación de cuenta — accesible via:
 *   Deep link:  chiro://delete-account
 *   Web:        https://segast0.web.app/delete-account  (Firebase Hosting)
 *
 * Requerimiento de Play Store: Data safety > Account deletion URL
 */
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../utils/firebase';
import { useAuth } from '../utils/authContext';
import { useI18n } from '../utils/i18n';
import { C, F, R } from '../utils/theme';

export default function DeleteAccountScreen() {
  const { t } = useI18n();
  const { user, loading, signIn, deleteAccount } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    const confirmed = Platform.OS === 'web'
      ? window.confirm(t.auth.deleteConfirm)
      : await new Promise<boolean>(res =>
          Alert.alert(
            t.auth.deleteTitle,
            t.auth.deleteConfirm,
            [
              { text: t.common.cancel, style: 'cancel', onPress: () => res(false) },
              { text: t.common.delete, style: 'destructive', onPress: () => res(true) },
            ]
          )
        );
    if (!confirmed) return;

    setBusy(true);
    setError(null);
    try {
      await deleteAccount();
      setDone(true);
    } catch (e: any) {
      if (e.code === 'auth/requires-recent-login') {
        setError(t.auth.deleteRecentLogin);
      } else {
        setError(e.message ?? t.auth.deleteError);
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={C.expense} />
      </View>
    );
  }

  if (done) {
    return (
      <View style={s.center}>
        <Ionicons name="checkmark-circle-outline" size={44} color={C.income} style={s.icon} accessible={false} />
        <Text style={s.title}>{t.auth.deletedTitle}</Text>
        <Text style={s.subtitle}>{t.auth.deletedBody}</Text>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <View style={s.card}>
        <Ionicons name="warning-outline" size={44} color={C.warn} style={s.icon} accessible={false} />
        <Text style={s.title} accessibilityRole="header">{t.auth.deleteTitle}</Text>
        <Text style={s.subtitle}>
          {t.auth.deleteIntro}{'\n\n'}
          • {t.auth.deleteItemLicense}{'\n'}
          • {t.auth.deleteItemHistory}{'\n\n'}
          {t.auth.deleteLocalNote}
        </Text>

        {!user ? (
          <>
            <Text style={s.hint}>{t.auth.deleteSignInHint}</Text>
            <Pressable style={[s.btn, s.signInBtn]} onPress={signIn} disabled={busy}>
              <Text style={[s.btnText, s.signInText]}>{t.auth.deleteSignIn}</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={s.userEmail}>{t.auth.deleteAccountOf}: {user.email}</Text>
            <Pressable style={[s.btn, s.deleteBtn, busy && s.btnDisabled]} onPress={handleDelete} disabled={busy}>
              {busy
                ? <ActivityIndicator color={C.text} />
                : <Text style={s.btnText}>{t.auth.deleteButton}</Text>
              }
            </Pressable>
          </>
        )}

        {error && <Text style={s.error}>{error}</Text>}

        <Pressable style={s.cancel} onPress={() => router.canGoBack() ? router.back() : router.replace('/')}>
          <Text style={s.cancelText}>{t.common.cancel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', padding: 24 },
  center:    { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: {
    backgroundColor: C.surface, borderRadius: R.xl, padding: 28,
    borderWidth: 1, borderColor: C.border,
    width: '100%', maxWidth: 400,
  },
  icon:      { alignSelf: 'center', marginBottom: 12 },
  title:     { fontSize: F.xl, fontWeight: '700', color: C.text, textAlign: 'center', marginBottom: 12 },
  subtitle:  { fontSize: F.base, color: C.textSec, lineHeight: 22, marginBottom: 20 },
  hint:      { fontSize: F.base, color: C.textSec, marginBottom: 12 },
  userEmail: { fontSize: F.base, fontWeight: '600', color: C.text, marginBottom: 16, textAlign: 'center' },
  btn:       { borderRadius: R.md, minHeight: 48, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  signInBtn: { backgroundColor: C.accent },
  signInText:{ color: '#fff' },
  deleteBtn: { backgroundColor: C.expense },
  btnDisabled: { opacity: 0.6 },
  btnText:   { color: C.textInverse, fontSize: F.md, fontWeight: '700' },
  error:     { color: C.expense, fontSize: F.sm, textAlign: 'center', marginBottom: 10 },
  cancel:    { alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  cancelText:{ color: C.accent, fontSize: F.base, fontWeight: '500' },
});
