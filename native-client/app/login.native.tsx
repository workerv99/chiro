// Android: usa @react-native-google-signin/google-signin (SDK nativo, no requiere redirect URI)
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { auth } from '../utils/firebase';
import { useAuth } from '../utils/authContext';
import { useI18n } from '../utils/i18n';
import { C, F, R } from '../utils/theme';

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID!;

GoogleSignin.configure({
  webClientId: WEB_CLIENT_ID,
  scopes: ['profile', 'email', 'https://www.googleapis.com/auth/drive.file'],
  offlineAccess: true,
});

export default function LoginScreen() {
  const { t } = useI18n();
  const { user, isGuest, loading, continueAsGuest, setDriveToken } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  useEffect(() => {
    if (!loading && (user || isGuest)) router.replace('/');
  }, [user, isGuest, loading]);

  const handleSignIn = async () => {
    setError(null);
    setBusy(true);
    try {
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      const idToken = userInfo.data?.idToken;
      if (!idToken) throw new Error(t.auth.noToken);
      const tokens = await GoogleSignin.getTokens();
      const credential = GoogleAuthProvider.credential(idToken, tokens.accessToken);
      await signInWithCredential(auth, credential);
      setDriveToken(tokens.accessToken);
    } catch (e: any) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED) {
        // usuario canceló, no mostrar error
      } else if (e.code === statusCodes.IN_PROGRESS) {
        // ya hay un sign-in en curso
      } else if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        setError(t.auth.noPlayServices);
      } else {
        setError(e.message ?? t.auth.signInError);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGuest = async () => {
    await continueAsGuest();
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={C.accent} /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconPlaceholder}>
          <Image source={require('../assets/Chiro/chiro-simbolo-azul-transp-512.png')} style={styles.logo} resizeMode="contain" />
        </View>
        <Text style={styles.title}>Chiro</Text>
        <Text style={styles.subtitle}>{t.auth.loginSubtitle}</Text>
        <Pressable style={[styles.googleBtn, busy && styles.btnDisabled]} onPress={handleSignIn} disabled={busy}>
          {busy
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.googleBtnText}>{t.auth.continueGoogle}</Text>}
        </Pressable>
        <Text style={styles.googleHint}>{t.auth.driveHint}</Text>
        <Pressable style={styles.guestBtn} onPress={handleGuest}>
          <Text style={styles.guestBtnText}>{t.auth.continueGuest}</Text>
        </Pressable>
        {error && <Text style={styles.error}>{error}</Text>}
        <Text style={styles.disclaimer}>{t.auth.disclaimer}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', padding: 24 },
  center: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' },
  card: {
    backgroundColor: C.surface, borderRadius: R.xl, padding: 32,
    borderWidth: 1, borderColor: C.border,
    width: '100%', maxWidth: 380, alignItems: 'center',
  },
  iconPlaceholder: { width: 88, height: 88, borderRadius: 44, backgroundColor: C.accentBg, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  logo: { width: 64, height: 64 },
  title: { fontSize: F['2xl'], fontWeight: '700', color: C.text, marginBottom: 8 },
  subtitle: { fontSize: F.base, color: C.textSec, textAlign: 'center', marginBottom: 32 },
  googleBtn: { backgroundColor: C.accent, borderRadius: R.md, minHeight: 48, justifyContent: 'center', paddingHorizontal: 24, width: '100%', alignItems: 'center', marginBottom: 6 },
  btnDisabled: { opacity: 0.6 },
  googleBtnText: { color: '#fff', fontSize: F.md, fontWeight: '600' },
  googleHint: { fontSize: F.xs, color: C.textSec, textAlign: 'center', marginBottom: 16 },
  guestBtn: { width: '100%', alignItems: 'center', justifyContent: 'center', minHeight: 48, marginBottom: 8 },
  guestBtnText: { color: C.accent, fontSize: F.base, fontWeight: '500' },
  error: { color: C.expense, fontSize: F.sm, textAlign: 'center', marginBottom: 12 },
  disclaimer: { fontSize: F.xs, color: C.textSec, textAlign: 'center', marginTop: 8 },
});
