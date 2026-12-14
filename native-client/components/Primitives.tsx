import { StyleSheet, View } from 'react-native';
import { C } from '../utils/theme';

/** Drag handle shown at the top of every bottom sheet. */
export function SheetHandle() {
  return <View style={s.handle} />;
}

/** Thin vertical separator between summary columns. */
export function SummaryDivider() {
  return <View style={s.divider} />;
}

const s = StyleSheet.create({
  handle:  { width: 36, height: 4, borderRadius: 2, backgroundColor: C.border, alignSelf: 'center', marginBottom: 12 },
  divider: { width: 1, height: 36, backgroundColor: C.border },
});
