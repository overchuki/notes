// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolWeight, SymbolViewProps } from 'expo-symbols';
import { ComponentProps } from 'react';
import { ColorValue, OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

type IconMapping = Record<
  Extract<SymbolViewProps['name'], string>,
  ComponentProps<typeof MaterialIcons>['name']
>;
type IconSymbolName = keyof typeof MAPPING;

/**
 * Add your SF Symbols to Material Icons mappings here.
 * - see Material Icons in the [Icons Directory](https://icons.expo.fyi).
 * - see SF Symbols in the [SF Symbols](https://developer.apple.com/sf-symbols/) app.
 */
const MAPPING = {
  'house': 'home',
  'house.fill': 'home',
  'calendar': 'calendar-month',
  'gearshape': 'settings',
  'gearshape.fill': 'settings',
  'plus': 'add',
  'chevron.left': 'chevron-left',
  'chevron.right': 'chevron-right',
  'pencil': 'edit',
  'checkmark': 'check',
  'bell': 'notifications',
  'bell.fill': 'notifications-active',
  'star': 'star-border',
  'star.fill': 'star',
  'ellipsis': 'more-horiz',
  'trash': 'delete',
  'folder': 'folder',
  'folder.badge.plus': 'create-new-folder',
  'square.and.pencil': 'edit-note',
  'doc.text': 'description',
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
} as IconMapping;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 * This ensures a consistent look across platforms, and optimal resource usage.
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: ColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return (
    <MaterialIcons
      color={color as string | OpaqueColorValue}
      size={size}
      name={MAPPING[name]}
      style={style}
    />
  );
}
