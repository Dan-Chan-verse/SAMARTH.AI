/**
 * Samarth AI - Transparent Demo Scoring Model
 *
 * This is a DEMONSTRATION MODEL ONLY - not a clinical diagnostic tool.
 * All outputs are simulated and must not be used for clinical decisions.
 *
 * Interface: score(vitals, assessments, medical) -> { score, band, confidence, drivers[], weeklyChange, disclaimer }
 */

// ---- Configuration (Transparent & Adjustable) ----
const SCORING_CONFIG = {
  // Factor weights (must sum to 1.0)
  weights: {
    hrvTrend: 0.25,          // Heart Rate Variability trend (7-day)
    sleepQuality: 0.20,      // Sleep quality & duration
    restingHRTrend: 0.15,    // Resting heart rate trend
    phq9Score: 0.20,         // PHQ-9 depression score
    gad7Score: 0.10,         // GAD-7 anxiety score
    pss10Score: 0.10          // PSS-10 perceived-stress score
  },

  // Band thresholds (0-100 score)
  bands: {
    steady: { max: 33, label: 'Steady', color: 'steady' },
    watch: { max: 66, label: 'Watch', color: 'watch' },
    needs_support: { max: 100, label: 'Needs support', color: 'needs_support' }
  },

  // Normalization ranges for each factor (min, max) -> maps to 0-100
  normalization: {
    hrvTrend: { min: -15, max: 15 },        // ms change per week
    sleepQuality: { min: 30, max: 90 },     // 0-100 quality score
    restingHRTrend: { min: -10, max: 10 },  // bpm change per week
    phq9Score: { min: 0, max: 27 },         // PHQ-9 total
    gad7Score: { min: 0, max: 21 },         // GAD-7 total
    pss10Score: { min: 0, max: 40 }          // PSS-10 total
  },

  // Driver descriptions (plain language)
  driverDescriptions: {
    hrvTrend: {
      positive: 'Heart rate variability improving — good recovery',
      negative: 'Heart rate variability declining — reduced recovery capacity',
      neutral: 'Heart rate variability stable'
    },
    sleepQuality: {
      positive: 'Sleep quality and duration improving',
      negative: 'Sleep quality declining or insufficient duration',
      neutral: 'Sleep patterns stable'
    },
    restingHRTrend: {
      positive: 'Resting heart rate decreasing — better cardiovascular fitness',
      negative: 'Resting heart rate increasing — possible stress or fatigue',
      neutral: 'Resting heart rate stable'
    },
    phq9Score: {
      positive: 'Low depressive symptom burden',
      negative: 'Elevated depressive symptoms',
      neutral: 'Mild depressive symptoms'
    },
    gad7Score: {
      positive: 'Low anxiety symptom burden',
      negative: 'Elevated anxiety symptoms',
      neutral: 'Mild anxiety symptoms'
    },
    pss10Score: {
      positive: 'Lower perceived stress score',
      negative: 'Higher perceived stress score',
      neutral: 'Perceived stress score is in the middle of its range'
    }
  }
};

/**
 * Normalize a value to 0-100 scale based on configured range
 * Higher normalized value = more distress (worse)
 */
function normalize(value, { min, max }, invert = false) {
  const clamped = Math.max(min, Math.min(max, value));
  const normalized = ((clamped - min) / (max - min)) * 100;
  return invert ? 100 - normalized : normalized;
}

/**
 * Calculate weekly trend for a metric
 */
function calculateWeeklyTrend(data, valueKey, days = 7) {
  if (!data || data.length < 2) return { change: 0, direction: 'stable', percentChange: 0 };

  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - days);

  const recent = data
    .filter(d => new Date(d.timestamp) >= cutoff)
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  if (recent.length < 2) return { change: 0, direction: 'stable', percentChange: 0 };

  const first = recent[0][valueKey];
  const last = recent[recent.length - 1][valueKey];
  const change = last - first;
  const percentChange = first !== 0 ? ((change / first) * 100) : 0;

  let direction = 'stable';
  if (Math.abs(percentChange) > 5) {
    direction = percentChange > 0 ? 'increasing' : 'decreasing';
  }

  return { change, direction, percentChange: Number(percentChange.toFixed(1)) };
}

/**
 * Get latest assessment score by type
 */
function getLatestAssessmentScore(assessments, type) {
  const filtered = assessments
    .filter(a => a.type === type)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return filtered[0]?.score ?? null;
}

/**
 * Get driver description based on factor and trend
 */
function getDriverDescription(factor, trend) {
  const desc = SCORING_CONFIG.driverDescriptions[factor];
  if (!desc) return 'Unknown factor';

  if (trend > 5) return desc.negative;
  if (trend < -5) return desc.positive;
  return desc.neutral;
}

/**
 * Main scoring function
 * @param {Array} vitals - Array of vitals readings (sorted by timestamp)
 * @param {Array} assessments - Array of assessment results
 * @param {Array} medical - Array of medical records
 * @returns {Object} Score result with band, confidence, drivers, weeklyChange
 */
export function score(vitals = [], assessments = [], medical = []) {
  // ---- 1. Compute Factor Scores (0-100, higher = more distress) ----

  // HRV Trend (7-day)
  const hrvTrend = calculateWeeklyTrend(vitals, 'hrv', 7);
  const hrvScore = normalize(hrvTrend.change, SCORING_CONFIG.normalization.hrvTrend, true); // Invert: decreasing HRV = worse

  // Sleep Quality (7-day average)
  const recentVitals = vitals.filter(v => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 7);
    return new Date(v.timestamp) >= cutoff;
  });
  const avgSleepQuality = recentVitals.length > 0
    ? recentVitals.reduce((sum, v) => sum + v.sleepQuality, 0) / recentVitals.length
    : 60;
  const sleepScore = normalize(avgSleepQuality, SCORING_CONFIG.normalization.sleepQuality, true); // Invert: lower quality = worse

  // Resting HR Trend (7-day) - use morning/lowest readings
  const morningVitals = vitals.filter(v => {
    const hour = new Date(v.timestamp).getHours();
    return hour >= 5 && hour <= 9;
  });
  const hrTrend = calculateWeeklyTrend(morningVitals, 'heartRate', 7);
  const hrScore = normalize(hrTrend.change, SCORING_CONFIG.normalization.restingHRTrend); // Increasing HR = worse

  // PHQ-9 Score
  const phq9Score = getLatestAssessmentScore(assessments, 'PHQ9');
  const phq9Normalized = phq9Score !== null
    ? normalize(phq9Score, SCORING_CONFIG.normalization.phq9Score)
    : 25; // Default moderate if no data

  // GAD-7 Score
  const gad7Score = getLatestAssessmentScore(assessments, 'GAD7');
  const gad7Normalized = gad7Score !== null
    ? normalize(gad7Score, SCORING_CONFIG.normalization.gad7Score)
    : 25;

  // PSS-10 Score
  const pss10Score = getLatestAssessmentScore(assessments, 'PSS10');
  const pss10Normalized = pss10Score !== null
    ? normalize(pss10Score, SCORING_CONFIG.normalization.pss10Score)
    : 30;

  // ---- 2. Weighted Composite Score ----
  const weights = SCORING_CONFIG.weights;
  const compositeScore = Math.round(
    hrvScore * weights.hrvTrend +
    sleepScore * weights.sleepQuality +
    hrScore * weights.restingHRTrend +
    phq9Normalized * weights.phq9Score +
    gad7Normalized * weights.gad7Score +
    pss10Normalized * weights.pss10Score
  );

  // ---- 3. Determine Band ----
  let band = 'needs_support';
  for (const [key, config] of Object.entries(SCORING_CONFIG.bands)) {
    if (compositeScore <= config.max) {
      band = key;
      break;
    }
  }

  // ---- 4. Calculate Confidence Range ----
  // Based on data completeness
  let dataCompleteness = 0;
  if (vitals.length >= 7) dataCompleteness += 0.25;
  if (recentVitals.length >= 5) dataCompleteness += 0.15;
  if (morningVitals.length >= 3) dataCompleteness += 0.1;
  if (phq9Score !== null) dataCompleteness += 0.2;
  if (gad7Score !== null) dataCompleteness += 0.15;
  if (pss10Score !== null) dataCompleteness += 0.15;

  // Confidence narrows with more data
  const baseConfidence = 0.5 + (dataCompleteness * 0.4); // 0.5 to 0.9
  const margin = 0.15 * (1 - dataCompleteness); // ±15% to ±5%
  const confidence = [
    Math.max(0, Number((baseConfidence - margin).toFixed(2))),
    Math.min(1, Number((baseConfidence + margin).toFixed(2)))
  ];

  // ---- 5. Identify Top 3 Drivers ----
  const factors = [
    { key: 'hrvTrend', score: hrvScore, weight: weights.hrvTrend, trend: hrvTrend.percentChange },
    { key: 'sleepQuality', score: sleepScore, weight: weights.sleepQuality, trend: 0 },
    { key: 'restingHRTrend', score: hrScore, weight: weights.restingHRTrend, trend: hrTrend.percentChange },
    { key: 'phq9Score', score: phq9Normalized, weight: weights.phq9Score, trend: 0 },
    { key: 'gad7Score', score: gad7Normalized, weight: weights.gad7Score, trend: 0 },
    { key: 'pss10Score', score: pss10Normalized, weight: weights.pss10Score, trend: 0 }
  ];

  // Contribution = score * weight
  const drivers = factors
    .map(f => ({
      factor: f.key,
      contribution: Number((f.score * f.weight).toFixed(2)),
      plainLanguage: getDriverDescription(f.key, f.trend),
      trend: f.trend
    }))
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 3);

  // ---- 6. Weekly Change Summary ----
  const changes = [];
  if (hrvTrend.percentChange !== 0) changes.push(`HRV ${hrvTrend.percentChange > 0 ? 'up' : 'down'} ${Math.abs(hrvTrend.percentChange)}%`);
  if (hrTrend.percentChange !== 0) changes.push(`resting HR ${hrTrend.percentChange > 0 ? 'up' : 'down'} ${Math.abs(hrTrend.percentChange)}%`);

  const sleepTrend = calculateWeeklyTrend(recentVitals, 'sleepQuality', 7);
  if (sleepTrend.percentChange !== 0) changes.push(`sleep quality ${sleepTrend.percentChange > 0 ? 'up' : 'down'} ${Math.abs(sleepTrend.percentChange)}%`);

  const weeklyChange = changes.length > 0
    ? changes.join(', ')
    : 'No significant changes from last week';

  // ---- 7. Return Result ----
  return {
    score: compositeScore,
    band,
    confidence,
    drivers,
    weeklyChange,
    disclaimer: 'Not a diagnosis.',
    // Debug info (not shown to users)
    _debug: {
      factorScores: {
        hrvTrend: hrvScore,
        sleepQuality: sleepScore,
        restingHRTrend: hrScore,
        phq9: phq9Normalized,
        gad7: gad7Normalized,
        pss10: pss10Normalized
      },
      dataCompleteness: Number(dataCompleteness.toFixed(2)),
      weights: SCORING_CONFIG.weights
    }
  };
}

/**
 * Get band configuration
 */
export function getBandConfig(band) {
  return SCORING_CONFIG.bands[band] || SCORING_CONFIG.bands.needs_support;
}

/**
 * Get scoring configuration (for transparency/debugging)
 */
export function getScoringConfig() {
  return { ...SCORING_CONFIG };
}

/**
 * Export scoring logic documentation
 */
export function getScoringDocumentation() {
  return `
# Samarth AI - Demo Scoring Model Documentation

## Overview
This is a transparent, demonstration-only scoring model for early distress indication.
It is NOT a diagnostic tool and MUST NOT be used for clinical decisions.

## Factor Weights
${Object.entries(SCORING_CONFIG.weights).map(([k, v]) => `- ${k}: ${(v * 100).toFixed(0)}%`).join('\n')}

## Band Thresholds
${Object.entries(SCORING_CONFIG.bands).map(([k, v]) => `- ${k}: 0-${v.max} (${v.label})`).join('\n')}

## Normalization Ranges
${Object.entries(SCORING_CONFIG.normalization).map(([k, v]) => `- ${k}: ${v.min} to ${v.max}`).join('\n')}

## Confidence Calculation
Based on data completeness across 6 factors:
- 7+ days vitals: +25%
- 5+ recent sleep readings: +15%
- 3+ morning HR readings: +10%
- Recent PHQ-9: +20%
- Recent GAD-7: +15%
- Recent PSS-10: +15%

Confidence range: 50% (minimal data) to 90% (complete data)

## Disclaimer
All data is SIMULATED. This model has not been clinically validated.
"Not a diagnosis." is displayed permanently alongside all scores.
  `.trim();
}
