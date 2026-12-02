<!-- ===================================================
     View: CrpsView.vue

     Description: This view displays the water temperature CRPS trends and predictions for South Bird Island.

                  Features include:
                  - 3 dynamically updating charts
                  - Instructions for interacting with the chart.
                  - Information on the data of the chart.
                  - Additional links
     Author: Anointiyae Beasley

     Last Updated: 08/24/2026

======================================================= -->
<script setup>
import { Chart } from "highcharts-vue";
import "highcharts";
import "highcharts/highcharts-more";
import "highcharts/modules/exporting";
import "highcharts/modules/export-data";
import "highcharts/modules/offline-exporting";
import { ref, onMounted, reactive } from "vue";

import MissingDataWarningBanner from "@/components/MissingDataWarningBanner.vue";
import AdditionalInfoButton from '@/components/AdditionalInfoButton.vue';
import ToggleLegendItemsText from '@/components/ToggleLegendItemsText.vue';

// additional info left card data
const dataOnThisGraph = [
  {
    header: 'Observed Water and Air Temperatures:',
    body: 'Hourly observations are obtained from the ',
    links: [
      { text: 'South Bird Island TCOON station.', href: 'https://tidesandcurrents.noaa.gov/stationhome.html?id=8776139', linkTarget: '_blank' }
    ],
    bulletLinks: false
  },
  {
    header: 'Predicted Air Temperatures:',
    body: 'NWS-NDFD air temperature predictions are obtained from the forecast grid corresponding to the ',
    links: [
      { text: 'Upper Laguna Madre area.', href: 'https://digital.weather.gov/?zoom=9&lat=27.73422&lon=-97.26358&layers=FB00TTTFFTT&element=6&coords=latlon&tunits=localt', linkTarget: '_blank' }
    ],
    bulletLinks: false
  },
  {
    header: 'Predicted Water Temperatures:',
    body: 'The Cool Turtle model development research team produces probabilistic water temperature predictions using an ensemble of machine learning models. Additional information about the model development and evaluation is available in the following publication:',
    links: [
      { text: 'Machine Learning Uncertainty Quantification for Extreme Cold Water Events.', href: 'https://journals.ametsoc.org/view/journals/aies/5/3/AIES-D-25-0058.1.xml', linkTarget: '_blank' }
    ],
    bulletLinks: false
  },
  {
    header: 'How the Ensemble Predictions are Displayed:',
    body: 'Each graph presents the same ensemble of ML water temperature predictions in a different format:'
  },
  {
    header: 'Central Forecast Graph:',
    body: 'This graph displays the ensemble median as a single water temperature prediction. The median represents the middle of the ensemble predictions, with half of the predicted values above it and half below it.'
  },
  {
    header: 'Fan Plot:',
    body: 'This graph displays the median prediction and shaded percentile ranges. The 25th-75th percentile band shows the central portion of the ensemble, while the 5th-95th percentile band shows a broader range of possible outcomes.'
  },
  {
    header: 'Box Plot:',
    body: 'This graph displays selected ensemble percentiles at each forecast time, allowing users to examine the distribution and spread of the predicted water temperatures throughout the five-day forecast.'
  }
];

// additional info right card data
const additionalInfo = [
  {
    body: 'Wind speed measurements and predictions (NWS-NDFD) for South Bird Island available ',
    links: [
      { text: 'here', href: 'https://cbigrid.tamucc.edu/tpw/graph-only-wind.html', linkTarget: '_blank' }
    ],
    bulletLinks: false
  },
  {
    body: 'Ensemble air temperature predictions for Laguna Madre from The Weather Company available ',
    links: [
      { text: 'here', href: '/air-temperature-ensemble', linkTarget: '_self' }
    ],
    bulletLinks: false
  },
  {
    body: `
      Performance charts of 
      <a href="https://cbigrid.tamucc.edu/tpw/" target="_blank" class="underline text-blue-600 hover:text-blue-800">
        TPW AI water temperature prediction model
      </a> 
      available 
      <a href="https://lighthouse.tamucc.edu/supertool.php?stnid=013&elev=mwl&mode=nnwtp" target="_blank" class="underline text-blue-600 hover:text-blue-800">
        here
      </a> (Forecast Supertool)
    `
  },
  {
    body: 'NOAA Sea Turtle Stranding and Salvage Network informational page found',
    links: [
      { text: 'here', href: 'https://www.fisheries.noaa.gov/national/marine-life-distress/sea-turtle-stranding-and-salvage-network', linkTarget: '_blank' }
    ],
    bulletLinks: false
  },
  {
    body: 'Old version of ensemble water temperature (MRE) predictions available',
    links: [
      { text: 'here', href: '/water-temperature-ensemble', linkTarget: '_self' }
    ],
    bulletLinks: false
  },
  {
    body: 'Additional locations for ensemble air temperature predictions from The Weather Company',
    links: [
      { text: 'here', href: 'https://cbigrid.tamucc.edu/tpw/map-index.html', linkTarget: '_blank' }
    ],
    bulletLinks: false
  }
];

const chartColors = {
  waterMeasurements: '#000000',  // black
  airMeasurements: 'orange',     // orange
  crpsMedian: '#000000',         // black
  crpsInnerRibbon: '#9ACDFF',    // dark blue
  crpsOuterRibbon: '#DDEEFF',    // light blue
  crpsInnerRibbonOutline: '#5EB0F2', // a bit darker than crpsInnerRibbon
  crpsOuterRibbonOutline: '#A1CBF5', // a bit darker than crpsOuterRibbon
  crpsBoxPlot: '#4A90E2',        // blue
  ndfd: '#C000C0',               // purple
  twcMedian: 'orange',           // orange
  twcInnerRibbon: '#FFD996',     // dark orange
  twcOuterRibbon: '#FFF0D5',     // light orange
  twcInnerRibbonOutline: '#F2BC5E', // a bit darker than twcInnerRibbon
  twcOuterRibbonOutline: '#F5D7A1', // a bit darker than twcOuterRibbon
}

const missingDataWarningBanner = ref(MissingDataWarningBanner);
const isSmallScreen = window.innerWidth <= 600;

const csvURL = ref(`${window.location.origin}/flare/csv-data/CRPS_120hrs.csv`);
const twcURL = ref(`${window.location.origin}/flare/csv-data/TWC-NDFD_Laguna-Madre_Air-Temperature-Predictions_240hrs.csv`);
const showChartHelp = ref(false);

const ribbonChartOptions = ref({});
const secondRibbonChartOptions = ref({});
const boxChartOptions = ref({});

// Chart function for first chart that changes based on screen size
// ribbon graph
const buildRibbonChart = (isSmallScreen, chartTitle) => {
  return {
    chart: {
      type: "line",
      zoomType: "xy",
      backgroundColor: "white",
      style: { fontFamily: "Arial" },
      marginRight: 30,
      marginTop: 100,
      events: {
        // tooltip.outside renders the tooltip on document.body, which is hidden in fullscreen,
        // so render it inside the chart while fullscreen is open
        fullscreenOpen: function () {
          this.update({ tooltip: { outside: false } });
        },
        fullscreenClose: function () {
          this.update({ tooltip: { outside: true } });
        },
      },
    },
    title: {
      text: chartTitle,
      style: { 
        fontSize: isSmallScreen ? "20px" : "28px", 
        fontWeight: "bold", 
        color: "#0f4f66" 
      },
      useHTML: true,
      align: 'center',
    },
    exporting: {
      enabled: true,
      filename: "CRPS_120hrs",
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
    },
    legend: {
      enabled: true,
      align: 'center',
      verticalAlign: 'bottom',
      layout: 'horizontal',
      itemStyle: {
        color: "#0f4f66",
        fontWeight: 'normal',
        fontSize: isSmallScreen ? "12px" : "14px"
      }
    },
    xAxis: {
      type: "datetime",
      dateTimeLabelFormats: {
        day: "%a %b %e",
      },
      labels: {
        formatter: function () {
          const localDate = new Date(this.value);
          const day = localDate.toLocaleDateString("en-US", { weekday: "short" }); 
          const date = localDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });
          const time = localDate.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }); 
          return `<span style="display: block; text-align: center; font-family: Arial;">
                    <b>${day}</b><br>${date}<br><i>${time}</i>
                  </span>`;
        },
        useHTML: true,
        style: {
          fontSize: isSmallScreen ? "10px" : "16px", 
          fontFamily: "Arial",
          color: "#0f4f66",
          whiteSpace: "nowrap",
        },
      },
      tickInterval: 24 * 3600 * 1000, // Main ticks every day
      // Ensure ticks align to 12 AM
      tickPositioner: function () {
        let positions = [];
        let timezoneOffset = new Date().getTimezoneOffset() * 60 * 1000;
        let start = Math.floor((this.min - timezoneOffset) / (24 * 3600 * 1000)) * (24 * 3600 * 1000) + timezoneOffset;
        let end = this.max;
        
        while (start <= end) {
          positions.push(start);
          start += 2 * 24 * 3600 * 1000; // Increment by 2 days
        }
        return positions;
      },
      title: {
        text: "Time",
        style: {
          fontSize: isSmallScreen ? "14px" : "20px",
          fontFamily: "Arial",
          color: "#0f4f66",
        },
      },
      plotLines: [
        {
          color: "red",
          width: 2,
          value: Date.now(),
          dashStyle: "Solid",
          label: {
            text: "Now",
            y:20,
            style: {
              color: "#0f4f66",
              fontSize: isSmallScreen ? "12px" : "14px", 
              fontFamily: "Arial",
            },
          },
        },
      ],
    },
    yAxis: {
      labels: {
        style: {
          fontSize: isSmallScreen ? "12px" : "26px",
          color: '#0f4f66',
          fontFamily: 'Arial',
        },
      },
      title: {
        text: "Temperature (°F)",
        style: { 
            color: "#0f4f66", 
            fontSize: isSmallScreen ? "12px" : "20px", 
        },
      },
      // Let Highcharts auto-calculate range with some padding
      startOnTick: true,
      endOnTick: true,
      tickInterval: 10, // Major ticks every 10 units
      softMin: 30,  // softMin for y axis
      softMax: 90,  // softMax for y axis
      plotLines: [
        {
          color: "red",
          width: 2,
          value: 46.4,
          dashStyle: "Dash",
          label: {
            text: "Sea Turtle Water Temperature Threshold",
            style: {
              color: "#0f4f66",
              fontSize: isSmallScreen ? "12px" : "16px",
              fontWeight: "bold",
            },
          },
        },
        {
          color: "#720000",
          width: 2,
          value: 40,
          dashStyle: "Dash",
          label: {
            text: "Fisheries Water Temperature Threshold",
            style: {
              color: "#0f4f66",
              fontSize: isSmallScreen ? "12px" : "16px",
              fontFamily: "Arial",
              fontWeight: "bold",
            },
          },
        },
      ],
    },
    plotOptions: {
      line: {
        fillOpacity: 0.3,
        marker: {
          enabled: false,
          radius: 3,
          states: {
            hover: {
              enabled: true
            }
          }
        }
      },
      series: {
        states: {
          inactive: { opacity: 1 } // do not dim other series when hovering over one
        }
      }
    },
    series: [], // Placeholder for data, dynamically updated
    tooltip: {
      outside: true, // Ensures tooltip isn't cut off by chart boundaries
      shared: true,
      crosshairs: true,
      formatter: function () {
        const localDate = new Date(this.x); 
        // Dynamically creating the tooltip based on what series are present
        // Bounds are a special case since they are a range
        let displayInfo = "";

        this.points.forEach(point => {

            if (point.series.type === "arearange") {
              if (point.series.name === "5th-95th Percentile") {  
                displayInfo += `
                    <span style="color:${point.color}">\u25CF</span>
                    <b>${point.series.name}</b><br>
                    &nbsp;&nbsp;High (95%): <b>${point.high.toFixed(1)}°F</b><br>
                    &nbsp;&nbsp;Low (5%): <b>${point.low.toFixed(1)}°F</b><br> `;
              }
              else if (point.series.name === "25th-75th Percentile") {
                displayInfo += `
                    <span style="color:${point.color}">\u25CF</span>
                    <b>${point.series.name}</b><br>
                    &nbsp;&nbsp;High (75%): <b>${point.high.toFixed(1)}°F</b><br>
                    &nbsp;&nbsp;Low (25%): <b>${point.low.toFixed(1)}°F</b><br> `;
              }
              else {
                displayInfo += `
                <span style="color:${point.color}">\u25CF</span>
                    <b>${point.series.name}</b><br>
                    &nbsp;&nbsp;High: <b>${point.high.toFixed(1)}°F</b><br>
                    &nbsp;&nbsp;Low: <b>${point.low.toFixed(1)}°F</b><br> `;
              }

                

            } else {

                displayInfo += `
                    <span style="color:${point.color}">\u25CF</span>
                    ${point.series.name}: <b>${point.y.toFixed(1)}°F</b><br>`;
            }
        });

        return `<b>Date: ${localDate.toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                })}</b><br>
                <b>Time: ${localDate.toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                })}</b><br>
                ${displayInfo}`;
                
                
      },
      style: {
        fontSize: isSmallScreen ? "10px" : "16px", 
        padding: isSmallScreen ? "5px" : "8px", 
        color: "#0f4f66",
        fontFamily: "Arial",
      },
    },
  };
}; // end buildRibbonChart (ribbon graph)

// Chart function for box plot chart that changes based on screen size
// box plot graph
const buildBoxChart = (isSmallScreen) => {
  return {
    chart: {
      type: "boxplot",
      zoomType: "xy",
      backgroundColor: "white",
      style: { fontFamily: "Arial" },
      marginRight: 30,
      marginTop: 100,
      events: {
        // tooltip.outside renders the tooltip on document.body, which is hidden in fullscreen,
        // so render it inside the chart while fullscreen is open
        fullscreenOpen: function () {
          this.update({ tooltip: { outside: false } });
        },
        fullscreenClose: function () {
          this.update({ tooltip: { outside: true } });
        },
      },
    },
    title: {
      text: "Water Temperature Predictions with Uncertainty Estimates<br/>(Percentile Box Plot) for Laguna Madre",
      style: { 
        fontSize: isSmallScreen ? "20px" : "28px", 
        fontWeight: "bold", 
        color: "#0f4f66"
      },
      useHTML: true,
      align: 'center'
    },
    exporting: {
      enabled: true,
      filename: "CRPS_120hrs",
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
    },
    legend: {
      enabled: true,
      align: 'center',
      verticalAlign: 'bottom',
      layout: 'horizontal',
      itemStyle: {
        color: "#0f4f66",
        fontWeight: 'normal',
        fontSize: isSmallScreen ? "12px" : "14px"
      }
    },
    xAxis: {
      type: "datetime",
      dateTimeLabelFormats: {
        day: "%a %b %e",
      },
      labels: {
        formatter: function () {
          const localDate = new Date(this.value);
          const day = localDate.toLocaleDateString("en-US", { weekday: "short" }); 
          const date = localDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });
          const time = localDate.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }); 
          return `<span style="display: block; text-align: center; font-family: Arial;">
                    <b>${day}</b><br>${date}<br><i>${time}</i>
                  </span>`;
        },
        useHTML: true,
        style: {
          fontSize: isSmallScreen ? "12px" : "16px", 
          fontFamily: "Arial",
          color: "#0f4f66",
          whiteSpace: "nowrap",
        },
      },
      tickInterval: 24 * 3600 * 1000, // Main ticks every day
      // Ensure ticks align to 12 AM
      tickPositioner: function () {
        let positions = [];
        let timezoneOffset = new Date().getTimezoneOffset() * 60 * 1000;
        let start = Math.floor((this.min - timezoneOffset) / (24 * 3600 * 1000)) * (24 * 3600 * 1000) + timezoneOffset;
        let end = this.max;
        
        while (start <= end) {
          positions.push(start);
          start += 2 * 24 * 3600 * 1000; // Increment by 2 days
        }
        return positions;
      },
      title: {
        text: "Time",
        style: {
          fontSize: isSmallScreen ? "14px" : "20px",
          fontFamily: "Arial",
          color: "#0f4f66",
        },
      },
       plotLines: [
        {
          color: "red",
          width: 2,
          value: Date.now(),
          dashStyle: "Solid",
          label: {
            text: "Now",
            y:20,
            style: {
              color: "#0f4f66",
              fontSize: isSmallScreen ? "12px" : "14px", 
              fontFamily: "Arial",
            },
          },
        },
      ],
    },
    yAxis: {
      labels: {
        style: {
          fontSize: isSmallScreen ? "12px" : "26px",
          color: '#0f4f66',
          fontFamily: 'Arial',
        },
      },
      startOnTick: true,
      endOnTick: true,
      tickInterval: 10, // Major ticks every 10 units
      softMin: 30,
      softMax: 90,
      title: {
        text: "Temperature (°F)",
        style: { 
            color: "#0f4f66", 
            fontSize: isSmallScreen ? "12px" : "20px", 
        },
      },
      plotLines: [
        {
          color: "red",
          width: 2,
          value: 46.4,
          dashStyle: "Dash",
          label: {
            text: "Sea Turtle Water Temperature Threshold",
            style: {
              color: "#0f4f66",
              fontSize: isSmallScreen ? "12px" : "16px",
              fontWeight: "bold",
            },
          },
        },
        {
          color: "#720000",
          width: 2,
          value: 40,
          dashStyle: "Dash",
          label: {
            text: "Fisheries Water Temperature Threshold",
            style: {
              color: "#0f4f66",
              fontSize: isSmallScreen ? "12px" : "16px",
              fontFamily: "Arial",
              fontWeight: "bold",
            },
          },
        },
      ],
      // Let Highcharts auto-calculate range with some padding
    },
    series: [], // Placeholder for data, dynamically updated
    tooltip: {
      outside: true, // Ensures tooltip isn't cut off by chart boundaries
      shared: true,
      crosshairs: true,
      formatter: function () {
        const localDate = new Date(this.x); 
        // Dynamically creating the tooltip based on what series are present
        // Box Plot is a special case since they have multiple values
        var displayInfo = ``;
        this.points.forEach(line => {
          if (line.series.type === "boxplot") {
            displayInfo += `
              <span style="color:${line.color}">\u25CF</span> High (95%): <b>${line.high.toFixed(1)}°F</b><br>
              <span style="color:${line.color}">\u25CF</span> High (75%): <b>${line.q3.toFixed(1)}°F</b><br>
              <span style="color:${line.color}">\u25CF</span> Median: <b>${line.median.toFixed(1)}°F</b><br>
              <span style="color:${line.color}">\u25CF</span> Low (25%): <b>${line.q1.toFixed(1)}°F</b><br>
              <span style="color:${line.color}">\u25CF</span> Low (5%): <b>${line.low.toFixed(1)}°F</b><br>`;
          }
          else
          displayInfo += `
            <span style="color:${line.color}">\u25CF</span> ${line.series.name}: <b>${line.y.toFixed(1)}°F</b><br>`;
          
        });
        return `<b>Date: ${localDate.toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                })}</b><br>
                <b>Time: ${localDate.toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                })}</b><br>
                ${displayInfo}`;
                
                
      },
      style: {
        fontSize: isSmallScreen ? "12px" : "16px", 
        padding: isSmallScreen ? "5px" : "8px", 
        color: "#0f4f66",
        fontFamily: "Arial",
      },
    },
    plotOptions: {
      line: {
        lineWidth: 3
      },
      series: {
        states: {
          inactive: { opacity: 1 } // do not dim other series when hovering over one
        }
      }
    }
  }
} // end buildBoxChart (box plot graph)

ribbonChartOptions.value = reactive(buildRibbonChart(isSmallScreen, "Water Temperature Predictions for Laguna Madre"));
secondRibbonChartOptions.value = reactive(buildRibbonChart(isSmallScreen , "Water Temperature Predictions with Uncertainty Estimates<br/>(Fan Plot) for Laguna Madre"));
boxChartOptions.value = reactive(buildBoxChart(isSmallScreen));

const fetchTwcData = async () => {
  /*
    fetches the TWC response and guards against failures by returning
    null if the fetch or text conversion fails

    Returns:
      string | null - the TWC CSV text, or null if the fetch fails
  */
  try {
    const twcResponse = await fetch(twcURL.value);
    if (!twcResponse.ok) {
      throw new Error(`HTTP ${twcResponse.status}`);
    }
    return await twcResponse.text();
  } catch (error) {
    console.error("Failed to fetch TWC CSV data", error);
    return null;
  }
};

// Function to fetch and process second CSV data
const fetchAndFilterData = async () => {
  try {
    // fetch main csv and twc csv in parallel
    const [response, twcCsvText] = await Promise.all([
      fetch(csvURL.value),
      fetchTwcData(),
    ]);

    if (!response.ok) {
      // stop exec if the main CSV fails to fetch
      throw new Error("Failed to fetch ribbon CSV data");
    }

    let twcMedian = [];
    let twcP5 = [];
    let twcP25 = [];
    let twcP75 = [];
    let twcP95 = [];
    try {
      // check for null from the fetch promise
      if (!twcCsvText) {
        throw new Error("No TWC CSV data, skipping TWC series");
      }
      // parse the fetched TWC data
      twcMedian = extractCSVColumn(twcCsvText, "TWC Air Temperature Predictions p50");
      twcP5 = extractCSVColumn(twcCsvText, "TWC Air Temperature Predictions p5");
      twcP25 = extractCSVColumn(twcCsvText, "TWC Air Temperature Predictions p25");
      twcP75 = extractCSVColumn(twcCsvText, "TWC Air Temperature Predictions p75");
      twcP95 = extractCSVColumn(twcCsvText, "TWC Air Temperature Predictions p95");
    }
    catch (error) {
      // do not stop exec if the TWC CSV fails to fetch or parse
      console.error(error);
    }

    // convert to text and parse CSV data
    const csvText = await response.text();
    const parsedData = parseCSV(csvText);

    // Ensure parsed arrays are initialized
    const waterMeasurements = parsedData.waterMeasurements || [];
    const airMeasurements = parsedData.airMeasurements || [];
    const airPredictions = parsedData.airPredictions || [];
    const waterPredictionsPercentile5 = parsedData.waterPredictionsPercentile5 || [];
    const waterPredictionsPercentile25 = parsedData.waterPredictionsPercentile25 || [];
    const waterPredictionsPercentile50 = parsedData.waterPredictionsPercentile50 || [];
    const waterPredictionsPercentile75 = parsedData.waterPredictionsPercentile75 || [];
    const waterPredictionsPercentile95 = parsedData.waterPredictionsPercentile95 || [];
    const waterPredictionsPercentileMin = parsedData.waterPredictionsPercentileMin || [];
    const waterPredictionsPercentileMax = parsedData.waterPredictionsPercentileMax || [];
    
    // Convert to Fahrenheit
    // and round to 1 decimal
    const toFahrenheit = (celsius) => (celsius * 9/5) + 32;
    const waterMeasurementsFahrenheit = waterMeasurements.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const airMeasurementsFahrenheit = airMeasurements.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const airPredictionsFahrenheit = airPredictions.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const waterPredictionsPercentile5Fahrenheit = waterPredictionsPercentile5.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const waterPredictionsPercentile25Fahrenheit = waterPredictionsPercentile25.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const waterPredictionsPercentile50Fahrenheit = waterPredictionsPercentile50.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const waterPredictionsPercentile75Fahrenheit = waterPredictionsPercentile75.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const waterPredictionsPercentile95Fahrenheit = waterPredictionsPercentile95.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const waterPredictionsPercentileMinFahrenheit = waterPredictionsPercentileMin.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const waterPredictionsPercentileMaxFahrenheit = waterPredictionsPercentileMax.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const twcMedianFahrenheit = twcMedian.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const twcP5Fahrenheit = twcP5.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const twcP25Fahrenheit = twcP25.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const twcP75Fahrenheit = twcP75.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);
    const twcP95Fahrenheit = twcP95.map(([time, celsius]) => [time, +toFahrenheit(celsius).toFixed(1)]);

    // filter air predictions to only include future predictions
    const futureAirPredictionsFahrenheit = airPredictionsFahrenheit.filter(([time]) => time >= Date.now());

    /*
      We do not interpolate min and max since they are only for the box plot,
      so those timestamps are genuine lead times. For the box plot, we want to
      filter to remove the interpolated values.
    */
    const boxplotTimestampSet = new Set(waterPredictionsPercentileMaxFahrenheit.map(([time]) => time));
    const boxplotWaterPredictionsPercentile5Fahrenheit = waterPredictionsPercentile5Fahrenheit.filter(([time]) => boxplotTimestampSet.has(time));
    const boxplotWaterPredictionsPercentile25Fahrenheit = waterPredictionsPercentile25Fahrenheit.filter(([time]) => boxplotTimestampSet.has(time));
    const boxplotWaterPredictionsPercentile50Fahrenheit = waterPredictionsPercentile50Fahrenheit.filter(([time]) => boxplotTimestampSet.has(time));
    const boxplotWaterPredictionsPercentile75Fahrenheit = waterPredictionsPercentile75Fahrenheit.filter(([time]) => boxplotTimestampSet.has(time));
    const boxplotWaterPredictionsPercentile95Fahrenheit = waterPredictionsPercentile95Fahrenheit.filter(([time]) => boxplotTimestampSet.has(time));

    // === Calculate bounds for the ribbon chart ===
    // Outer Ribbon(5th-95th)
    const outerBoundsFahrenheit = waterPredictionsPercentile5Fahrenheit.map((point, index) => {
    const time = point[0];
    const low = waterPredictionsPercentile5Fahrenheit[index][1];
    const high = waterPredictionsPercentile95Fahrenheit[index][1];

    return [time, low, high];
    });
    // Inner ribbon (25th-75th)
    const innerBoundsFahrenheit = waterPredictionsPercentile25Fahrenheit.map((point, index) => {
    const time = point[0];
    const low = waterPredictionsPercentile25Fahrenheit[index][1];
    const high = waterPredictionsPercentile75Fahrenheit[index][1];

    return [time, low, high];
    });

    // TWC inner ribbon (25th-75th), in Fahrenheit
    const twcInnerRibbon = twcP25Fahrenheit.map((point, index) => {
      const time = point[0];
      const low = twcP25Fahrenheit[index][1];
      const high = twcP75Fahrenheit[index][1];

      return [time, low, high];
    });

    // TWC outer ribbon (5th-95th), in Fahrenheit
    const twcOuterRibbon = twcP5Fahrenheit.map((point, index) => {
      const time = point[0];
      const low = twcP5Fahrenheit[index][1];
      const high = twcP95Fahrenheit[index][1];

      return [time, low, high];
    });

    // === Calculate bounds for the box plot chart ===
    // Fences from min to max
    const boxPlotBoundsFahrenheit = waterPredictionsPercentileMinFahrenheit.map((point, index) => {
      const time = point[0];
      const low = boxplotWaterPredictionsPercentile5Fahrenheit[index][1];
      const q1 = boxplotWaterPredictionsPercentile25Fahrenheit[index][1];
      const median = boxplotWaterPredictionsPercentile50Fahrenheit[index][1];
      const q3 = boxplotWaterPredictionsPercentile75Fahrenheit[index][1];
      const high = boxplotWaterPredictionsPercentile95Fahrenheit[index][1];

      return [time, low, q1, median, q3, high];
    });
   
    // Update chart series with filtered data
    ribbonChartOptions.value.series = [
      {
        name: "Water Temperature Measurements",
        data: waterMeasurementsFahrenheit,
        type: "line",
        color: chartColors.waterMeasurements,
        lineWidth: isSmallScreen ? 1 : 2,
        zIndex: 1, // Ensure this is in front of the bounds
        marker: { enabled: false },
      },
      {
        name: "Air Temperature Measurements",
        data: airMeasurementsFahrenheit,
        type: "line",
        color: chartColors.airMeasurements,
        lineWidth: isSmallScreen ? 1 : 2,
        zIndex: 1,
        marker: { enabled: false },
      },
      {
        name: "NDFD Air Temperature Predictions",
        data: futureAirPredictionsFahrenheit,
        type: "line",
        color: chartColors.ndfd,
        dashStyle: "Dash",
        lineWidth: isSmallScreen ? 1 : 2,
        zIndex: 1, // Ensure this is in front of the bounds
        marker: { enabled: false },
      },
      {
        name: "Water Temperature Predictions",
        data: waterPredictionsPercentile50Fahrenheit,
        type: "line",
        dashStyle: "Dash",
        color: chartColors.crpsMedian,
        lineWidth: 3,
        zIndex: 3, // Ensure median is in front of the other lines
        marker: { enabled: false},
      },
      {
        name: "TWC Median Air Temperature Predictions",
        data: twcMedianFahrenheit,
        type: "line",
        dashStyle: "Dash",
        color: chartColors.twcMedian,
        lineWidth: isSmallScreen ? 1 : 2,
        zIndex: 1,
        marker: { enabled: false },
      }
    ];
     secondRibbonChartOptions.value.series = [
      {
        name: "Water Temperature Measurements",
        data: waterMeasurementsFahrenheit,
        type: "line",
        color: chartColors.waterMeasurements,
        lineWidth: isSmallScreen ? 1 : 2,
        zIndex: 4,
        marker: { enabled: false },
      },
      {
        name: "Air Temperature Measurements",
        data: airMeasurementsFahrenheit,
        type: "line",
        color: chartColors.airMeasurements,
        lineWidth: isSmallScreen ? 1 : 2,
        zIndex: 4,
        marker: { enabled: false },
      },
      {
        name: "NDFD Air Temperature Predictions",
        data: futureAirPredictionsFahrenheit,
        type: "line",
        color: chartColors.ndfd,
        dashStyle: "Dash",
        lineWidth: isSmallScreen ? 1 : 2,
        zIndex: 4,
        marker: { enabled: false },
      },
      {
        name: "Water Temperature Median Predictions (50th percentile)",
        data: waterPredictionsPercentile50Fahrenheit,
        type: "line",
        dashStyle: "Dash",
        color: chartColors.crpsMedian,
        lineWidth: 3,
        zIndex: 6,
        marker: { enabled: false},
      },
      {
        name: '25th-75th Percentile',
        type: 'arearange',
        data: innerBoundsFahrenheit,
        color: chartColors.crpsInnerRibbon,              // fill color
        lineColor: chartColors.crpsInnerRibbonOutline,   // outline color
        lineWidth: 1,
        marker: { enabled: false },
        zIndex: 3,
        fillOpacity: 0.5,
      },
      {
        name: '5th-95th Percentile',
        type: 'arearange',
        data: outerBoundsFahrenheit,
        color: chartColors.crpsOuterRibbon,              // fill color
        lineColor: chartColors.crpsOuterRibbonOutline,   // outline color
        lineWidth: 1,
        marker: { enabled: false },
        zIndex: 2,
        fillOpacity: 0.5,
      },
      // TODO: make common series lines then reuse them across different charts
      // and make common chart options to clean up the code
      {
        name: "TWC Median Air Temperature Predictions",
        data: twcMedianFahrenheit,
        type: "line",
        dashStyle: "Dash",
        color: chartColors.twcMedian,
        lineWidth: isSmallScreen ? 1 : 2,
        zIndex: 5,
        marker: { enabled: false },
      },
      {
        name: 'TWC 25th-75th Percentile',
        type: 'arearange',
        data: twcInnerRibbon,
        color: chartColors.twcInnerRibbon,              // fill color
        lineColor: chartColors.twcInnerRibbonOutline,   // outline color
        lineWidth: 1,
        marker: { enabled: false },
        zIndex: 1,
        visible: false, // hidden until the user clicks it in the legend
      },
      {
        name: 'TWC 5th-95th Percentile',
        type: 'arearange',
        data: twcOuterRibbon,
        color: chartColors.twcOuterRibbon,              // fill color
        lineColor: chartColors.twcInnerRibbonOutline,   // outline color
        lineWidth: 1,
        marker: { enabled: false },
        zIndex: 0,
        visible: false, // hidden until the user clicks it in the legend
      },
    ];

    boxChartOptions.value.series = [
      {
        name: "Water Temperature Measurements",
        data: waterMeasurementsFahrenheit,
        type: "line",
        color: chartColors.waterMeasurements,
        lineWidth: isSmallScreen ? 1 : 2,
        zIndex: 1, // Ensure this is in front of the bounds
        marker: { enabled: false },
      },
      {
        name: "Air Temperature Measurements",
        data: airMeasurementsFahrenheit,
        type: "line",
        color: chartColors.airMeasurements,
        lineWidth: isSmallScreen ? 1 : 2,
        zIndex: 1,
        marker: { enabled: false },
      },
      {
        name: "Water Temperature Median Predictions (50th percentile)",
        data: boxplotWaterPredictionsPercentile50Fahrenheit,
        type: "line",
        color: chartColors.crpsBoxPlot,
        lineWidth: 3,
        zIndex: 1, // Ensure this is in front of the bounds
        marker: { enabled: false },
      },
      {
        name: "NDFD Air Temperature Predictions",
        data: futureAirPredictionsFahrenheit,
        type: "line",
        color: chartColors.ndfd,
        dashStyle: "Dash",
        zIndex: 0,
        findnearestPoint: false,
        enablemouseTracking: false, // Disable tooltip for this series
        lineWidth: isSmallScreen ? 1 : 2,
        marker: { enabled: false },
      },
      {
        name: "TWC Median Air Temperature Predictions",
        data: twcMedianFahrenheit,
        type: "line",
        dashStyle: "Dash",
        color: chartColors.twcMedian,
        lineWidth: isSmallScreen ? 1 : 2,
        zIndex: 1,
        marker: { enabled: false },
      },
      {
        name: 'Maximum',
        data: waterPredictionsPercentileMaxFahrenheit,
        type: "line",
        color: chartColors.crpsBoxPlot,
        lineWidth: 0,
        zIndex: 1,                   // Ensure this is in front of the bounds
        visible: false,              // hidden on default
        opacity: 0.6,                // make the triangles a little less visible
        marker: {
          enabled: true,
          symbol: 'triangle-down',
          radius: 3,
          fillColor: 'transparent',  // no fill to make hollow triangles
          lineWidth: 1.5,            // thickness of the triangle border
          lineColor: null,           // null = use the current series color for the border
        },
      },
      {
        name: 'Prediction Range (Box: 25th-75th Percentiles; Fence: 5th-95th)',
        type: 'boxplot',
        pointWidth: 10,
        data: boxPlotBoundsFahrenheit,
        lineWidth: isSmallScreen ? 2 : 3,
        medianColor: chartColors.crpsBoxPlot,
        stemColor: chartColors.crpsBoxPlot,
        whiskerColor: chartColors.crpsBoxPlot,
        whiskerLength: '150%',
        color: chartColors.crpsBoxPlot,
        fillColor: 'rgba(74,144,226,0.35)'
      },
      {
        name: 'Minimum',
        data: waterPredictionsPercentileMinFahrenheit,
        type: "line",
        color: chartColors.crpsBoxPlot,
        lineWidth: 0,
        zIndex: 1,                    // Ensure this is in front of the bounds
        visible: false,               // hidden on default
        opacity: 0.6,                 // make the triangles a little less visible
        marker: {
          enabled: true,
          symbol: 'triangle',
          radius: 3,
          fillColor: 'transparent',  // no fill to make hollow triangles
          lineWidth: 1.5,            // thickness of the triangle border
          lineColor: null,           // null = use the current series color for the border
        },
      },
    ];
  } catch (error) {
    console.error("Error fetching or processing data:", error);
  }
}; // end fetchAndFilterData

// CSV parsing function for ribbon chart
const parseCSV = (csvText) => {
  const rows = csvText.split("\n").map((row) => row.split(","));
  const waterMeasurements = [];
  const airMeasurements = [];
  const airPredictions = [];
  const waterPredictionsPercentile5= [];
  const waterPredictionsPercentile25 = [];
  const waterPredictionsPercentile50 = [];
  const waterPredictionsPercentile75 = [];
  const waterPredictionsPercentile95 = [];
  const waterPredictionsPercentileMin = [];
  const waterPredictionsPercentileMax = [];


  rows.forEach((row, index) => {
    // Skip the header row
    if (index === 0) return;

    const [
      timestamp,
      waterMeasurementValue,
      airMeasurementValue,
      airPredictionValue,
      percentile5Value,
      percentile25Value,
      percentile50Value,
      percentile75Value,
      percentile95Value,
      minValue,
      maxValue
    ] = row;
    // Parse timestamp as UTC
    const [year, month, day, hour, minute, second] = timestamp.split(/[- :]/).map(Number);
    const utcTimestamp = Date.UTC(year, month - 1, day, hour, minute, second); // Parse as UTC (subtract 1 from month as Date.UTC expects 0-based months)
    const localDate = new Date(utcTimestamp);

    if (!isNaN(localDate)) {
      if (waterMeasurementValue && !isNaN(+waterMeasurementValue)) {
        waterMeasurements.push([localDate.getTime(), +waterMeasurementValue]);
      }
      if (airMeasurementValue && !isNaN(+airMeasurementValue)) {
        airMeasurements.push([localDate.getTime(), +airMeasurementValue]);
      }
      if (airPredictionValue && !isNaN(+airPredictionValue)) {
        airPredictions.push([localDate.getTime(), +airPredictionValue]);
      }
      if (percentile5Value && !isNaN(+percentile5Value)) {
        waterPredictionsPercentile5.push([localDate.getTime(), +percentile5Value]);
      }
      if (percentile25Value && !isNaN(+percentile25Value)) {
        waterPredictionsPercentile25.push([localDate.getTime(), +percentile25Value]);
      }
      if (percentile50Value && !isNaN(+percentile50Value)) {
        waterPredictionsPercentile50.push([localDate.getTime(), +percentile50Value]);
      }
      if (percentile75Value && !isNaN(+percentile75Value)) {
        waterPredictionsPercentile75.push([localDate.getTime(), +percentile75Value]);
      }
      if (percentile95Value && !isNaN(+percentile95Value)) {
        waterPredictionsPercentile95.push([localDate.getTime(), +percentile95Value]);
      }
      if (minValue && !isNaN(+minValue)) {
        waterPredictionsPercentileMin.push([localDate.getTime(), +minValue]);
      }
      if (maxValue && !isNaN(+maxValue)) {
        waterPredictionsPercentileMax.push([localDate.getTime(), +maxValue]);
      }
    }
  });

  return {
    waterMeasurements,
    airMeasurements,
    airPredictions,
    waterPredictionsPercentile5,
    waterPredictionsPercentile25,
    waterPredictionsPercentile50,
    waterPredictionsPercentile75,
    waterPredictionsPercentile95,
    waterPredictionsPercentileMin,
    waterPredictionsPercentileMax
  };
}; // end parseRibbonCSV

const extractCSVColumn = (csvText, columnName) => {
  /*
    Extract a specified column from a CSV by the header name

    NOTE: This cannot parse quoted values that contain commas
    like TWC ensemble members

    Args:
      csvText (string) - the CSV data converted to text
      columnName (string) - the name of the column to extract
    
    Returns:
      array [[local_timestamp, value], ...] - the values for the series
        with local timestamp or an empty array if the column is not found
  */

  // TWC ensemble members are not supported for CSV parsing
  if (columnName === "TWC Air Temperature Predictions") {
    console.error(`Column "${columnName}" contains quoted ensemble arrays, which extractCSVColumn cannot parse`);
    return [];
  }

  const rows = csvText.trim().split("\n");
  const headers = rows[0].split(",");
  const colIndex = headers.indexOf(columnName);
  const seriesValues = [];

  // check the column exists
  if (colIndex === -1) {
    console.error(`Column "${columnName}" not found in CSV`);
    return [];
  }

  rows.slice(1).forEach((row) => {
    /*
      TWC ensemble members are stored as quoted arrays in a single cell
      such as "[a, b, c, ...]". This turns the entire cell into a single
      empty string that will be ignored when parsing the cells
      so that commas within the quoted array do not mess up the split
    */
    const cells = row.replace(/"[^"]*"/g, "").split(",");

    const timestamp = cells[0];
    const value = cells[colIndex];

    // parse timestamp as UTC
    const [year, month, day, hour, minute, second] = timestamp.split(/[- :]/).map(Number);
    const utcTimestamp = Date.UTC(year, month - 1, day, hour, minute, second); // Parse as UTC (subtract 1 from month as Date.UTC expects 0-based months)
    const localDate = new Date(utcTimestamp);

    // add the value to the series if the timestamp and value are valid
    if (!isNaN(localDate) && value && !isNaN(+value)) {
      seriesValues.push([localDate.getTime(), +value]);
    }
  });

  return seriesValues;
};

onMounted(() => {
  const loadCharts = () => {
    Promise.all([
      fetchAndFilterData()
    ]).then(() => {
      missingDataWarningBanner.value.checkForMissingDataAndWarn([
        ribbonChartOptions.value,
        secondRibbonChartOptions.value,
        boxChartOptions.value
      ]);
    });
  };

  // display charts
  loadCharts();
});
</script>
 
<template>
  <div class="overflow-hidden  text-dark-text font-main">

    <!-- Banner Section -->
    <section class="bg-banner-gradient-2 w-full text-white h-[200px] lg:h-[250px]">
      <!-- Overlay image on the left -->
      <div class="relative w-full h-full" >
        <img
          src="@/assets/images/clouds.jpg"
          alt="Map Overlay"
          class="w-full h-full object-cover flex opacity-30"
        />
        <!-- Text content overlay -->
        <div class="absolute  inset-0 flex items-center justify-center">
          <h1 class=" max-w-[1500px] text-lg md:text-3xl lg:text-5xl font-bold text-center pr-5 pl-5">
            Water Temperature Trends and Forecasts for Laguna Madre, TX
          </h1>
        </div>
      </div>
    </section>
    <MissingDataWarningBanner ref="missingDataWarningBanner" />

    <!-- How to Use Chart Section -->
    <div class="flex justify-end mb-3 pr-8 pt-3 ">
      <div class="relative inline-block">

        <button
          @click="showChartHelp = !showChartHelp"
          class="flex items-center gap-2 text-blue-secondary hover:text-blue-600 font-medium"
        >
          <span
            class="flex items-center justify-center w-6 h-6 rounded-full border-2 border-current font-bold text-xs lg:text-sm"
          >
            ?
          </span>

          <span class="text-xs md:text-lg">How to Use the Interactive Chart</span>
        </button>

        <div
          v-show="showChartHelp"
          class="chart-help-popup absolute bottom-5 right-0 w-full max-h-[150px] lg:max-h-[250px] overflow-y-auto mb-3 lg:w-[450px] bg-white rounded-sm shadow-2xl border border-gray-300 p-6 z-50 "
        >
          <h2 class=" text-l lg:text-xl font-semibold border-b pb-2 mb-4">
            How to Use the Interactive Chart
          </h2>

          <div class="space-y-5">
            <div>
              <h3 class="font-bold">📊 See Temperature Details</h3>
              <p>
                Move your mouse over any line to display the exact
                temperature, date, and time.
              </p>
            </div>

            <div>
              <h3 class="font-bold">🔄 Reset the View</h3>
              <p>
                After zooming, click <strong>Reset View</strong> in the
                upper-right corner of the chart.
              </p>
            </div>

            <div>
              <h3 class="font-bold">👆 Show or Hide Chart Lines</h3>
              <p>
                Click a legend item below the chart to toggle a data series.
              </p>
            </div>

            <div>
              <h3 class="font-bold">🕒 Time</h3>
              <p>
                Times are shown in your local time zone.
              </p>
            </div>
          </div>
        </div>

      </div>            
    </div>
    <!-- First Chart Section-->
    <section class="grid grid-cols-1 lg:grid-cols-5 gap-2  px-2 lg:py-8 lg:px-4 bg-white items-stretch">
      <!-- Chart -->
      <div class="chart lg:col-span-4 relative border sm:w-full ">
        <div class="w-full overflow-x-auto">
          <div class="flex flex-col px-4 pt-4 min-w-[600px] min-h-[350px] lg:min-w-[1000px] lg:h-[700px] lg:min-h-[650px]">
            <Chart class="w-full flex-1 min-h-0" :options="ribbonChartOptions" />
            <ToggleLegendItemsText />
          </div>
        </div>
      </div>

      <!-- Graph Information -->
      <div class="graph-info max-h-[500px] lg:max-h-[750px] p-6 rounded-lg flex flex-col">
        <h2 class="text-lg lg:text-3xl font-semibold text-center text-dark-text border-b-2 border-dark-text pb-2 mb-6">
          Graph-Specific Information
        </h2>


        <!-- Scrollable Content -->
        <div class="graph-scroll flex-1 overflow-y-auto space-y-8 text-dark-text pr-2">

          <!-- Purpose -->
          <div>
            <h3 class="text-lg lg:text-xl font-bold mb-2">
              Purpose
            </h3>

            <p class="leading-relaxed">
              Shows recent temperature measurements alongside <strong>central</strong> <i>(median)</i> <strong>AI water temperature predictions</strong>
              and <strong>air temperature predictions</strong> from <i>The Weather Company (TWC)</i> and 
              <i>National Weather Service National Digital Forecast Database (NWS-NDFD)</i>. This provides a simple view of 
              how water temperatures are expected to change over the next five days.
            </p>
          </div>
          <hr class="border-t border-dark-text">

          <!-- How to Read -->
          <div>
            <h3 class="text-lg lg:text-xl font-bold mb-2">
              How to Read
            </h3>

            <p class="leading-relaxed">
              The <strong>black dashed line</strong> shows the <strong>central water temperature predictions</strong> from the
              AI ensemble model predictions. This line represents the <i>median</i>, or middle, of the possible predictions. 
            </p>

            <br>

            <p class="leading-relaxed">
              The <strong>vertical "Now" line</strong> separates <i>recent temperature measurements</i> from <i>future predictions</i>. 
            </p>
          </div>
          <hr class="border-t border-dark-text">

          <!-- What to Look For -->
          <div>
            <h3 class="text-lg lg:text-xl font-bold mb-2">
              What to Look For
            </h3>

            <p class="leading-relaxed">
              Best for tracking the <strong>predicted water temperature trend</strong> and observing whether it
              <i>approaches, crosses, or remains below</i> critical <strong>cold-stunning thresholds</strong>.
            </p>
          </div>
          <hr class="border-t border-dark-text">

          <!-- Keep in Mind -->
          <div>
            <h3 class="text-lg lg:text-xl font-bold mb-2">
              Keep in Mind
            </h3>
            
            <p class="leading-relaxed">
              This graph shows only <i>one</i> possible outcome and <i>does not display the uncertainty</i> of the AI water temperature predictions.
            </p>

            <br>

            <p class="leading-relaxed">
              Use the <strong>Fan Plot</strong> or <strong>Percentile Box Plot</strong> to see the range of water temperatures predicted by the AI ensemble model.
            </p>
          </div>
        </div> <!-- End Scrollable Content -->
      </div> <!-- End Graph Information -->
    </section> <!-- End First Chart Section -->
    <div class="h-[30px] bg-gray-100"></div>

    <!-- Second Chart Section-->
    <section class="grid grid-cols-1 lg:grid-cols-5 gap-4 px-2 lg:py-8 lg:px-4  bg-white items-stretch">
      <!-- Chart -->
      <div class="chart-2 lg:col-span-4 relative border sm:w-full ">
        <div class="w-full overflow-x-auto">
          <div class="flex flex-col px-4 pt-4 min-w-[600px] min-h-[350px] lg:min-w-[1000px] lg:h-[700px] lg:min-h-[650px]">
            <Chart class="w-full flex-1 min-h-0" :options="secondRibbonChartOptions" />
            <ToggleLegendItemsText />
          </div>
        </div>
      </div>

      <!-- Graph Information -->
      <div class="graph-info-2 max-h-[500px] lg:max-h-[750px] p-6 rounded-lg flex flex-col ">

        <h2 class="text-lg lg:text-3xl font-semibold text-center text-dark-text border-b-2 border-dark-text pb-2 mb-6">
          Graph-Specific Information
        </h2>

        <!-- Scrollable Content -->
        <div class="graph-scroll flex-1 overflow-y-auto space-y-8 text-dark-text pr-2">

          <!-- Purpose -->
          <div>
            <h3 class="text-lg lg:text-xl font-bold mb-2">
              Purpose
            </h3>

            <p class="leading-relaxed">
              Shows recent temperature measurements alongside the <strong>central</strong> <i>(median)</i> <strong>AI water temperature predictions</strong>,
              a <strong>range of possible future water temperature outcomes</strong>, and <strong>air temperature predictions</strong> from
              <i>TWC</i> and <i>NWS-NDFD</i>. This provides information about the <strong>central</strong> predicted trend
              with <strong>predictive uncertainty</strong> over the next five days.
            </p>
          </div>
          <hr class="border-t border-dark-text">

          <!-- How to Read -->
          <div>
            <h3 class="text-lg lg:text-xl font-bold mb-2">
              How to Read
            </h3>

            <p class="leading-relaxed">
              The <strong>black dashed line</strong> shows the <strong>central</strong>, or <i>median</i>, <strong>water temperature predictions</strong>.
            </p>

            <br>

            <p class="leading-relaxed">
              The <strong>darker shaded area</strong> <i>(25th [lower temperature] - 75th [higher temperature] percentile range)</i>
              shows the <strong>central 50%</strong> of AI water temperature predictions.
            </p>

            <br>

            <p class="leading-relaxed">
              The <strong>lighter shaded area</strong> <i>(5th [lower temperature] - 95th [higher temperature] percentile range])</i>
              shows a <strong>broader range of possible temperatures</strong>, containing <strong>90%</strong> of AI water temperature predictions.
            </p>
          </div>
          <hr class="border-t border-dark-text">

          <!-- What to Look For -->
          <div>
            <h3 class="text-lg lg:text-xl font-bold mb-2">
              What to Look For
            </h3>

            <p class="leading-relaxed">
              Look at where the <strong>central prediction</strong> and <strong>shaded ranges fall</strong>
              relative to critical cold-stunning <strong>thresholds</strong>.
            </p>

            <br>

            <p class="leading-relaxed">
              Also watch how the <strong>shaded ranges widen or narrow</strong> <i>over time</i>. 
              <strong>Wider ranges</strong> indicate <i>greater predictive uncertainty</i>,
              while <strong>narrower ranges</strong> indicate <i>greater confidence of future water temperatures</i>.
            </p>
          </div>
          <hr class="border-t border-dark-text">

          <!-- Keep in Mind -->
          <div>
            <h3 class="text-lg lg:text-xl font-bold mb-2">
              Keep in Mind
            </h3>

            <p class="leading-relaxed">
              <strong>Actual water temperatures</strong> may <strong>occur anywhere within</strong>
              or <strong>occasionally outside the displayed ranges</strong> (about 10% of the time).
            </p>
          </div>
        </div>
      </div>  
    </section>



    <div class="h-[30px] bg-gray-100"></div>

    <!-- Third Chart Section-->
    <section class="grid grid-cols-1 lg:grid-cols-5 gap-4 px-2 lg:py-8 lg:px-4 bg-white items-stretch">
      <!-- Chart -->
      <div class="chart-3 lg:col-span-4 relative border sm:w-full ">
        <div class="w-full overflow-x-auto">
          <div class="flex flex-col px-4 pt-4 min-w-[600px] min-h-[350px] lg:min-w-[1000px] lg:h-[700px] lg:min-h-[650px]">
            <Chart class="w-full flex-1 min-h-0" :options="boxChartOptions" />
            <ToggleLegendItemsText />
          </div>
        </div>
      </div>

      <!-- Graph Information -->
      <div class="graph-info-3 max-h-[500px] lg:max-h-[750px] p-6 rounded-lg shadow-md flex flex-col">
        <h2 class="text-lg lg:text-3xl font-semibold text-center text-dark-text border-b-2 border-gray-500 pb-2 mb-6">
          Graph-Specific Information
        </h2>

        <!-- Scrollable Content -->
        <div class="graph-scroll flex-1 overflow-y-auto space-y-8 text-dark-text pr-2">

          <!-- Purpose -->
          <div>
            <h3 class="text-lg lg:text-xl font-bold mb-2">
              Purpose
            </h3>

            <p class="leading-relaxed">
              Summarizes how possible water temperature predictions are <strong>distributed at each selected forecast time</strong>,
              making it easier to compare the <strong>central predictions</strong> and predictive uncertainty across the next five days.
            </p>
          </div>
          <hr class="border-t border-dark-text">

          <!-- How to Read -->
          <div>
            <h3 class="text-lg lg:text-xl font-bold mb-2">
              How to Read
            </h3>

            <p class="leading-relaxed">
              The <strong>center blue line</strong> shows the <strong>central</strong>, or <i>median</i>, <strong>water temperature predictions</strong>.
            </p>

            <br>

            <p class="leading-relaxed">
              The <strong>box</strong> <i>(25th-75th percentiles)</i> shows the <strong>central 50%</strong> of AI water temperature predictions.
            </p>

            <br>

            <p class="leading-relaxed">
              The <strong>whiskers</strong> <i>(5th-95th percentiles)</i> show a <strong>wider range of possible temperatures</strong>, 
              containing <strong>90%</strong> of the predictions.
            </p>

            <br>

            <p class="leading-relaxed">
              The <strong>points beyond the whiskers</strong> show the <strong>minimum</strong> and <strong>maximum predicted temperatures</strong>.
            </p>
          </div>
          <hr class="border-t border-dark-text">

          <!-- What to Look For -->
          <div>
            <h3 class="text-lg lg:text-xl font-bold mb-2">
              What to Look For
            </h3>

            <p class="leading-relaxed">
              Compare the <strong>central prediction and ranges</strong> with critical cold-stunning thresholds.
            </p>

            <br>

            <p class="leading-relaxed">
              <strong>Taller boxes and longer whiskers</strong> indicate <i>greater predictive uncertainty</i>, while <strong>shorter boxes</strong> 
              indicate <i>greater confidence of future water temperatures</i>.
            </p>
          </div>
          <hr class="border-t border-dark-text">

          <!-- Keep in Mind -->
          <div>
            <h3 class="text-lg lg:text-xl font-bold mb-2">
              Keep in Mind
            </h3>

            <p class="leading-relaxed">
              The minimum and maximum points represent the <strong>most extreme AI predictions</strong>. 
              These may be <i>influenced</i> by <strong>only a small number of predictions</strong> and are also <i>driven</i> by 
              <strong><i>air temperature predictions</i></strong>. 
              Interpret these points alongside the ranges displayed by the boxes rather than on their own.
            </p>
          </div>
        </div>
      </div>                              
    </section> 
  </div>

  <!-- Section Divider -->
  <div class="h-[50px] bg-section-gradient"></div>

  <!-- About Section -->
  <section class="grid grid-cols-1 lg:grid-cols-2 bg-white py-10 px-6 md:px-20 gap-10 items-center">
    <!-- Image Section -->
    <div class="flex flex-col items-center">
      <div class="flex justify-center">
        <img 
          src="@/assets/images/LagunaMadreMap.png" 
          alt="Map of Laguna Madre, Texas" 
          class="w-[90%] h-auto rounded-lg shadow-lg"
        >
      </div>
      <p class="text-xs text-center text-gray-600 mt-2">
        Map imagery © 2024 Google Earth, Data © Google, Maxar Technologies, U.S. Geological Survey, USDA Farm Service Agency.
      </p>
    </div>


    <!-- Text Content Section -->
    <div class="text-center lg:text-left">
      <h2 class="text-lg lg:text-3xl font-extrabold text-center text-dark-text mb-6">
        Laguna Madre AI Ensemble Water Temperature Model
      </h2>
      <p class="text-md lg:text-xl text-dark-text mb-4">
        The Laguna Madre is a shallow, hypersaline lagoon where strong winter cold fronts can lower air temperatures by more
        than 10°C in less than 24 hours. These rapid changes can cause substantial declines in water temperature, 
        creating hazardous conditions for marine life. Past extreme cold-water events have resulted in 
        large-scale fish kills and the cold-stunning of sea turtles.
      </p>
      <p class="text-md lg:text-xl text-dark-text mb-4">
        During these events, members of the Texas Marine Coldwater Response Collaboration (TCRC)—including government agencies,
        researchers, private-sector organizations, and other coastal stakeholders—coordinate preparations and response activities.
        These efforts may include mobilizing sea turtle rescue resources and voluntarily modifying or suspending activities such
        as fishing, navigation, and dredging to reduce additional risks to marine life.
      </p>
      <p class="text-md lg:text-xl text-dark-text mb-4">
        Accurate and timely temperature predictions help TCRC members determine when preparations may be needed and how long 
        hazardous conditions could persist. The live-updating graph above displays recent air and water temperature observations 
        alongside predicted conditions for the Laguna Madre. The water temperature predictions extend up to 120 hours, or five days, into the future.
      </p>
      <p class="text-md lg:text-xl text-dark-text mb-4">
        Users should pay particular attention to how quickly water temperatures are predicted to decrease,
        whether they approach important cold-stunning thresholds, and how long hazardous conditions may persist. 
        Predictions should be interpreted as decision-support guidance rather than exact guarantees. 
        Because forecast conditions can change, users should review the latest model update alongside current observations, 
        official weather information, and local operational expertise.
      </p>
      <p class="text-md lg:text-xl text-dark-text mb-4">
        By providing advance notice of potentially hazardous water temperatures, the model supports coordinated decisions about monitoring,
        resource mobilization, rescue preparations, and temporary operational changes. Research and development are ongoing to improve the accuracy,
        reliability, and usefulness of the predictions during extreme cold-weather events.
      </p>

      <h3 class="text-lg lg:text-2xl font-bold text-dark-text mt-6 mb-3">
        Model Development and Maintenance
      </h3>

      <p class="text-md lg:text-xl text-dark-text mb-4">
        The original AI water temperature model was developed by Dr. Robyn Ball during her master's research 
        at Texas A&M University-Corpus Christi (TAMU-CC). Responsibility for its continued development and maintenance 
        was later entrusted to the Cool Turtles team within the Coastal Dynamics Lab at TAMU-CC.
      </p>

      <p class="text-md lg:text-xl text-dark-text mb-4">
        The Cool Turtles team is led by
        <a href="https://www.linkedin.com/in/miranda-white-859b2414a/" target="_blank" class="text-blue-500 hover:underline">Dr. Miranda White</a>, 
        alongside her talented teammates 
        <a href="https://www.linkedin.com/in/jarett-woodall-mba-8a3696224/" target="_blank" class="text-blue-500 hover:underline">Jarett Woodall</a>, 
        <a href="https://www.linkedin.com/in/christian-duff-898103211/" target="_blank" class="text-blue-500 hover:underline">Christian Duff</a>, 
        <a href="https://www.facebook.com/watch/?v=740721718150868" target="_blank" class="text-blue-500 hover:underline">Hector Marrero-Colominas</a>,
        <a href="https://www.linkedin.com/in/andrew-desimone-00170b24b/" target="_blank" class="text-blue-500 hover:underline">Andrew DeSimone</a>, 
        and Elisa Flores. The team works with TCRC members and other collaborators to evaluate and improve the model
        and its accompanying visualizations for operational decision-making.
      </p>
    </div>
  </section>

  <AdditionalInfoButton :data-on-this-graph="dataOnThisGraph" :additional-info="additionalInfo" />

  <!-- Footer -->
  <footer class="bg-navy-blue py-10 text-dark-text space-y-2">
    <!-- footer links -->
    <div class="flex flex-col justify-center items-center text-white text-sm lg:text-lg">
      <a href="https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0173920" target="_blank" class="hover:scale-110 transition-transform">
        <p>PLOS One: Publication Defining Cold Stunning Threshold</p>
      </a>
      <a href="https://www.nps.gov/pais/learn/nature/stsr.htm" target="_blank" class="hover:scale-110 transition-transform">
        <p>NPS Sea Turtle Science and Recovery</p>
      </a>
      <a href="https://journals.ametsoc.org/view/journals/aies/5/3/AIES-D-25-0058.1.xml" target="_blank" class="hover:scale-110 transition-transform">
        <p>Published Scientific Paper On New Laguna Madre ML-Ensemble Water Temperature Prediction Model</p>
      </a>
      <a href="https://www.coastaldynamicslab.org/water-temperature-cold-stunning-predictions" target="_blank" class="hover:scale-110 transition-transform">
        <p>Cold-Stunning Event Research Information Page</p>
      </a>
    </div> <!-- end footer links -->

    <!-- stakeholder section -->
    <div class="mx-auto space-y-8 p-1 lg:p-4">
      <!-- Row 1 -->
      <div class="flex flex-wrap justify-center items-center gap-8 lg:gap-10">
        <a href="https://www.conradblucherinstitute.org/" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/CBI-Logo.png" alt="CBI Logo" class="max-w-[165px] lg:max-w-[250px]">
        </a>

        <a href="https://www.coastaldynamicslab.org/" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/CDL-Logo.png" alt="Coastal Dynamics Lab Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>

        <a href="https://github.com/conrad-blucher-institute/semaphore" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/Semaphore-Logo.png" alt="Semaphore Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>

        <a href="https://www.joincca.org/" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/CCA-Logo.png" alt="Coastal Conservation Association Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>

        <a href="https://www.nsf.gov/" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/NSF-Logo.png" alt="NSF Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>

        <a href="https://www.ai2es.org/" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/ai2es-logo.png" alt="AI2ES Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>

        <a href="https://www.gicaonline.com/" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/GICA-Logo.png" alt="Gulf Intracoastal Canal Association Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>

        <a href="https://tpwd.texas.gov/" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/TPWD-Logo.gif" alt="Texas Parks and Wildlife Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>
      </div>

      <!-- Row 2 -->
      <div class="flex flex-wrap justify-center items-center gap-8 lg:gap-16">
        <a href="https://www.nps.gov/index.htm" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/NPS-Logo.png" alt="National Park Service Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>

        <a href="https://www.weather.gov/" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/NWS-Logo.png" alt="National Weather Service Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>

        <a href="https://www.uscg.mil/" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/CG-Logo.png" alt="US Coast Guard Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>

        <a href="https://www.usace.army.mil/" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/USACE-Logo.jpg" alt="US Army Corps Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>

        <a href="https://www.weathercompany.com/" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/TWC-Logo.png" alt="The Weather Company Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>

        <a href="https://ccme.famu.edu/" target="_blank" rel="noopener noreferrer" class="hover:scale-110 transition-transform">
          <img src="@/assets/images/CCME-Logo.png" alt="Florida A&M University Logo" class="max-w-[80px] lg:max-w-[150px]">
        </a>
      </div> <!-- end row 2 -->
    </div> <!-- end stakeholders section-->
    <br><br> <!-- space after logos and bottom of page -->
  </footer>
</template>

<style scoped>
  .chart-help-popup::-webkit-scrollbar {
  width: 10px;
}

.chart-help-popup::-webkit-scrollbar-track {
  background: #818183;
}

.chart-help-popup::-webkit-scrollbar-thumb {
  background: #5F98CA;
  border-radius: 9999px;
}

.chart-help-popup::-webkit-scrollbar-thumb:hover {
  background: #4a82b3;
}

.chart-info-section::-webkit-scrollbar {
  width: 10px;
}

.chart-info-section::-webkit-scrollbar-track {
  background: #818183;
}

.chart-info-section::-webkit-scrollbar-thumb {
  background: #5F98CA;
  border-radius: 9999px;
}

.chart-info-section::-webkit-scrollbar-thumb:hover {
  background: #4a82b3;
}

.chart{
  background-color: rgba(15, 130, 245, 0.06);
  border-radius: 20px;

  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);
}

.graph-info {
  background-color: rgba(15, 130, 245, 0.06);
  border-radius: 20px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);
}

.graph-scroll::-webkit-scrollbar {
  width: 6px;
}
.graph-scroll::-webkit-scrollbar-track {
  background: #404048;
}

.graph-scroll::-webkit-scrollbar-thumb {
  background: #1c76c5;
  border-radius: 9999px;
}

.graph-scroll::-webkit-scrollbar-thumb:hover {
  background: #4a82b3;
}


.chart-2{
  background-color: #ffc27d49;
  border-radius: 20px;

  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);
}
/* Hide scrollbar but keep scrolling */
.hide-scrollbar {
  -ms-overflow-style: none;  /* IE and Edge */
  scrollbar-width: none;     /* Firefox */
}

.hide-scrollbar::-webkit-scrollbar {
  display: none;             /* Chrome, Safari, Opera */
}

.graph-info-2{
  background-color: #ffc27d49;
  border-radius: 20px;

  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);
  
}
.chart-3{
  background-color: rgba(25, 167, 0, 0.09);
  border-radius: 20px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);
}

.graph-info-3{
  background-color: rgba(25, 167, 0, 0.09);
  border-radius: 20px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);
}
  </style>