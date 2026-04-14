/**
 * 4S Rebar Workshop Safety Management System - Main logic.
 * Includes real-time clock, YOLOv8 simulation, personnel/equipment status,
 * alarm logs, and timed auto-refresh every 4 seconds.
 */
(function () {
  "use strict";

  var REFRESH_MS = 4000;
  var MAX_LOGS = 80;

  /** @type {Array<{ time: string, level: string, message: string, ok: boolean }>} */
  var safetyLogs = [];

  var equipmentDefs = [
    { id: "cutter", name: "Rebar Cutter", extra: "Spindle temperature / guard interlock" },
    { id: "bender", name: "Rebar Bender", extra: "Hydraulic pressure / emergency-stop loop" },
    { id: "crane", name: "Workshop Crane", extra: "Limit switch / load monitoring" },
  ];

  /** Detection classes and styles for YOLOv8 simulation. */
  var DET_CLASSES = [
    { key: "person", label: "Person", color: "#3b9eff" },
    { key: "helmet", label: "Helmet", color: "#2ee59d" },
    { key: "no_helmet", label: "No Helmet", color: "#ff5c5c" },
    { key: "rebar", label: "Rebar", color: "#c9a227" },
    { key: "intrusion", label: "Intrusion", color: "#ff6b35" },
  ];

  function $(id) {
    return document.getElementById(id);
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function formatTime(d) {
    return (
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes()) +
      ":" +
      pad(d.getSeconds())
    );
  }

  function formatDate(d) {
    var w = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()];
    return (
      d.getFullYear() +
      "-" +
      pad(d.getMonth() + 1) +
      "-" +
      pad(d.getDate()) +
      " " +
      w
    );
  }

  function tickClock() {
    var now = new Date();
    var c = $("clock");
    var dt = $("date");
    if (c) c.textContent = formatTime(now);
    if (dt) dt.textContent = formatDate(now);
  }

  /** Get random integer in [min, max]. */
  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  /** Build labels for last 7 days. */
  function last7DayLabels() {
    var days = [];
    var now = new Date();
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now);
      d.setDate(d.getDate() - i);
      days.push(pad(d.getMonth() + 1) + "/" + pad(d.getDate()));
    }
    return days;
  }

  /** Apply bounded random drift for demo data. */
  function driftSeries(arr, min, max) {
    var next = [];
    for (var i = 0; i < arr.length; i++) {
      var v = arr[i] + randInt(-2, 2);
      if (v < min) v = min;
      if (v > max) v = max;
      next.push(v);
    }
    return next;
  }

  var chartAlarms = [12, 8, 15, 6, 10, 7, 9];
  var chartOutput = [42, 38, 45, 40, 48, 44, 46];

  function refreshCharts() {
    chartAlarms = driftSeries(chartAlarms, 3, 22);
    chartOutput = driftSeries(chartOutput, 32, 52);
    if (window.ChartModule && window.ChartModule.updateCharts) {
      window.ChartModule.updateCharts({
        days: last7DayLabels(),
        alarms: chartAlarms.slice(),
        output: chartOutput.slice(),
      });
    }
  }

  /** Render AI detection boxes. */
  function renderAiOverlay() {
    var overlay = $("ai-overlay");
    var fps = $("ai-fps");
    if (!overlay) return;
    overlay.innerHTML = "";
    var n = randInt(4, 9);
    for (var i = 0; i < n; i++) {
      var cls = DET_CLASSES[randInt(0, DET_CLASSES.length - 1)];
      var conf = (0.75 + Math.random() * 0.24).toFixed(2);
      var w = randInt(14, 26);
      var h = randInt(10, 22);
      var left = randInt(2, 100 - w);
      var top = randInt(5, 100 - h);
      var box = document.createElement("div");
      box.className = "ai-box";
      box.style.left = left + "%";
      box.style.top = top + "%";
      box.style.width = w + "%";
      box.style.height = h + "%";
      box.style.borderColor = cls.color;
      box.style.color = cls.color;
      box.innerHTML =
        '<span>' +
        cls.label +
        '</span> <span class="conf">' +
        conf +
        "</span>";
      overlay.appendChild(box);
    }
    if (fps) {
      fps.textContent = "Inference " + randInt(10, 15) + " FPS";
    }
  }

  /** Refresh personnel and helmet-violation counters. */
  function refreshPersonnel() {
    var workers = randInt(5, 14);
    var noHelmet = randInt(0, Math.min(3, workers));
    var helmetOk = Math.max(0, workers - noHelmet);
    var dayViol = parseInt($("stat-violations-day").textContent, 10) || 0;
    dayViol += noHelmet;

    var elW = $("stat-workers");
    var elOk = $("stat-helmet-ok");
    var elBad = $("stat-helmet-bad");
    var elDay = $("stat-violations-day");
    if (elW) elW.textContent = String(workers);
    if (elOk) elOk.textContent = String(helmetOk);
    if (elBad) elBad.textContent = String(noHelmet);
    if (elDay) elDay.textContent = String(dayViol);

    if (noHelmet > 0) {
      pushLog(
        "ALERT",
        "AI detected " + noHelmet + " workers without helmets. On-site correction is required.",
        false
      );
    } else {
      pushLog("NORMAL", "Random helmet compliance checks passed.", true);
    }
  }

  /** Equipment state can be: ok | warn | fault. */
  function refreshEquipment() {
    var list = $("equip-list");
    if (!list) return;
    list.innerHTML = "";
    for (var i = 0; i < equipmentDefs.length; i++) {
      var def = equipmentDefs[i];
      var roll = Math.random();
      var status;
      var label;
      if (roll < 0.78) {
        status = "ok";
        label = "Normal Operation";
      } else if (roll < 0.93) {
        status = "warn";
        label = "Warning / Attention Needed";
      } else {
        status = "fault";
        label = "Fault Alarm";
      }
      var li = document.createElement("li");
      li.className = "equip-item";
      li.innerHTML =
        '<div><div class="equip-name">' +
        def.name +
        '</div><div class="equip-meta">' +
        def.extra +
        "</div></div>" +
        '<span class="equip-status ' +
        status +
        '">' +
        label +
        "</span>";
      list.appendChild(li);

      if (status === "fault") {
        pushLog(
          "ALERT",
          def.name + " reported a fault code. Stop operation and reset interlock after maintenance.",
          false
        );
      } else if (status === "warn") {
        pushLog(
          "NOTICE",
          def.name + " sensor reading drifted from threshold. Maintenance inspection has been notified.",
          true
        );
      }
    }
  }

  function pushLog(level, message, isOk) {
    var now = new Date();
    var timeStr =
      now.getFullYear() +
      "-" +
      pad(now.getMonth() + 1) +
      "-" +
      pad(now.getDate()) +
      " " +
      formatTime(now);
    safetyLogs.unshift({
      time: timeStr,
      level: level,
      message: message,
      ok: isOk,
    });
    if (safetyLogs.length > MAX_LOGS) {
      safetyLogs.length = MAX_LOGS;
    }
    renderLogs();
  }

  function renderLogs() {
    var ul = $("log-list");
    if (!ul) return;
    ul.innerHTML = "";
    for (var i = 0; i < safetyLogs.length; i++) {
      var L = safetyLogs[i];
      var li = document.createElement("li");
      li.className = "log-item " + (L.ok ? "ok" : "alert");
      li.innerHTML =
        '<span class="log-time">' +
        L.time +
        '</span><span class="log-msg">[' +
        L.level +
        "] " +
        L.message +
        "</span>";
      ul.appendChild(li);
    }
  }

  /** Simulate intrusion with low probability. */
  function maybeIntrusion() {
    if (Math.random() < 0.12) {
      pushLog(
        "ALERT",
        "Electronic fence triggered: unauthorized intrusion detected (simulated), siren linkage activated.",
        false
      );
    }
  }

  function fullRefresh() {
    renderAiOverlay();
    refreshPersonnel();
    refreshEquipment();
    maybeIntrusion();
    refreshCharts();
  }

  function onExportClick() {
    if (!safetyLogs.length) {
      alert("No logs available for export.");
      return;
    }
    if (window.ExportModule && window.ExportModule.exportSafetyLogsToExcel) {
      window.ExportModule.exportSafetyLogsToExcel(safetyLogs, "CHENG_Fu_Rebar_Safety_Logs");
    }
  }

  function init() {
    tickClock();
    setInterval(tickClock, 1000);

    if (window.ChartModule && window.ChartModule.initCharts) {
      window.ChartModule.initCharts();
    }

    pushLog("NORMAL", "System self-check completed. Edge inference and sensor links are ready.", true);
    console.log("[CHENG Fu] 4S safety dashboard initialized and running.");
    fullRefresh();
    setInterval(fullRefresh, REFRESH_MS);

    var btn = $("btn-export");
    if (btn) btn.addEventListener("click", onExportClick);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
