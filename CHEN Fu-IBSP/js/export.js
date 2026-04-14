/**
 * Export safety logs to Excel with SheetJS (XLSX).
 * Depends on global XLSX from the CDN import in index.html.
 */
(function (global) {
  "use strict";

  /**
   * Export log array to .xlsx and trigger browser download.
   * @param {Array<{ time: string, level: string, message: string }>} logs
   * @param {string} [fileName] Optional file name without extension.
   */
  function exportSafetyLogsToExcel(logs, fileName) {
    if (typeof XLSX === "undefined") {
      alert("Excel export library is not loaded. Please check your network and try again.");
      return;
    }
    var rows = [
      ["Author", "CHENG Fu", ""],
      ["Time", "Level", "Message"],
    ];
    for (var i = 0; i < logs.length; i++) {
      var L = logs[i];
      rows.push([L.time, L.level, L.message]);
    }
    var ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 22 }, { wch: 10 }, { wch: 48 }];
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "CHENG Fu Safety Logs");
    var outName = (fileName || "CHENG_Fu_Rebar_Safety_Logs") + "_" + formatNowFileSuffix() + ".xlsx";
    XLSX.writeFile(wb, outName);
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function formatNowFileSuffix() {
    var d = new Date();
    return (
      d.getFullYear() +
      pad(d.getMonth() + 1) +
      pad(d.getDate()) +
      "_" +
      pad(d.getHours()) +
      pad(d.getMinutes()) +
      pad(d.getSeconds())
    );
  }

  global.ExportModule = {
    exportSafetyLogsToExcel: exportSafetyLogsToExcel,
  };
})(typeof window !== "undefined" ? window : this);
