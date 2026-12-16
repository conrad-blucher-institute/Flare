/*
  waterLevelChartDefaults.js

  This file contains the default chart options for water level charts.

  To override more default properties and keep some of the defaults,
  you can spread the default properties into the chart options and set the custom options after:
    plotLines: [
      {
        ...DEFAULT_THRESHOLD_PROPS(5, "My Custom Threshold"), // spread the default threshold props into the chart options
        color: "blue", // override the default threshold color
      },
    ],

  Created by: CJ Quintero
  Created on: 12/15/2026
*/
import { FONT_SIZE, TEXT_COLOR } from "@/config/constants"
import { tooltipHeader } from "@/config/globalChartDefaults"

export function DEFAULT_Y_AXIS_PROPS(title) {
  /*
    yAxis properties

    Default y axis properties that are specific to water level charts.

    Args:
      title (string): the label for the y axis

    Returns:
      (object): the default y axis properties for water
        level charts with the given y axis label
  */

  return {
    labels: {
      style: {
        fontSize: FONT_SIZE.yAxisLabel,
        color: TEXT_COLOR,
        fontFamily: "Arial"
      },
    },
    title: {
      text: title,
      style: {
        color: TEXT_COLOR,
        fontSize: FONT_SIZE.yAxisTitle
      },
    },
    startOnTick: true,
    endOnTick: true,
  }
}


export function DEFAULT_THRESHOLD_PROPS(value, title) {
  /*
    plotLines properties for the threshold line

    Args:
      value (number): the y value for the threshold line in feet
      title (string): the label for the threshold line

    Returns:
      (object): the default plotLines properties for water level charts
        with the given threshold value and label
  */

  return {
    value: value,
    color: "red",
    dashStyle: "Dash",
    width: 2,
    zIndex: 4,  // draw above the series lines
    label: {
      text: title,
      align: "left",
      x: 10,
      y: -6,  // sit just above the line instead of on it
      style: {
        color: TEXT_COLOR,
        fontSize: FONT_SIZE.thresholdLabel,
        fontFamily: "Arial",
      },
    },
  }
}


export const DEFAULT_TOOLTIP_PROPS = {
  /* tooltip properties specific to water level charts */
  outside: true,
  shared: false,
  crosshairs: true,
  style: {
    fontSize: FONT_SIZE.tooltip,
    padding: "8px",
    color: TEXT_COLOR,
    fontFamily: "Arial",
  },
  formatter: function () {
    return tooltipHeader(this.x) + `<b>${this.series.name}:</b> ${this.y.toFixed(1)} ft`
  },
}
