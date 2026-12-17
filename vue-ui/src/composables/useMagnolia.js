/*
  useMagnolia.js

  Composable file for MagnoliaView.vue. This file contains
  all the js code for MagnoliaView.vue. All HTML code
  should go in the vue file and static
  text should go in /content/MagnoliaContent.js

  Created by: CJ Quintero
  Created on: 11/23/2026
*/

import "highcharts/modules/exporting"
import "highcharts/modules/export-data"
import "highcharts/modules/offline-exporting"
import { ref, onMounted } from "vue"
import { metersToFeet } from "@/utils/seriesUnitConverter"
import { fetchCSVData, parseCSVData } from "@/api/parseChartData"
import { breakLargeGaps } from "@/utils/seriesTimeUtils"
import {
  DEFAULT_CHART_PROPS,
  DEFAULT_EXPORT_PROPS,
  DEFAULT_LEGEND_PROPS,
  DEFAULT_NOW_LINE_PROPS,
  DEFAULT_PLOT_PROPS,
  DEFAULT_TITLE_PROPS,
  DEFAULT_X_AXIS_PROPS,
} from "@/config/globalChartDefaults"
import {
  DEFAULT_THRESHOLD_PROPS,
  DEFAULT_TOOLTIP_PROPS,
  DEFAULT_Y_AXIS_PROPS,
} from "@/config/waterLevelChartDefaults"

// name of the file when downloading the csv
const BASE_FILENAME = "Magnolia_Water_Levels"
const csvURL = `${window.location.origin}/flare/csv-data/Magnolia.csv`

// the longest time between 2 points, in ms, that a line will be drawn across
const MAX_GAP = 3600 * 1000

// colors of lines on the charts
const chartColors = {
  hohonu: 'blue',
  magnoliaTransform: 'purple',
}

// water level, in feet, that can lead to flooding
const FLOOD_THRESHOLD = 5
const FLOOD_THRESHOLD_LABEL = "Approximate water level that can lead to flooding on nearby Ocean Drive."

// the exact CSV column name for each series, and whether it is a prediction or a measurement
const seriesKeys = {
  hohonu: { colName: "hohonu_water_level_measurements", isPrediction: false },
  magnoliaTransform: { colName: "magnolia_transform_water_level_predictions", isPrediction: true },
}


const buildChart = (title) => ({
  /*
    builds the magnolia chart options with the specified title

    Args:
      title (str): The title of the chart

    Returns:
      (object): The Highcharts options for the chart, with no series
  */
  chart: DEFAULT_CHART_PROPS,
  title: DEFAULT_TITLE_PROPS(title),
  exporting: DEFAULT_EXPORT_PROPS(BASE_FILENAME),
  legend: DEFAULT_LEGEND_PROPS,
  xAxis: {
    ...DEFAULT_X_AXIS_PROPS,
    plotLines: [DEFAULT_NOW_LINE_PROPS()], // vertical now line
  },
  yAxis: {
    ...DEFAULT_Y_AXIS_PROPS("Height in feet (D2W)"),
    reversed: true,  // a lower D2W value means a higher water level
    softMin: 3,
    softMax: 9,
    plotLines: [DEFAULT_THRESHOLD_PROPS(FLOOD_THRESHOLD, FLOOD_THRESHOLD_LABEL)], // horizontal threshold line
  },
  plotOptions: DEFAULT_PLOT_PROPS,
  series: [],
  tooltip: DEFAULT_TOOLTIP_PROPS,
})


const chartSeries = (data) => ([
  /*
    creates the series for the chart with the specified data

    Args:
      data (object): An object with the parsed data for each series (hohonu, magnoliaTransform)

    Returns:
      (array): An array of series objects for the chart
  */
  {
    name: "Hohonu Water Level Measurements",
    type: "area",
    data: data.hohonu,
    color: chartColors.hohonu,  // the line itself
    fillColor: "rgba(15, 130, 245, 0.15)",  // light blue fill
    threshold: Infinity,  // fill toward the bottom of the chart
    lineWidth: 3,
    zIndex: 0,
  },
  {
    name: "Magnolia Transform Water Level Predictions",
    type: "line",
    data: data.magnoliaTransform,
    color: chartColors.magnoliaTransform,
    lineWidth: 3,
    zIndex: 1,
  }
])


export function useMagnolia() {
  /*
    main function that fetches, parses, and builds the charts
    for the magnolia page

    Returns:
      chartOptions: the magnolia chart options
      missingDataWarningBanner: the missing data banner that checks for missing
        data from chartOptions
  */

  const missingDataWarningBanner = ref(null)
  const chartOptions = ref({
    // init charts with empty series, then update them after fetching the data
    ...buildChart('Magnolia Water Level Predictions'),
    series: chartSeries({ hohonu: [], magnoliaTransform: [] }),
  })

  const loadCharts = async() => {

    const csvText = await fetchCSVData(csvURL)
    if (!csvText) { return }

    const data = parseCSVData(csvText, seriesKeys)

    // Hohonu is already in feet, so only the predictions need to be converted
    data.magnoliaTransform = metersToFeet(data.magnoliaTransform)

    // break the lines where data is missing
    data.hohonu = breakLargeGaps(data.hohonu, MAX_GAP)
    data.magnoliaTransform = breakLargeGaps(data.magnoliaTransform, MAX_GAP)

    // update the chart options with the new data
    chartOptions.value = {
      ...chartOptions.value,
      series: chartSeries(data),
    }
  }

  // load charts
  onMounted(async() => {
    await loadCharts()
    missingDataWarningBanner.value?.checkForMissingDataAndWarn([chartOptions.value])
  })

  return { chartOptions, missingDataWarningBanner }
}
