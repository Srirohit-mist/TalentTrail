import { useAppStore } from '@/store/useAppStore';

export function useChartTheme() {
  const theme = useAppStore((s) => s.theme);
  const isLight = theme === 'light';
  return {
    isLight,
    gridStroke: isLight ? 'rgba(27, 20, 51, 0.06)' : 'rgba(27, 20, 51, 0.1)',
    axisStroke: isLight ? '#6E6787' : '#6E6787',
    tickFill: isLight ? '#4A4363' : '#4A4363',
    tooltipStyle: {
      backgroundColor: '#FFFBF4',
      color: '#1B1433',
      borderRadius: '14px',
      border: '2px solid #1B1433',
      boxShadow: '4px 4px 0 #1B1433',
      fontSize: '12px',
      fontWeight: 600,
    },
  };
}
