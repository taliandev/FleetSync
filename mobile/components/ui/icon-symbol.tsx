// components/IconSymbol.tsx
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolView } from 'expo-symbols';
import { Platform } from 'react-native';
import { SymbolWeight } from 'expo-symbols';
import { OpaqueColorValue, StyleProp, TextStyle } from 'react-native';

type IconKey =
	| 'home'
	| 'trips'
	| 'notifications'
	| 'profile'
	| 'map'
	| 'send'
	| 'code'
	| 'settings';

const IOS_SYMBOL_FROM_KEY: Record<IconKey, string> = {
	home: 'house.fill',
	trips: 'shippingbox.fill',
	notifications: 'bell.fill',
	profile: 'person.crop.circle.fill',
	map: 'map.fill',
	send: 'paperplane.fill',
	code: 'chevron.left.forwardslash.chevron.right',
	settings: 'gearshape.fill',
};

const MATERIAL_FROM_KEY: Record<IconKey, React.ComponentProps<typeof MaterialIcons>['name']> = {
	home: 'home',
	trips: 'map', // use map icon for track
	notifications: 'notifications',
	profile: 'person',
	map: 'map',
	send: 'send',
	code: 'code',
	settings: 'settings',
};

export function IconSymbol({
  name,
  size = 24,
  color,
  style,
  weight = 'regular',
}: {
	name: IconKey;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  if (Platform.OS === 'ios') {
    return (
      <SymbolView
				// TS types for SymbolView names are restrictive; cast for our logical keys
				name={IOS_SYMBOL_FROM_KEY[name] as any}
        size={size}
        weight={weight}
        tintColor={color}
				style={style as any}
      />
    );
  }
	const materialName = MATERIAL_FROM_KEY[name];
  return <MaterialIcons name={materialName} size={size} color={color} style={style} />;
}