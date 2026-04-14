/**
 * ECharts module: daily safety alarm trend and production output.
 * Depends on global echarts from the CDN import in index.html.
 */
(function (global) {
  "use strict";

  var alarmChart = null;
  var outputChart = null;

  /** Shared chart style for the dashboard. */
  function baseOption() {
    return {
      backgroundColor: "transparent",
      textStyle: {
        fontFamily: "Segoe UI, Microsoft YaHei, sans-serif",
        color: "#8ba4c7",
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(12, 36, 68, 0.92)",
        borderColor: "rgba(59, 158, 255, 0.4)",
        textStyle: { color: "#e8f4ff" },
      },
      grid: { left: "3%", right: "4%", bottom: "8%", top: "14%", containLabel: true },
    };
  }

  /**
   * Initialize chart instances after DOM and echarts are ready.
   */
  function initCharts() {
    if (typeof echarts === "undefined") {
      console.warn("[CHENG Fu] ECharts is not loaded.");
      return;
    }
    var elA = document.getElementById("chart-alarms");
    var elO = document.getElementById("chart-output");
    if (elA) {
      alarmChart = echarts.init(elA);
    }
    if (elO) {
      outputChart = echarts.init(elO);
    }
    window.addEventListener("resize", function () {
      if (alarmChart) alarmChart.resize();
      if (outputChart) outputChart.resize();
    });
  }

  /**
   * @param {string[]} days - Date labels on x-axis.
   * @param {number[]} alarmCounts - Daily alarm counts.
   */
  function updateAlarmTrend(days, alarmCounts) {
    if (!alarmChart) return;
    var opt = Object.assign({}, baseOption(), {
      title: {
        text: "Last 7 Days",
        left: 0,
        top: 4,
        textStyle: { fontSize: 12, color: "#8ba4c7", fontWeight: 400 },
      },
      xAxis: {
        type: "category",
        data: days,
        axisLine: { lineStyle: { color: "rgba(59, 158, 255, 0.35)" } },
        axisLabel: { color: "#8ba4c7", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        name: "Count",
        nameTextStyle: { color: "#8ba4c7", fontSize: 11 },
        splitLine: { lineStyle: { color: "rgba(59, 158, 255, 0.12)" } },
        axisLabel: { color: "#8ba4c7" },
      },
      series: [
        {
          name: "Safety Alarms",
          type: "line",
          smooth: true,
          symbol: "circle",
          symbolSize: 8,
          lineStyle: { width: 2, color: "#ff5c5c" },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(255, 92, 92, 0.35)" },
              { offset: 1, color: "rgba(255, 92, 92, 0.02)" },
            ]),
          },
          itemStyle: { color: "#ff5c5c" },
          data: alarmCounts,
        },
      ],
    });
    alarmChart.setOption(opt, true);
  }

  /**
   * @param {string[]} days
   * @param {number[]} tons - Production output in tons.
   */
  function updateOutputChart(days, tons) {
    if (!outputChart) return;
    var opt = Object.assign({}, baseOption(), {
      title: {
        text: "Last 7 Days",
        left: 0,
        top: 4,
        textStyle: { fontSize: 12, color: "#8ba4c7", fontWeight: 400 },
      },
      xAxis: {
        type: "category",
        data: days,
        axisLine: { lineStyle: { color: "rgba(59, 158, 255, 0.35)" } },
        axisLabel: { color: "#8ba4c7", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        name: "Ton",
        nameTextStyle: { color: "#8ba4c7", fontSize: 11 },
        splitLine: { lineStyle: { color: "rgba(59, 158, 255, 0.12)" } },
        axisLabel: { color: "#8ba4c7" },
      },
      series: [
        {
          name: "Production Output",
          type: "bar",
          barWidth: "48%",
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "#3b9eff" },
              { offset: 1, color: "rgba(59, 158, 255, 0.25)" },
            ]),
          },
          data: tons,
        },
      ],
    });
    outputChart.setOption(opt, true);
  }

  /**
   * Update both charts with simulated payload from main.js.
   * @param {{ days: string[], alarms: number[], output: number[] }} payload
   */
  function updateCharts(payload) {
    if (!payload || !payload.days) return;
    updateAlarmTrend(payload.days, payload.alarms || []);
    updateOutputChart(payload.days, payload.output || []);
  }

  global.ChartModule = {
    initCharts: initCharts,
    updateCharts: updateCharts,
    updateAlarmTrend: updateAlarmTrend,
    updateOutputChart: updateOutputChart,
  };
})(typeof window !== "undefined" ? window : this);
