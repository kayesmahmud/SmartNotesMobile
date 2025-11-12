declare module 'react-native-vector-icons/MaterialCommunityIcons' {
  import type {ComponentType} from 'react';
  import type {TextStyle} from 'react-native';

  export interface MaterialCommunityIconsProps {
    name: string;
    size?: number;
    color?: string;
    style?: TextStyle;
  }

  const MaterialCommunityIcons: ComponentType<MaterialCommunityIconsProps>;
  export default MaterialCommunityIcons;
}
