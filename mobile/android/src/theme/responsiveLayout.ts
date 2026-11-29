export type AndroidBreakpoint = 'compact' | 'phone' | 'tablet';

export interface ResponsiveLayoutInfo {
  width: number;
  height: number;
  breakpoint: AndroidBreakpoint;
  isCompact: boolean;
  isTablet: boolean;
  isLandscape: boolean;
  contentMaxWidth?: number;
  metricBoxWidth: '100%' | '48%' | '23.5%';
  portalOptionWidth: '100%' | '48%' | '23.5%';
  horizontalPadding: number;
}

export function computeResponsiveLayout(width: number, height: number): ResponsiveLayoutInfo {
  const breakpoint: AndroidBreakpoint =
    width >= 600 ? 'tablet' : width < 360 ? 'compact' : 'phone';
  const isCompact = breakpoint === 'compact';
  const isTablet = breakpoint === 'tablet';
  const isLandscape = width > height;

  return {
    width,
    height,
    breakpoint,
    isCompact,
    isTablet,
    isLandscape,
    contentMaxWidth: isTablet ? 820 : undefined,
    metricBoxWidth: isCompact ? '100%' : isTablet ? '23.5%' : '48%',
    portalOptionWidth: isCompact ? '100%' : isTablet ? '23.5%' : '48%',
    horizontalPadding: isTablet ? 24 : isCompact ? 12 : 16,
  };
}
