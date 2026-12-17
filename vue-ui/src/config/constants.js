/*
  constants.js

  This file contains constants for the frontend vue files.

  Created by: CJ Quintero
  Created on: 12/15/2026
*/

// dark teal color for page text and labels
export const TEXT_COLOR = '#0f4f66'

// font sizes for each part of a chart on normal screens
export const DEFAULT_FONT_SIZE = {
  title: "28px",
  xAxisTitle: "20px",
  xAxisLabel: "16px",
  yAxisTitle: "20px",
  yAxisLabel: "26px",
  legend: "14px",
  nowLineLabel: "14px",
  thresholdLabel: "16px",
  tooltip: "16px",
}

// font sizes for each part of a chart on small screens
export const MOBILE_FONT_SIZE = {
  title: "20px",
  xAxisTitle: "14px",
  xAxisLabel: "12px",
  yAxisTitle: "12px",
  yAxisLabel: "12px",
  legend: "12px",
  nowLineLabel: "12px",
  thresholdLabel: "12px",
  tooltip: "12px",
}

// screens this wide or smaller, in px, use the mobile font sizes
const SMALL_SCREEN_WIDTH = 600

// the font sizes for the current screen. This is checked once when the page loads,
// so resizing the window needs a refresh to update the sizes
export const FONT_SIZE = window.innerWidth <= SMALL_SCREEN_WIDTH ? MOBILE_FONT_SIZE : DEFAULT_FONT_SIZE
