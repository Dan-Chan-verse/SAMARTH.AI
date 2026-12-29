/**
 * Samarth AI - Chart.js Wrappers & Configurations
 * All charts use Chart.js v4 via CDN
 */

// ---- Default Chart Configuration ----
const defaultOptions = {
  responsive: true,
  maintainAspectRatio: false,
  animation: {
    duration: 750,
    easing: 'easeOutQuart'
  },
  interaction: {
    mode: 'index',
    intersect: false
  },
  plugins: {
    legend: {
      display: false
    },
    tooltip: {
      backgroundColor: 'rgba(11, 19, 43, 0.9)',
      titleColor: '#fff',
      bodyColor: '#e2e8f0',
      borderColor: 'rgba(249, 115, 22, 0.3)',
      borderWidth: 1,
      padding: 12,
      cornerRadius: 8,
      displayColors: true,
      usePointStyle: true
    }
  },
  scales: {
    x: {
      grid: {
        display: false,
        drawBorder: false
      },
      ticks: {
        color: '#94a3b8',
        font: { size: 11 },
        maxTicksLimit: 8
      }
    },
    y: {
      grid: {
        color: 'rgba(148, 163, 184, 0.1)',
        drawBorder: false
      },
      ticks: {
        color: '#94a3b8',
        font: { size: 11 },
        padding: 8
      }
    }
  }
};

// ---- Color Palette ----
const CHART_COLORS = {
  primary: '#F97316',      // Saffron
  primaryLight: 'rgba(249, 115, 22, 0.15)',
  secondary: '#3A506B',    // Navy
  success: '#16A34A',      // Emerald
  warning: '#F59E0B',      // Amber
  danger: '#F43F5E',       // Rose
  info: '#0EA5E9',         // Sky
  grid: 'rgba(148, 163, 184, 0.1)',
  text: '#94a3b8',
  background: 'transparent'
};

// ---- Gradient Helpers ----
function createGradient(ctx, colorStops) {
  const gradient = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
  colorStops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  return gradient;
}

// ---- Chart Creators ----

/**
 * Line chart for vitals trends (24h, 7d, 30d)
 */
export function createVitalsChart(ctx, data, options = {}) {
  const { metric, label, color, fillColor } = options;

  const datasets = [{
    label,
    data: data.map(d => ({ x: d.timestamp, y: d[metric] })),
    borderColor: color || CHART_COLORS.primary,
    backgroundColor: fillColor || CHART_COLORS.primaryLight,
    borderWidth: 2,
    fill: true,
    tension: 0.3,
    pointRadius: 0,
    pointHoverRadius: 5,
    pointHoverBackgroundColor: color || CHART_COLORS.primary,
    pointHoverBorderColor: '#fff',
    pointHoverBorderWidth: 2
  }];

  // Add reference zone for specific metrics
  if (metric === 'hrv') {
    datasets.push({
      label: 'Healthy range',
      data: data.map(d => ({ x: d.timestamp, y: 50 })),
      borderColor: CHART_COLORS.success,
      borderWidth: 1,
      borderDash: [5, 5],
      fill: false,
      pointRadius: 0,
      type: 'line'
    });
  }

  return new Chart(ctx, {
    type: 'line',
    data: { datasets },
    options: {
      ...defaultOptions,
      plugins: {
        ...defaultOptions.plugins,
        tooltip: {
          ...defaultOptions.plugins.tooltip,
          callbacks: {
            label: (context) => {
              const value = context.parsed.y;
              const unit = getMetricUnit(metric);
              return `${label}: ${value}${unit}`;
            }
          }
        }
      },
      scales: {
        ...defaultOptions.scales,
        x: {
          ...defaultOptions.scales.x,
          type: 'time',
          time: {
            unit: getTimeUnit(data.length),
            displayFormats: getTimeFormat(data.length)
          }
        },
        y: {
          ...defaultOptions.scales.y,
          title: {
            display: true,
            text: getMetricUnit(metric),
            color: CHART_COLORS.text,
            font: { size: 11, weight: '500' }
          },
          suggestedMin: getMetricMin(metric),
          suggestedMax: getMetricMax(metric)
        }
      }
    }
  });
}

/**
 * Multi-metric chart (small multiples or combined)
 */
export function createMultiVitalsChart(ctx, data, metrics) {
  const datasets = metrics.map((m, i) => ({
    label: m.label,
    data: data.map(d => ({ x: d.timestamp, y: d[m.key] })),
    borderColor: m.color,
    backgroundColor: m.fillColor,
    borderWidth: 2,
    fill: false,
    tension: 0.3,
    pointRadius: 0,
    pointHoverRadius: 5,
    yAxisID: m.yAxisID || 'y'
  }));

  const scales = {
    x: {
      ...defaultOptions.scales.x,
      type: 'time',
      time: {
        unit: getTimeUnit(data.length),
        displayFormats: getTimeFormat(data.length)
      }
    },
    y: {
      ...defaultOptions.scales.y,
      position: 'left',
      title: { display: true, text: metrics[0]?.unit || '', color: CHART_COLORS.text, font: { size: 11 } }
    }
  };

  // Add secondary y-axis if needed
  if (metrics.some(m => m.yAxisID === 'y1')) {
    scales.y1 = {
      ...defaultOptions.scales.y,
      position: 'right',
      grid: { drawOnChartArea: false },
      title: { display: true, text: metrics.find(m => m.yAxisID === 'y1')?.unit || '', color: CHART_COLORS.text, font: { size: 11 } }
    };
  }

  return new Chart(ctx, {
    type: 'line',
    data: { datasets },
    options: {
      ...defaultOptions,
      scales
    }
  });
}

/**
 * Assessment history bar chart
 */
export function createAssessmentHistoryChart(ctx, assessments) {
  const types = ['GAD7', 'PHQ9', 'PSS10', 'COPSOQ'];
  const colors = {
    GAD7: CHART_COLORS.primary,
    PHQ9: CHART_COLORS.info,
    PSS10: CHART_COLORS.warning,
    COPSOQ: CHART_COLORS.success
  };

  const datasets = types.map(type => {
    const typeData = assessments.filter(a => a.type === type).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    return {
      label: type,
      data: typeData.map(a => ({ x: a.timestamp, y: a.score })),
      borderColor: colors[type],
      backgroundColor: colors[type] + '33',
      borderWidth: 2,
      fill: false,
      tension: 0.2,
      pointRadius: 4,
      pointHoverRadius: 6
    };
  });

  return new Chart(ctx, {
    type: 'line',
    data: { datasets },
    options: {
      ...defaultOptions,
      plugins: {
        ...defaultOptions.plugins,
        legend: {
          display: true,
          position: 'top',
          labels: {
            color: CHART_COLORS.text,
            font: { size: 12 },
            usePointStyle: true,
            padding: 16
          }
        }
      },
      scales: {
        ...defaultOptions.scales,
        x: {
          ...defaultOptions.scales.x,
          type: 'time',
          time: { unit: 'week', displayFormats: { week: 'MMM d' } }
        },
        y: {
          ...defaultOptions.scales.y,
          title: { display: true, text: 'Score', color: CHART_COLORS.text, font: { size: 11 } },
          suggestedMin: 0,
          suggestedMax: 80
        }
      }
    }
  });
}

/**
 * Distress band gauge / radial chart
 */
export function createDistressGauge(ctx, score) {
  const band = score <= 33 ? 'steady' : score <= 66 ? 'watch' : 'needs_support';
  const bandColors = {
    steady: CHART_COLORS.success,
    watch: CHART_COLORS.warning,
    needs_support: CHART_COLORS.danger
  };

  return new Chart(ctx, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [score, 100 - score],
        backgroundColor: [bandColors[band], 'rgba(148, 163, 184, 0.1)'],
        borderWidth: 0,
        circumference: 180,
        rotation: -90
      }]
    },
    options: {
      ...defaultOptions,
      cutout: '80%',
      plugins: {
        ...defaultOptions.plugins,
        tooltip: { enabled: false }
      }
    }
  });
}

/**
 * Bar chart for driver contributions
 */
export function createDriversChart(ctx, drivers) {
  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels: drivers.map(d => d.plainLanguage),
      datasets: [{
        label: 'Contribution',
        data: drivers.map(d => d.contribution),
        backgroundColor: drivers.map((_, i) => [
          CHART_COLORS.primary,
          CHART_COLORS.info,
          CHART_COLORS.warning
        ][i]),
        borderRadius: 6,
        maxBarThickness: 40
      }]
    },
    options: {
      ...defaultOptions,
      indexAxis: 'y',
      plugins: {
        ...defaultOptions.plugins,
        tooltip: {
          ...defaultOptions.plugins.tooltip,
          callbacks: {
            label: (context) => `Contribution: ${context.parsed.x.toFixed(1)}%`
          }
        }
      },
      scales: {
        ...defaultOptions.scales,
        x: {
          ...defaultOptions.scales.x,
          title: { display: true, text: 'Contribution to score (%)', color: CHART_COLORS.text, font: { size: 11 } },
          suggestedMin: 0,
          suggestedMax: Math.max(...drivers.map(d => d.contribution)) * 1.3
        },
        y: {
          ...defaultOptions.scales.y,
          grid: { display: false }
        }
      }
    }
  });
}

/**
 * Participation / Utilization donut chart
 */
export function createParticipationChart(ctx, data) {
  return new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(data),
      datasets: [{
        data: Object.values(data),
        backgroundColor: [
          CHART_COLORS.success,
          CHART_COLORS.warning,
          CHART_COLORS.danger,
          CHART_COLORS.info
        ],
        borderWidth: 2,
        borderColor: CHART_COLORS.background
      }]
    },
    options: {
      ...defaultOptions,
      cutout: '65%',
      plugins: {
        ...defaultOptions.plugins,
        legend: {
          display: true,
          position: 'bottom',
          labels: { color: CHART_COLORS.text, font: { size: 11 }, padding: 12, usePointStyle: true }
        }
      }
    }
  });
}

/**
 * Trend sparkline (mini chart)
 */
export function createSparkline(ctx, data, color = CHART_COLORS.primary) {
  return new Chart(ctx, {
    type: 'line',
    data: {
      datasets: [{
        data,
        borderColor: color,
        backgroundColor: color + '22',
        borderWidth: 2,
        fill: true,
        tension: 0.3,
        pointRadius: 0
      }]
    },
    options: {
      ...defaultOptions,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { x: { display: false }, y: { display: false } },
      elements: { line: { borderWidth: 1.5 } }
    }
  });
}

// ---- Helper Functions ----

function getMetricUnit(metric) {
  const units = {
    heartRate: ' bpm',
    hrv: ' ms',
    spo2: '%',
    sleepHours: ' hrs',
    sleepQuality: '/100',
    steps: '',
    skinTemp: '°C'
  };
  return units[metric] || '';
}

function getMetricMin(metric) {
  const mins = { heartRate: 40, hrv: 0, spo2: 85, sleepHours: 0, sleepQuality: 0, steps: 0, skinTemp: 34 };
  return mins[metric];
}

function getMetricMax(metric) {
  const maxs = { heartRate: 120, hrv: 100, spo2: 100, sleepHours: 12, sleepQuality: 100, steps: 20000, skinTemp: 39 };
  return maxs[metric];
}

function getTimeUnit(dataPoints) {
  if (dataPoints <= 24) return 'hour';
  if (dataPoints <= 168) return 'day';
  return 'week';
}

function getTimeFormat(dataPoints) {
  if (dataPoints <= 24) return { hour: 'HH:mm' };
  if (dataPoints <= 168) return { day: 'MMM d' };
  return { week: 'MMM d' };
}

// ---- Chart Registry for Cleanup ----
const chartRegistry = new Map();

export function registerChart(key, chart) {
  chartRegistry.set(key, chart);
}

export function destroyChart(key) {
  const chart = chartRegistry.get(key);
  if (chart) {
    chart.destroy();
    chartRegistry.delete(key);
  }
}

export function destroyAllCharts() {
  chartRegistry.forEach(chart => chart.destroy());
  chartRegistry.clear();
}

// ---- Theme Update Helper ----
export function updateChartTheme(chart, isDark) {
  const textColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(148, 163, 184, 0.15)';

  chart.options.scales.x.ticks.color = textColor;
  chart.options.scales.y.ticks.color = textColor;
  chart.options.scales.x.grid.color = gridColor;
  chart.options.scales.y.grid.color = gridColor;

  if (chart.options.plugins.legend) {
    chart.options.plugins.legend.labels.color = textColor;
  }

  chart.update('none');
}