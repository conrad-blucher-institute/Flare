/*
  seriesUnitConverter.js

  Utility functions for converting a data series between different units.
  
  A series is an array of [time, value] points. Only the values are converted,
  and a new series is returned so the original is not changed.

  Created By: CJ Quintero
  Created On: 12/15/2026
*/

const FEET_PER_METER = 3.28084


const toNumber = (value) => {
  /*
    Ensures all values are treated as numbers, and missing values return NaN

    Args:
      value (number): The value to check

    Returns:
      (number): The value as a number, or NaN if it is null, undefined, or a blank string
  */

  // blank CSV cells are empty strings, which Number() would turn into 0
  const isMissing = value == null || String(value).trim() === ""
  return isMissing ? NaN : Number(value)
}


const convertSeries = (series, convert) => {
  /*
    Applies a conversion to every value in a series

    Args:
      series (array): The [time, value] points to convert
      convert (function): Takes a value and returns the converted value

    Returns:
      (array): A new series with the same times and the converted values,
        where missing values are NaN
  */

  return series.map(([time, value]) => [time, convert(toNumber(value))])
}


const metersToFeet = (series) => {
  /*
    Converts the values of a series from meters to feet

    Args:
      series (array): The [time, value] points, with values in meters

    Returns:
      (array): The [time, value] points, with values in feet
  */

  return convertSeries(series, (value) => value * FEET_PER_METER)
}


const feetToMeters = (series) => {
  /*
    Converts the values of a series from feet to meters

    Args:
      series (array): The [time, value] points, with values in feet

    Returns:
      (array): The [time, value] points, with values in meters
  */

  return convertSeries(series, (value) => value / FEET_PER_METER)
}


const celsiusToFahrenheit = (series) => {
  /*
    Converts the values of a series from Celsius to Fahrenheit

    Args:
      series (array): The [time, value] points, with values in Celsius

    Returns:
      (array): The [time, value] points, with values in Fahrenheit
  */

  return convertSeries(series, (value) => (value * 9/5) + 32)
}


const fahrenheitToCelsius = (series) => {
  /*
    Converts the values of a series from Fahrenheit to Celsius

    Args:
      series (array): The [time, value] points, with values in Fahrenheit

    Returns:
      (array): The [time, value] points, with values in Celsius
  */

  return convertSeries(series, (value) => (value - 32) * 5/9)
}


export { metersToFeet, feetToMeters, celsiusToFahrenheit, fahrenheitToCelsius }
