/*
  useMagnolia.js

  Composable file for MagnoliaView.vue. This file contains
  all the js code for MagnoliaView.vue. All HTML code
  should go in the vue file and hard coded static
  text/values should go in /content/MagnoliaContent.js

  Created by: CJ Quintero
  Created on: 11/23/2026
*/
import "highcharts/modules/exporting"
import "highcharts/modules/export-data"
import "highcharts/modules/offline-exporting"
import { ref, onMounted } from "vue"
import { metersToFeet } from "@/utils/seriesUnitConverter"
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


const buildChart = (title) => ({
  /*
    builds the magnolia chart options with the specified title

    Args:
      title (str) - The title of the chart

    Returns:
      (object) - The Highcharts options for the chart, with no series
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


const fetchData = async () => {
  /*
    fetches the CSV data from the specified URL and returns it as text

    Returns:
      (str) - The CSV data as text or null if there was an error
  */

  try {
    const resp = await fetch(csvURL)
    if (!resp.ok) {
      throw new Error("Failed to fetch CSV data")
    }

    const csvText = await resp.text()
    return csvText
  } catch (error) {
    console.error("Error fetching CSV data:", error)
    return null
  }
}


const parseData = (csvText) => {
  /*
    parses the CSV data and returns it as an array of objects

    Args:
      csvText (str) - The CSV data as text

    Returns:
      (object) - An object with the parsed data for each series (hohonu, magnoliaTransform)
  */

  const lines = csvText.trim().split(/\r?\n/);
  const header = lines[0].split(",");
  const col = (name) => header.indexOf(name);

  const data = {
    hohonu: [],
    magnoliaTransform: [],
  }

  // map the exact column name to the data key
  const keys = {
    hohonu: "hohonu_water_level_measurements",
    magnoliaTransform: "magnolia_transform_water_level_predictions",
  }

  lines.slice(1).forEach((line) => {
    const values = line.split(",")

    // timestamp is the first column (the df index), stored in UTC
    const [year, month, day, hour, minute, second] = values[0].split(/[- :]/).map(Number)
    const time = Date.UTC(year, month - 1, day, hour, minute, second || 0)
    if (isNaN(time)) {
      // skip this row if the timestamp is invalid
      return
    }

    // extract the columns and push the data to the corresponding arrays
    for (const [key, name] of Object.entries(keys)) {
      const raw = values[col(name)]
      if (raw && !isNaN(+raw)) {
        data[key].push([time, +raw])
      }
    }
  })

  return data
}


const breakLargeGaps = (points, maxGap) => {
  /*
    inserts a null point between points that are too far apart,
    so the chart line breaks instead of stretching over missing data

    NOTE: Blank CSV cells can't be used to find gaps, since the measurements and
    predictions have different intervals and leave blanks in each other's rows
    when the data is combined. Instead, we check the time between points
    and insert a null point if the gap is too large.

    Args:
      points (array) - The [time, value] points of a series, sorted by time
      maxGap (int) - The longest time between 2 points to draw a line across, in ms

    Returns:
      (array) - The points with a null point added in each large gap
  */

  // flatMap lets each point return 1 or 2 points, then flattens them all into one array
  return points.flatMap((point, i) => {
    // the first point has no previous point, so prev is undefined and there is no gap to check
    const prev = points[i - 1]

    // compare the time between the current point and the previous point to see if it's too large
    const isLargeGap = prev && point[0] - prev[0] > maxGap

    // Highcharts breaks the line at null values, so for a large gap, add a null
    // point 1 ms after the previous point. Otherwise, keep the point as is
    return isLargeGap ? [[prev[0] + 1, null], point] : [point]
  })
}


const chartSeries = (data) => ([
  /*
    creates the series for the chart with the specified data

    Args:
      data (object) - An object with the parsed data for each series (hohonu, magnoliaTransform)

    Returns:
      (array) - An array of series objects for the chart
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
      chartOptions - the magnolia chart options
      missingDataWarningBanner - the missing data banner that checks for missing
        data from chartOptions
  */
  // initialize the chart options with empty series
  const chartOptions = ref({
    ...buildChart('Magnolia Water Level Predictions'),
    series: chartSeries({ hohonu: [], magnoliaTransform: [] }),
  })
  const missingDataWarningBanner = ref(null)

  const loadCharts = async() => {
    // fetch, parse, and convert the data for the charts
    const csvText = await fetchData()
    if (!csvText) {
      console.error("No CSV data to load into charts")
      return
    }

    const data = parseData(csvText)

    // Hohonu is already in feet, so only the predictions need to be converted
    data.magnoliaTransform = metersToFeet(data.magnoliaTransform)

    // filter measurements to only be in the past
    // and predictions to only be in the future
    const now = Date.now()
    data.hohonu = data.hohonu.filter(([time]) => time <= now)
    data.magnoliaTransform = data.magnoliaTransform.filter(([time]) => time >= now)

    // break the lines where data is missing
    data.hohonu = breakLargeGaps(data.hohonu, MAX_GAP)
    data.magnoliaTransform = breakLargeGaps(data.magnoliaTransform, MAX_GAP)

    // update the chart options with the new data
    chartOptions.value = {
      ...buildChart('Magnolia Water Level Predictions'),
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
