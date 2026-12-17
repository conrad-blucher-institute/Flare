/*
  seriesTimeUtils.js

  This file contains functions that work with the times of a series, such as
  breaking the line at large gaps.

  Created by: CJ Quintero
  Created on: 12/16/2026
*/

export function breakLargeGaps(points, maxGap) {
  /*
    inserts a null point between points that are too far apart,
    so the chart line breaks instead of stretching over missing data

    NOTE: Blank CSV cells can't be used to find gaps, since the measurements and
    predictions have different intervals and leave blanks in each other's rows
    when the data is combined. Instead, we check the time between points
    and insert a null point if the gap is too large.

    Args:
      points (array): The array of [time, value] points of a series, sorted by time
      maxGap (int): The longest time between 2 points to draw a line across, in ms

    Returns:
      (array): The points with a null point added in each large gap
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
