/*
  globalChartDefaults.js

  This file contains some default chart options that can be applied
  to all charts of any kind such as water level, cold stunning, and fog charts.

  To override more default properties and keep some of the defaults,
  you can spread the default properties into the chart options and set the custom options after:
    const defaultTitle = DEFAULT_TITLE_PROPS("My Custom Title")

    title: {
      ...defaultTitle, // spread the default title props into the chart options
      align: "left", // override the default title alignment
      style: {
        ...defaultTitle.style, // nested objects need their own spread to keep their defaults
        fontSize: "20px", // override the default title font size
      },
    },

  Created by: CJ Quintero
  Created on: 12/15/2026
*/
import { FONT_SIZE, TEXT_COLOR } from "@/config/constants"

export function DEFAULT_NOW_LINE_PROPS() {
  /*
    vertical line marking the current time, labeled "Now"

    This is a function so the time is current whenever the chart is built.

    Returns:
      (object): the default plotLines properties for the now line
  */
  const now = new Date()

  return {
    color: "red",
    width: 2,
    value: now.getTime(),
    dashStyle: "Solid",
    zIndex: 5,
    label: {
      text: 'Now',
      y: 20,
      style: {
        color: TEXT_COLOR,
        fontSize: FONT_SIZE.nowLineLabel,
        fontFamily: "Arial",
      },
    },
  }
}


const fullscreenTooltipEvents = {
  /*
    events to handle tooltip behavior when the chart is in fullscreen mode

    this is needed because we use tooltip.outside = true on the charts
    and this causes the tooltip to break when viewed in full screen mode,
    so this event handler will update the outside property
    when moving from fullscreen to normal mode and vice versa
  */
  fullscreenOpen: function () {
    this.update({ tooltip: { outside: false } });
  },
  fullscreenClose: function () {
    this.update({ tooltip: { outside: true } });
  },
}


export const DEFAULT_CHART_PROPS = {
  /* chart properties */
  type: "line", // default chart type, each series item overrides this if needed
  zoomType: "x",
  backgroundColor: "white",
  style: { fontFamily: "Arial" },
  marginRight: 30,
  marginTop: 100,
  events: fullscreenTooltipEvents,
}


export function DEFAULT_TITLE_PROPS(title) {
  /*
    default title properties for all charts

    Args:
      title (string): the title of the chart

    Returns:
      (object): the default title properties for the chart
  */

  return {
    text: title,
    style: {
      fontSize: FONT_SIZE.title,
      fontWeight: "bold",
      color: TEXT_COLOR,
    },
    useHTML: true,
    align: "center",
  }
}


export function DEFAULT_EXPORT_PROPS(filename = "chart_data") {
  /*
    default exporting properties

    The default exporting menu options and properties in the
    hamburger menu of all charts.

    Args:
      filename (string): the name of the downloaded file when downloading the chart as an image or csv.
        Defaults to "chart_data" if not provided.

    Returns:
      (object): the default exporting properties for the chart
  */

  return {
    enabled: true,
    filename: `${filename}`,
    sourceWidth: 1600,
    sourceHeight: 900,
    scale: 1,
    buttons: {
      contextButton: {
        menuItems: [
          "viewFullscreen",
          "separator",
          "downloadPNG",
          "downloadJPEG",
          "downloadPDF",
          "separator",
          "downloadCSV",
        ],
      },
    },
  }
}


export const DEFAULT_LEGEND_PROPS = {
  /* legend properties */
  enabled: true,
  align: "center",
  verticalAlign: "bottom",
  layout: "horizontal",
  itemStyle: {
    color: TEXT_COLOR,
    fontWeight: "normal",
    fontSize: FONT_SIZE.legend
  },
}


export const DEFAULT_X_AXIS_PROPS = {
  /*
    xAxis properties

    NOTE: The x axis default props will always assume to be time
  */
  type: "datetime",
  labels: {
    formatter: function () {
      const localDate = new Date(this.value)
      const day = localDate.toLocaleDateString("en-US", { weekday: "short" })
      const date = localDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })
      return `<span style="display: block; text-align: center; font-family: Arial;"><b>${day}</b><br>${date}</span>`
    },
    useHTML: true,
    style: {
      fontSize: FONT_SIZE.xAxisLabel,
      fontFamily: "Arial",
      color: TEXT_COLOR,
      whiteSpace: "nowrap"
    },
  },
  title: {
    text: "Time",
    style: {
      fontSize: FONT_SIZE.xAxisTitle,
      fontFamily: "Arial",
      color: TEXT_COLOR,
    },
  },
  // Ensure ticks align to 12 AM
  tickPositioner: function () {
    const DAY = 24 * 3600 * 1000
    const positions = []
    const timezoneOffset = new Date().getTimezoneOffset() * 60 * 1000
    let tick = Math.floor((this.min - timezoneOffset) / DAY) * DAY + timezoneOffset

    // stop on the first tick past the last data point
    positions.push(tick)
    while (tick < this.max) {
      tick += 2 * DAY  // x axis ticks every 2 days
      positions.push(tick)
    }
    return positions
  },
  endOnTick: true,
}


export const DEFAULT_PLOT_PROPS = {
  /*
    plot properties

    NOTE: This default is suited for line and area charts
    and doesn't work well with individual points that are not meant
    to be a continuous line or other charts like bar charts.
  */
  series: {
    marker: {
      enabled: false,
      lineWidth: 1,
    },
    states: {
      inactive: { opacity: 1 }  // do not dim other series when hovering over one
    }
  },
  area: {
    states: {
      hover: {
        lineWidth: 4,
      }
    },
  }
}


export function tooltipHeader(x) {
  /*
    tooltip options for all charts

    Args:
      x (int) - The current x value of the tooltip, expected to be a timestamp in ms

    Returns:
      (str) - The formatted tooltip header with the date and time
  */
  const localDate = new Date(x)
  const date = localDate.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  })
  const time = localDate.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  })
  return `<b>Date: ${date}</b><br><b>Time: ${time}</b><br>`
}
