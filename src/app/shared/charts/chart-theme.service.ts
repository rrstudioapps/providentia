import { Injectable, computed, inject } from '@angular/core';
import { ThemeService } from '../../core/theme/theme.service';
import { CHART_PALETTE, ChartPalette } from './chart-palette';

/**
 * Builds the ECharts theme object from the active light/dark mode.
 * Charts receive it through <app-chart>, which re-renders on theme change.
 */
@Injectable({ providedIn: 'root' })
export class ChartThemeService {
  private readonly themeService = inject(ThemeService);

  readonly palette = computed<ChartPalette>(() =>
    this.themeService.isDark() ? CHART_PALETTE.dark : CHART_PALETTE.light,
  );

  readonly theme = computed(() => {
    const p = this.palette();
    const axisCommon = {
      axisLine: { show: true, lineStyle: { color: p.axis } },
      axisTick: { show: false },
      axisLabel: { color: p.muted, fontSize: 11, margin: 12 },
      splitLine: { show: true, lineStyle: { color: p.grid, type: 'solid' as const } },
      nameTextStyle: { color: p.muted },
    };
    return {
      color: [...p.series],
      backgroundColor: 'transparent',
      textStyle: { fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', color: p.ink2 },
      grid: { left: 8, right: 12, top: 16, bottom: 8, outerBoundsMode: 'same' as const, outerBoundsContain: 'axisLabel' as const },
      categoryAxis: { ...axisCommon, splitLine: { show: false } },
      valueAxis: { ...axisCommon, axisLine: { show: false } },
      timeAxis: { ...axisCommon, splitLine: { show: false } },
      legend: {
        textStyle: { color: p.ink2, fontSize: 12 },
        icon: 'roundRect',
        itemWidth: 10,
        itemHeight: 10,
        itemGap: 16,
      },
      tooltip: {
        backgroundColor: p.surface,
        borderColor: p.border,
        borderWidth: 1,
        padding: [8, 12],
        textStyle: { color: p.ink, fontSize: 12 },
        extraCssText: 'border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.12);',
        axisPointer: {
          lineStyle: { color: p.axis },
          crossStyle: { color: p.axis },
          shadowStyle: { color: 'rgba(127,127,127,0.08)' },
        },
      },
      line: { symbol: 'circle', symbolSize: 8, showSymbol: false, lineStyle: { width: 2 }, smooth: false },
      bar: { barMaxWidth: 28 },
    };
  });
}
