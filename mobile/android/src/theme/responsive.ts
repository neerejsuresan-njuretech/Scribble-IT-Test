import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import {
  type AndroidBreakpoint,
  type ResponsiveLayoutInfo,
  computeResponsiveLayout,
} from './responsiveLayout';

export { type AndroidBreakpoint, type ResponsiveLayoutInfo, computeResponsiveLayout };

export function useResponsiveLayout(): ResponsiveLayoutInfo {
  const { width, height } = useWindowDimensions();
  return useMemo(() => computeResponsiveLayout(width, height), [width, height]);
}
