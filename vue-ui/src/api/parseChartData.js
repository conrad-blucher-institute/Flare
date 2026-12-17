/*
  parseChartData.js

  This file contains functions for fetching and parsing CSV data for any chart.

  Created by: CJ Quintero
  Created on: 12/16/2026
*/

export async function fetchCSVData(csvURL) {
  /*
    fetches the CSV data from the specified URL and returns it as text

    Args:
      csvURL (str): The URL of the CSV file to fetch

    Returns:
      (str | null): The CSV data as text or null if there was an error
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


export function parseCSVData(csvText, seriesKeys) {
  /*
    parses the CSV text data and returns the data points for each series

    NOTE: TWC parsing is unique and is not supported by this function.
    This is because ensemble members need to be parsed in a specific way
    that doesn't fit the general pattern of this function.

    Args:
      csvText (str): The CSV data as text
      seriesKeys (object): An object mapping each series key to its metadata

        (colName): The exact column name in the CSV for this series
        (isPrediction): true for predictions, which only keeps points from now on, or
          false for measurements, which only keeps points up to now. Leave it out to keep every point.

        Example:
        {
          hohonu: { colName: "hohonu_water_level_measurements", isPrediction: false },
          magnoliaTransform: { colName: "magnolia_transform_water_level_predictions", isPrediction: true },
        }

    Returns:
      (object): An array of [time, value] points for each series, using the same keys as seriesKeys.
        Example: { hohonu: [[time, value], ...], magnoliaTransform: [[time, value], ...] }
  */

  const lines = csvText.trim().split(/\r?\n/)
  const header = lines[0].split(",")
  const now = Date.now()

  // start every series with an empty array
  const data = {}
  for (const key of Object.keys(seriesKeys)) {
    data[key] = []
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
    for (const [key, { colName, isPrediction }] of Object.entries(seriesKeys)) {
      // skip past predictions and future measurements
      if (isPrediction === true && time < now) { continue }
      if (isPrediction === false && time > now) { continue }

      const raw = values[header.indexOf(colName)]
      if (raw && !isNaN(+raw)) {
        data[key].push([time, +raw])
      }
    }
  })

  return data
}
