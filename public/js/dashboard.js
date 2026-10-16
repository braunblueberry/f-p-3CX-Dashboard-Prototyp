// =====================================================
// ZEITRAUM & DATUMSAUSWAHL
// Standardzeitraum und Flatpickr-Datepicker
// =====================================================
const defaultStart = "2026-01-01";
const defaultEnd = "2026-01-31";

// Datum für API formatieren: YYYY-MM-DD
function formatDateForApi(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Datum für Anzeige formatieren: DD.MM.YYYY
function formatDateForDisplay(dateString) {
  const [year, month, day] = dateString.split("-");

  return `${day}.${month}.${year}`;
}

// Standardzeitraum im Dashboard anzeigen
document.getElementById("dateRangeDisplay").textContent =
  `${formatDateForDisplay(defaultStart)} - ${formatDateForDisplay(defaultEnd)}`;

// Flatpickr konfigurieren
const dateRangePicker = flatpickr("#dateRangePicker", {
  mode: "range",
  locale: "de",
  dateFormat: "d.m.Y",
  defaultDate: [defaultStart, defaultEnd],

  onChange: function (selectedDates) {
    if (selectedDates.length === 2) {
      const startDate = selectedDates[0];
      const endDate = selectedDates[1];

      const displayStart = startDate.toLocaleDateString("de-DE");

      const displayEnd = endDate.toLocaleDateString("de-DE");

      document.getElementById("dateRangeDisplay").textContent =
        `${displayStart} - ${displayEnd}`;

      const apiStart = formatDateForApi(startDate);
      const apiEnd = formatDateForApi(endDate);

      // API-Daten für den Zeitraum neu laden
      loadTotalCallsDietmannsried(apiStart, apiEnd);
      loadAnsweredCallsDietmannsried(apiStart, apiEnd);
      loadMissedCallsDietmannsried(apiStart, apiEnd);
      loadForwardedCallcenterDietmannsried(apiStart, apiEnd);
      loadEndedBeforeAnswerDietmannsried(apiStart, apiEnd);
      loadOutboundCallsDietmannsried(apiStart, apiEnd);
      loadAverageTalkTimeDietmannsried(apiStart, apiEnd);
      loadAverageRingTimeDietmannsried(apiStart, apiEnd);
      // Diagramme
      loadDailyTotalCallsDietmannsried(apiStart, apiEnd);
      loadDailyMissedCallsDietmannsried(apiStart, apiEnd);
      loadInboundCallsByHourDietmannsried(apiStart, apiEnd);
      loadCallsByHourDietmannsried(apiStart, apiEnd);
    }
  },
});

// Datepicker beim Klick auf Zeitraum-Box öffnen
document.getElementById("dateRangeBox").addEventListener("click", () => {
  dateRangePicker.open();
});

// =====================================================
// DIAGRAMME
// Chart.js und DataLabels konfigurieren
// =====================================================

// DataLabels-Plugin global registrieren
Chart.register(ChartDataLabels);

// ----------------------------------------------------
// Diagramm 1: Gesamtanrufe im Zeitraum
// ----------------------------------------------------

const monthlyChartCanvas = document.getElementById("monthlyChart");

// Farben für die einzelnen Wochen
const weekColors = ["blue", "green", "orange", "red", "purple", "brown"];

// Ermittelt, zu welcher Woche ein Datum gehört
// Woche beginnt Montag und endet Sonntag
function getWeekIndex(dateString, startDateString) {
  const date = new Date(dateString);
  const startDate = new Date(startDateString);

  // JavaScript: Sonntag = 0, Montag = 1, ...
  // Umwandlung zu: Montag = 0, ..., Sonntag = 6
  const startDay = (startDate.getDay() + 6) % 7;

  // Abstand zwischen aktuellem Datum und Startdatum in Tagen
  const diffDays = Math.round((date - startDate) / (1000 * 60 * 60 * 24));

  return Math.floor((startDay + diffDays) / 7);
}

// Erstellt die dynamische Legende
function createWeekLegend(chart) {
  const dates = chart.dates;

  if (!dates || dates.length === 0) {
    return [];
  }

  const weeks = [];

  dates.forEach((dateString) => {
    const weekIndex = getWeekIndex(dateString, dates[0]);

    if (!weeks[weekIndex]) {
      weeks[weekIndex] = {
        start: dateString,
        end: dateString,
      };
    } else {
      weeks[weekIndex].end = dateString;
    }
  });

  return weeks.map((week, index) => {
    const start = new Date(week.start);
    const end = new Date(week.end);

    const startFormatted = start.toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
    });

    const endFormatted = end.toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
    });

    const color = weekColors[index % weekColors.length];

    return {
      text: `Woche ${index + 1} (${startFormatted} - ${endFormatted})`,
      strokeStyle: color,
      fillStyle: color,
    };
  });
}

// Daten des Diagramms
const monthlyData = {
  labels: [],

  datasets: [
    {
      label: "Gesamtanrufe",
      data: [],

      tension: 0.1,

      // Linienfarbe abhängig von der jeweiligen Woche
      segment: {
        borderColor: (ctx) => {
          const index = ctx.p0DataIndex;

          const dates = ctx.chart.dates;

          if (!dates || dates.length === 0) {
            return "blue";
          }

          const weekIndex = getWeekIndex(dates[index], dates[0]);

          return weekColors[weekIndex % weekColors.length];
        },
      },
    },
  ],
};

// Darstellung und Optionen des Diagramms
const monthlyConfig = {
  type: "line",
  data: monthlyData,

  options: {
    responsive: true,
    maintainAspectRatio: false,

    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          //stepSize: 10,
        },
      },
    },

    plugins: {
      datalabels: {
        anchor: "end",
        align: "top",
        offset: 0,

        font: {
          size: 11,
        },
      },

      legend: {
        display: true,
        position: "bottom",

        labels: {
          usePointStyle: true,
          pointStyle: "circle",
          padding: 10,

          // Legende anhand des ausgewählten Zeitraums erzeugen
          generateLabels: function (chart) {
            return createWeekLegend(chart);
          },
        },
      },
    },
  },
};

// Diagramm erstellen
const monthlyChart = new Chart(monthlyChartCanvas, monthlyConfig);

// ----------------------------------------------
// Ladefunktion - Tägliche Gesamtanrufe Dietmannsried
// ----------------------------------------------
async function loadDailyTotalCallsDietmannsried(start, end) {
  try {
    const response = await fetch(
      `/api/calls/dietmannsried/daily-total?start=${start}&end=${end}`,
    );

    if (!response.ok) {
      throw new Error("Fehler beim Laden der Diagrammdaten");
    }

    const data = await response.json();

    console.log("Gesamtanrufe im Monatsverlauf:", data);

    // Vollständige Datumswerte speichern
    const dates = data.map((row) => {
      return row.date;
    });

    // Datum für die X-Achse formatieren
    const labels = data.map((row) => {
      const date = new Date(row.date);

      const weekday = date.toLocaleDateString("de-DE", {
        weekday: "short",
      });

      const dateFormatted = date.toLocaleDateString("de-DE", {
        day: "2-digit",
        month: "2-digit",
      });

      return `${weekday} ${dateFormatted}`;
    });

    // Anzahl der Anrufe in Zahlen umwandeln
    const values = data.map((row) => {
      return Number(row.total_calls);
    });

    // Datumswerte am Chart speichern
    monthlyChart.dates = dates;

    // Diagrammdaten aktualisieren
    monthlyChart.data.labels = labels;
    monthlyChart.data.datasets[0].data = values;

    // Diagramm neu zeichnen
    monthlyChart.update();
  } catch (error) {
    console.error("Fehler beim Laden der Diagrammdaten:", error);
  }
}

// ----------------------------------------------------
// Diagramm 2: Nicht angenommene Anrufe im Detail
// ----------------------------------------------------

const missedCallsChartCanvas = document.getElementById("missedCallsChart");

// Daten des Diagramms
const missedCallsData = {
  labels: [],
  datasets: [
    {
      label: "Gesamtanrufe",
      data: [],
      backgroundColor: ["blue"],
      borderColor: ["blue"],
      borderWidth: 1,
    },

    {
      label: "Verpasste Anrufe",
      data: [],
      backgroundColor: ["red"],
      borderColor: ["red"],
      borderWidth: 1,
    },

    {
      label: "An Callcenter weitergeleitet",
      data: [],
      backgroundColor: ["lightblue"],
      borderColor: ["lightblue"],
      borderWidth: 1,
    },
  ],
};

// Darstellung und Optionen des Diagramms
const missedCallsConfig = {
  type: "bar",
  data: missedCallsData,

  options: {
    responsive: true,
    maintainAspectRatio: false,

    scales: {
      y: {
        beginAtZero: true,
        //min: 0,
        //max: 50,
        ticks: {
          //stepSize: 10,
        },
      },
    },

    plugins: {
      datalabels: {
        anchor: "end",
        align: "top",
        offset: 0,
        font: {
          size: 11,
        },
      },
      legend: {
        display: true,
        position: "bottom",
      },
    },
  },
};

// Diagramm erstellen
const missedCallsChart = new Chart(missedCallsChartCanvas, missedCallsConfig);

// --------------------------------------------------------------
// Ladefunktion - Nicht angenommene Anrufe pro Tag Dietmannsried
// --------------------------------------------------------------
async function loadDailyMissedCallsDietmannsried(start, end) {
  try {
    const response = await fetch(
      `/api/calls/dietmannsried/missed-calls-detail?start=${start}&end=${end}`,
    );

    if (!response.ok) {
      throw new Error("Fehler beim Laden der Diagrammdaten");
    }

    const data = await response.json();

    console.log("Nicht angenommene Anrufe im Detail:", data);

    // Vollständige Datumswerte speichern
    const dates = data.map((row) => {
      return row.date;
    });

    // Datum für die X-Achse formatieren
    const labels = data.map((row) => {
      const date = new Date(row.date);

      const weekday = date.toLocaleDateString("de-DE", {
        weekday: "short",
      });

      const dateFormatted = date.toLocaleDateString("de-DE", {
        day: "2-digit",
        month: "2-digit",
      });

      return `${weekday} ${dateFormatted}`;
    });

    // Gesamtanrufe
    const totalValues = data.map((row) => {
      return Number(row.total_calls);
    });

    // Nicht angenommene Anrufe
    const missedValues = data.map((row) => {
      return Number(row.missed_calls);
    });

    // An Callcenter weitergeleitete Anrufe
    const forwardedValues = data.map((row) => {
      return Number(row.forwarded_calls);
    });

    // X-Achse aktualisieren
    missedCallsChart.data.labels = labels;

    // Drei Balken-Datensätze aktualisieren
    missedCallsChart.data.datasets[0].data = totalValues;
    missedCallsChart.data.datasets[1].data = missedValues;
    missedCallsChart.data.datasets[2].data = forwardedValues;

    // Diagramm neu zeichnen
    missedCallsChart.update();
  } catch (error) {
    console.error("Fehler beim Laden der Diagrammdaten:", error);
  }
}

// ----------------------------------------------------
// Diagramm 3: Eingehende Anrufe nach Uhrzeit
// ----------------------------------------------------

const answeredCallsChartCanvas = document.getElementById("answeredCallsChart");

// Daten des Diagramms
const answeredCallsData = {
  labels: [],
  datasets: [
    {
      label: "Eingehende Anrufe",
      data: [],
      backgroundColor: "lightblue",
      borderColor: "lightgreen",
      borderWidth: 1,
    },
  ],
};

// Darstellung und Optionen des Balkendiagramms
const answeredCallsConfig = {
  type: "bar",
  data: answeredCallsData,

  options: {
    responsive: true,
    maintainAspectRatio: false,

    scales: {
      y: {
        beginAtZero: true,

        ticks: {
          precision: 0,
        },
      },
    },

    plugins: {
      datalabels: {
        anchor: "end",
        align: "top",
        offset: 0,

        font: {
          size: 11,
        },
      },

      legend: {
        display: false,
      },
    },
  },
};

// Diagramm erstellen
const answeredCallsChart = new Chart(
  answeredCallsChartCanvas,
  answeredCallsConfig,
);

// -----------------------------------------------
// Ladefunktion - Eingehende Anrufe nach Uhrzeit
// -----------------------------------------------

async function loadInboundCallsByHourDietmannsried(start, end) {
  try {
    const response = await fetch(
      `/api/calls/dietmannsried/inbound-by-hour?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`,
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const data = await response.json();

    console.log("Angenommene Anrufe nach Uhrzeit:", data);

    const labels = data.map((row) => {
      const hour = Number(row.hour);
      const nextHour = hour + 1;

      return (
        `${String(hour).padStart(2, "0")}:00–` +
        `${String(nextHour).padStart(2, "0")}:00`
      );
    });

    const values = data.map((row) => {
      return Number(row.total_calls);
    });

    answeredCallsChart.data.labels = labels;
    answeredCallsChart.data.datasets[0].data = values;

    answeredCallsChart.update();
  } catch (error) {
    console.error("Fehler beim Laden der Anrufe nach Uhrzeit:", error);
  }
}

// ----------------------------------------------------
// Diagramm 4: Anrufaufkommen nach Uhrzeit
// Inbound, Outbound und angenommene Anrufe pro Stunde
// ----------------------------------------------------

const inboundOutboundCallsChartCanvas =
  document.getElementById("inboundOutboundCallsChart");

// Daten des Diagramms
const inboundOutboundCallsData = {
  labels: [],

  datasets: [
    {
      label: "Gesamtanrufe",
      data: [],
      backgroundColor: "lightblue",
      borderColor: "lightblue",
      borderWidth: 1,
    },

    {
      label: "Angenommene Anrufe",
      data: [],
      backgroundColor: "green",
      borderColor: "green",
      borderWidth: 1,
    },

    {
      label: "Outbound Calls",
      data: [],
      backgroundColor: "purple",
      borderColor: "purple",
      borderWidth: 1,
    },
  ],
};

// Darstellung und Optionen des Diagramms
const inboundOutboundCallsConfig = {
  type: "bar",
  data: inboundOutboundCallsData,

  options: {
    responsive: true,
    maintainAspectRatio: false,

    scales: {
      y: {
        beginAtZero: true,

        ticks: {
          precision: 0,
        },
      },
    },

    plugins: {
      datalabels: {
        anchor: "end",
        align: "top",
        offset: 0,

        font: {
          size: 11,
        },
      },

      legend: {
        display: true,
        position: "bottom",
      },
    },
  },
};

// -------------------------------------------------------------------------------
// Ladefunktion - Anrufaufkommen, Nichtannahmequote & Outbound Calls nach Uhrzeit
// -------------------------------------------------------------------------------

async function loadCallsByHourDietmannsried(start, end) {
  try {
    const response = await fetch(
      `/api/calls/dietmannsried/calls-by-hour?start=${start}&end=${end}`,
    );

    if (!response.ok) {
      throw new Error(`HTTP Fehler: ${response.status}`);
    }

    const data = await response.json();

    const labels = data.map((row) => {
      const hour = Number(row.hour);

      return `${hour.toString().padStart(2, "0")} Uhr`;
    });

    const totalCalls = data.map((row) => Number(row.total_calls));

    const answeredCalls = data.map((row) => Number(row.answered_calls));

    const outboundCalls = data.map((row) => Number(row.outbound_calls));

    inboundOutboundCallsChartInstance.data.labels = labels;

    inboundOutboundCallsChartInstance.data.datasets[0].data = totalCalls;

    inboundOutboundCallsChartInstance.data.datasets[1].data = answeredCalls;

    inboundOutboundCallsChartInstance.data.datasets[2].data = outboundCalls;

    inboundOutboundCallsChartInstance.update();
  } catch (error) {
    console.error("Fehler beim Laden der Stundenwerte:", error);
  }
}

// Diagramm erstellen
const inboundOutboundCallsChartInstance = new Chart(
  inboundOutboundCallsChart,
  inboundOutboundCallsConfig,
);

// =====================================================
// KPI-ANIMATION
// Lade- und Aktualisierungsanimation
// für die Kennzahlen
// =====================================================

// Ladeanimation starten
function startKpiLoading(elementId) {
  const element = document.getElementById(elementId);

  element.classList.remove("kpi-updated");
  element.classList.add("kpi-loading");
}

// KPI mit neuem Wert aktualisieren
function updateKpi(elementId, value) {
  const element = document.getElementById(elementId);

  element.textContent = value;

  element.classList.remove("kpi-loading");

  // Animation neu starten
  void element.offsetWidth;

  element.classList.add("kpi-updated");
}

// =====================================================
// API-Daten
// Kennzahlen vom Express-Backend laden
// und im Dashboard anzeigen
// =====================================================

// Gesamtanrufe
async function loadTotalCallsDietmannsried(start, end) {
  const elementId = "totalCallsDietmannsried";

  startKpiLoading(elementId);

  try {
    const response = await fetch(
      `/api/calls/dietmannsried/monthlytotal?start=${start}&end=${end}`,
    );

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Gesamtanrufe:", data);

    updateKpi(elementId, data.total_calls);
  } catch (error) {
    console.error("Gesamtanrufe konnten nicht geladen werden:", error);

    document.getElementById(elementId).classList.remove("kpi-loading");
  }
}

// Angenommene Anrufe
async function loadAnsweredCallsDietmannsried(start, end) {
  const elementId = "answeredCallsDietmannsried";

  startKpiLoading(elementId);
  try {
    const response = await fetch(
      `/api/calls/dietmannsried/answered?start=${start}&end=${end}`,
    );

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Angenommene Anrufe:", data);

    updateKpi(elementId, data.answered_calls);
  } catch (error) {
    console.error("Anrufdaten konnten nicht geladen werden:", error);

    document.getElementById(elementId).classList.remove("kpi-loading");
  }
}

// Verpasste Anrufe
async function loadMissedCallsDietmannsried(start, end) {
  const elementId = "missedCallsDietmannsried";
  startKpiLoading(elementId);
  try {
    const response = await fetch(
      `/api/calls/dietmannsried/missed?start=${start}&end=${end}`,
    );

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Verpasste Anrufe:", data);

    updateKpi(elementId, data.missed_calls);
  } catch (error) {
    console.error("Verpasste Anrufe konnten nicht geladen werden:", error);
    document.getElementById(elementId).classList.remove("kpi-loading");
  }
}

// An Callcenter weitergeleitete Anrufe
async function loadForwardedCallcenterDietmannsried(start, end) {
  const elementId = "forwardedCallcenterDietmannsried";
  startKpiLoading(elementId);
  try {
    const response = await fetch(
      `/api/calls/dietmannsried/forwarded-callcenter?start=${start}&end=${end}`,
    );

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("An Callcenter weitergeleitete Anrufe:", data);

    updateKpi(elementId, data.an_callcenter_weitergeleitet);
  } catch (error) {
    console.error(
      "An Callcenter weitergeleitete Anrufe konnten nicht geladen werden:",
      error,
    );
    document.getElementById(elementId).classList.remove("kpi-loading");
  }
}

// Vor Annahme beendet
async function loadEndedBeforeAnswerDietmannsried(start, end) {
  const elementId = "endedBeforeAnswerDietmannsried";
  startKpiLoading(elementId);
  try {
    const response = await fetch(
      `/api/calls/dietmannsried/ended-before-answer?start=${start}&end=${end}`,
    );

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Vor Annahme beendet:", data);

    updateKpi(elementId, data.vor_annahme_beendet);
  } catch (error) {
    console.error("Vor Annahme beendet konnten nicht geladen werden:", error);
    document.getElementById(elementId).classList.remove("kpi-loading");
  }
}

// Ausgehende Anrufe
async function loadOutboundCallsDietmannsried(start, end) {
  const elementId = "outboundCallsDietmannsried";
  startKpiLoading(elementId);
  try {
    const response = await fetch(
      `/api/calls/dietmannsried/outbound?start=${start}&end=${end}`,
    );

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Ausgehende Anrufe:", data);

    updateKpi(elementId, data.ausgehende_anrufe);
  } catch (error) {
    console.error("Ausgehende Anrufe konnten nicht geladen werden:", error);
    document.getElementById(elementId).classList.remove("kpi-loading");
  }
}

// durchschnittliche Gesprächsdauer
async function loadAverageTalkTimeDietmannsried(start, end) {
  const elementId = "averageTalkTimeDietmannsried";
  startKpiLoading(elementId);
  try {
    const response = await fetch(
      `/api/calls/dietmannsried/average-talk-time?start=${start}&end=${end}`,
    );

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Durchschnittliche Gesprächsdauer:", data);

    updateKpi(elementId, data.durchschnittliche_gespraechsdauer);
  } catch (error) {
    console.error(
      "Durchschnittliche Gesprächsdauer konnten nicht geladen werden:",
      error,
    );
    document.getElementById(elementId).classList.remove("kpi-loading");
  }
}

// durchschnittliche Klingeldauer
async function loadAverageRingTimeDietmannsried(start, end) {
  const elementId = "averageRingTimeDietmannsried";
  startKpiLoading(elementId);
  try {
    const response = await fetch(
      `/api/calls/dietmannsried/average-ring-time?start=${start}&end=${end}`,
    );

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Durchschnittliche Klingeldauer:", data);

    updateKpi(elementId, data.durchschnittliche_klingeldauer);
  } catch (error) {
    console.error(
      "Durchschnittliche Klingeldauer konnten nicht geladen werden:",
      error,
    );
    document.getElementById(elementId).classList.remove("kpi-loading");
  }
}

// =====================================================
// DASHBOARD INITIALISIERUNG
// API-Daten für den Standardzeitraum abrufen
// =====================================================

loadTotalCallsDietmannsried(defaultStart, defaultEnd);
loadAnsweredCallsDietmannsried(defaultStart, defaultEnd);
loadMissedCallsDietmannsried(defaultStart, defaultEnd);
loadForwardedCallcenterDietmannsried(defaultStart, defaultEnd);
loadEndedBeforeAnswerDietmannsried(defaultStart, defaultEnd);
loadOutboundCallsDietmannsried(defaultStart, defaultEnd);
loadAverageTalkTimeDietmannsried(defaultStart, defaultEnd);
loadAverageRingTimeDietmannsried(defaultStart, defaultEnd);
// Diagramme
loadDailyTotalCallsDietmannsried(defaultStart, defaultEnd);
loadDailyMissedCallsDietmannsried(defaultStart, defaultEnd);
loadInboundCallsByHourDietmannsried(defaultStart, defaultEnd);
loadCallsByHourDietmannsried(defaultStart, defaultEnd);
