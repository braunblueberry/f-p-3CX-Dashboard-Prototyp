// =====================================================
// KONFIGURATION
// =====================================================
const defaultStart = "2026-01-01";
const defaultEnd = "2026-01-31";

const locations = {
  augsburg: "Augsburg",
  "bad-groenenbach": "Bad Grönenbach",
  diagnostik: "Diagnostik",
  dietmannsried: "Dietmannsried",
  "ergo-68": "Ergo-68",
  "fitness-50": "Fitness-50",
  "f+p al fitness": "f+p AL Fitness",
  "immenstadt 1": "Immenstadt 1",
  "immenstadt 2": "Immenstadt 2",
  "ke-bucher hang": "KE-Bucher Hang",
  "ke-reha planung": "KE-Reha Planung",
  legau: "Legau",
  memmingen: "Memmingen",
  "mm-reha anmeldung": "MM-Reha Anmeldung",
  "mm-reha planung": "MM-Reha Planung",
  münchen: "München",
  "physio-10": "Physio-10",
  "reha-30": "Reha-30",
  sportpark: "Sportpark",
  vertrieb: "Vertrieb",
  weitnau: "Weitnau",
};

// Hinweis: Die Element-IDs enden historisch auf "Dietmannsried",
// gelten aber für alle Standorte. Umbenennen nur zusammen mit dem HTML.
const kpis = [
  { id: "totalCallsDietmannsried", endpoint: "monthlytotal", field: "total_calls" },
  { id: "answeredCallsDietmannsried", endpoint: "answered", field: "answered_calls" },
  { id: "missedCallsDietmannsried", endpoint: "missed", field: "missed_calls" },
  { id: "forwardedCallcenterDietmannsried", endpoint: "forwarded-callcenter", field: "an_callcenter_weitergeleitet" },
  { id: "endedBeforeAnswerDietmannsried", endpoint: "ended-before-answer", field: "vor_annahme_beendet" },
  { id: "outboundCallsDietmannsried", endpoint: "outbound", field: "ausgehende_anrufe" },
  { id: "averageTalkTimeDietmannsried", endpoint: "average-talk-time", field: "durchschnittliche_gespraechsdauer" },
  { id: "averageRingTimeDietmannsried", endpoint: "average-ring-time", field: "durchschnittliche_klingeldauer" },
];

let selectedLocation = "augsburg";
let selectedStart = defaultStart;
let selectedEnd = defaultEnd;

// =====================================================
// DATUMS-HILFSFUNKTIONEN
// "YYYY-MM-DD" wird immer als lokales Datum gelesen,
// nie als UTC (sonst Verschiebung um einen Tag möglich).
// =====================================================

function parseIsoDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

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

// X-Achsen-Beschriftung, z. B. "Mo 05.01."
function formatDayLabel(dateString) {
  const date = parseIsoDate(dateString);
  const weekday = date.toLocaleDateString("de-DE", { weekday: "short" });
  const day = date.toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
  });
  return `${weekday} ${day}`;
}

// =====================================================
// ZEITRAUM & DATUMSAUSWAHL
// =====================================================

function showDateRange(start, end) {
  document.getElementById("dateRangeDisplay").textContent =
    `${formatDateForDisplay(start)} - ${formatDateForDisplay(end)}`;
}

showDateRange(defaultStart, defaultEnd);

const dateRangePicker = flatpickr("#dateRangePicker", {
  mode: "range",
  locale: "de",
  dateFormat: "d.m.Y",
  defaultDate: [parseIsoDate(defaultStart), parseIsoDate(defaultEnd)],

  // Beim Schließen auswerten: so ist auch ein einzelner Tag wählbar
  onClose: function (selectedDates) {
    if (selectedDates.length === 0) return;

    const startDate = selectedDates[0];
    const endDate = selectedDates[1] || selectedDates[0];

    const apiStart = formatDateForApi(startDate);
    const apiEnd = formatDateForApi(endDate);

    // Keine unnötige Neuladung bei unverändertem Zeitraum
    if (apiStart === selectedStart && apiEnd === selectedEnd) return;

    selectedStart = apiStart;
    selectedEnd = apiEnd;

    showDateRange(selectedStart, selectedEnd);
    loadDashboard(selectedLocation, selectedStart, selectedEnd);
  },
});

document.getElementById("dateRangeBox").addEventListener("click", () => {
  dateRangePicker.open();
});

document.querySelectorAll("[data-location]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    selectedLocation = link.dataset.location;

    document.querySelectorAll("[data-location]").forEach((locationLink) => {
      const isActive = locationLink.dataset.location === selectedLocation;
      locationLink.classList.toggle("active", isActive);

      if (isActive) {
        locationLink.setAttribute("aria-current", "page");
      } else {
        locationLink.removeAttribute("aria-current");
      }
    });

    const title = `3CX Dashboard - ${locations[selectedLocation]}`;
    document.getElementById("dashboardTitle").textContent = title;
    document.title = title;

    loadDashboard(selectedLocation, selectedStart, selectedEnd);
    bootstrap.Offcanvas.getOrCreateInstance(
      document.getElementById("offcanvasNavbar"),
    ).hide();
  });
});

// =====================================================
// API-HILFSFUNKTIONEN
// =====================================================

// Ein AbortController pro Dashboard-Ladevorgang:
// Wird Standort oder Zeitraum gewechselt, werden alle
// noch laufenden Anfragen des vorherigen Vorgangs abgebrochen.
let dashboardController = null;

function apiUrl(location, endpoint, start, end) {
  return (
    `/api/calls/${encodeURIComponent(location)}/${endpoint}` +
    `?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`
  );
}

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }

  return response.json();
}

function isAbort(error) {
  return error.name === "AbortError";
}

// =====================================================
// DIAGRAMME
// =====================================================

Chart.register(ChartDataLabels);

// Gemeinsame Optionen aller Diagramme
function createChartOptions({ legend = true, integerTicks = false } = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true,
        ticks: integerTicks ? { precision: 0 } : {},
      },
    },
    plugins: {
      datalabels: {
        anchor: "end",
        align: "top",
        offset: 0,
        font: { size: 11 },
      },
      legend: {
        display: legend,
        position: "bottom",
      },
    },
  };
}

// ----------------------------------------------------
// Diagramm 1: Gesamtanrufe im Zeitraum
// ----------------------------------------------------

const weekColors = ["blue", "green", "orange", "red", "purple", "brown"];

// Woche beginnt Montag und endet Sonntag
function getWeekIndex(dateString, startDateString) {
  const date = parseIsoDate(dateString);
  const startDate = parseIsoDate(startDateString);

  // JavaScript: Sonntag = 0 -> Umwandlung zu Montag = 0 ... Sonntag = 6
  const startDay = (startDate.getDay() + 6) % 7;

  // Math.round gleicht Sommerzeit-Verschiebungen (23h/25h-Tage) aus
  const diffDays = Math.round((date - startDate) / 86400000);

  return Math.floor((startDay + diffDays) / 7);
}

function createWeekLegend(chart) {
  const dates = chart.dates;

  if (!dates || dates.length === 0) {
    return [];
  }

  const weeks = [];

  dates.forEach((dateString) => {
    const weekIndex = getWeekIndex(dateString, dates[0]);

    if (!weeks[weekIndex]) {
      weeks[weekIndex] = { start: dateString, end: dateString };
    } else {
      weeks[weekIndex].end = dateString;
    }
  });

  const format = (dateString) =>
    parseIsoDate(dateString).toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
    });

  // weeks kann Lücken enthalten (sparse array) -> nur vorhandene Wochen
  const legend = [];
  weeks.forEach((week, index) => {
    const color = weekColors[index % weekColors.length];
    legend.push({
      text: `Woche ${legend.length + 1} (${format(week.start)} - ${format(week.end)})`,
      strokeStyle: color,
      fillStyle: color,
    });
  });

  return legend;
}

const monthlyChart = new Chart(document.getElementById("monthlyChart"), {
  type: "line",
  data: {
    labels: [],
    datasets: [
      {
        label: "Gesamtanrufe",
        data: [],
        tension: 0.1,

        // Linienfarbe abhängig von der jeweiligen Woche
        segment: {
          borderColor: (ctx) => {
            const dates = ctx.chart.dates;

            if (!dates || dates.length === 0) {
              return "blue";
            }

            const weekIndex = getWeekIndex(dates[ctx.p0DataIndex], dates[0]);
            return weekColors[weekIndex % weekColors.length];
          },
        },
      },
    ],
  },
  options: (() => {
    const options = createChartOptions();
    options.plugins.legend.labels = {
      usePointStyle: true,
      pointStyle: "circle",
      padding: 10,
      generateLabels: createWeekLegend,
    };
    return options;
  })(),
});

async function loadDailyTotalCalls(location, start, end, signal) {
  try {
    const data = await fetchJson(
      apiUrl(location, "daily-total", start, end),
      signal,
    );

    monthlyChart.dates = data.map((row) => row.date);
    monthlyChart.data.labels = data.map((row) => formatDayLabel(row.date));
    monthlyChart.data.datasets[0].data = data.map((row) =>
      Number(row.total_calls),
    );
    monthlyChart.update();
  } catch (error) {
    if (isAbort(error)) return;
    console.error("Gesamtanrufe pro Tag konnten nicht geladen werden:", error);
  }
}

// ----------------------------------------------------
// Diagramm 2: Nicht angenommene Anrufe im Detail
// ----------------------------------------------------

const missedCallsChart = new Chart(document.getElementById("missedCallsChart"), {
  type: "bar",
  data: {
    labels: [],
    datasets: [
      {
        label: "Gesamtanrufe",
        data: [],
        backgroundColor: "#0d6efd",
        borderColor: "#0d6efd",
        borderWidth: 1,
      },
      {
        label: "Verpasste Anrufe",
        data: [],
        backgroundColor: "red",
        borderColor: "red",
        borderWidth: 1,
      },
      {
        label: "An Callcenter weitergeleitet",
        data: [],
        backgroundColor: "#0dcaf0",
        borderColor: "#0dcaf0",
        borderWidth: 1,
      },
    ],
  },
  options: createChartOptions(),
});

async function loadDailyMissedCalls(location, start, end, signal) {
  try {
    const data = await fetchJson(
      apiUrl(location, "missed-calls-detail", start, end),
      signal,
    );

    missedCallsChart.data.labels = data.map((row) => formatDayLabel(row.date));
    missedCallsChart.data.datasets[0].data = data.map((row) =>
      Number(row.total_calls),
    );
    missedCallsChart.data.datasets[1].data = data.map((row) =>
      Number(row.missed_calls),
    );
    missedCallsChart.data.datasets[2].data = data.map((row) =>
      Number(row.forwarded_calls),
    );
    missedCallsChart.update();
  } catch (error) {
    if (isAbort(error)) return;
    console.error("Nicht angenommene Anrufe konnten nicht geladen werden:", error);
  }
}

// ----------------------------------------------------
// Diagramm 3: Angenommene Anrufe nach Uhrzeit
// ----------------------------------------------------

const answeredCallsOptions = createChartOptions({
  integerTicks: true,
});

answeredCallsOptions.layout = {
  ...answeredCallsOptions.layout,
  padding: {
    ...answeredCallsOptions.layout?.padding,
    top: 20,
  },
};

answeredCallsOptions.scales = {
  ...answeredCallsOptions.scales,
  y: {
    ...answeredCallsOptions.scales?.y,
    suggestedMax: 45,
  },
};

const answeredCallsChart = new Chart(
  document.getElementById("answeredCallsChart"),
  {
    type: "bar",
    data: {
      labels: [],
      datasets: [
        {
          label: "Angenommene Anrufe",
          data: [],
          backgroundColor: "#198754",
          borderColor: "#198754",
          borderWidth: 1,
        },
        {
        label: "Verpasste Anrufe",
        data: [],
        backgroundColor: "red",
        borderColor: "red",
        borderWidth: 1,
      },
      ],
    },
    options: answeredCallsOptions,
  },
);

async function loadInboundCallsByHour(location, start, end, signal) {
  try {
    const data = await fetchJson(
      apiUrl(location, "inbound-by-hour", start, end),
      signal,
    );

    answeredCallsChart.data.labels = data.map((row) => {
      const hour = Number(row.hour);
      return (
        `${String(hour).padStart(2, "0")}:00–` +
        `${String(hour + 1).padStart(2, "0")}:00`
      );
    });
    answeredCallsChart.data.datasets[0].data = data.map((row) =>
      Number(row.answered_calls),
    );
    answeredCallsChart.data.datasets[1].data = data.map((row) =>
      Number(row.missed_calls),
    );
    answeredCallsChart.update();
  } catch (error) {
    if (isAbort(error)) return;
    console.error("Anrufe nach Uhrzeit konnten nicht geladen werden:", error);
  }
}

// ----------------------------------------------------
// Diagramm 4: Anrufaufkommen nach Uhrzeit
// ----------------------------------------------------

const inboundOutboundCallsChart = new Chart(
  document.getElementById("inboundOutboundCallsChart"),
  {
    type: "bar",
    data: {
      labels: [],
      datasets: [
        {
          label: "Gesamtanrufe",
          data: [],
          backgroundColor: "#0d6efd",
          borderColor: "#0d6efd",
          borderWidth: 1,
        },
        {
          label: "Angenommene Anrufe",
          data: [],
          backgroundColor: "#198754",
          borderColor: "#198754",
          borderWidth: 1,
        },
        {
          label: "Ausgehende Anrufe",
          data: [],
          backgroundColor: "purple",
          borderColor: "purple",
          borderWidth: 1,
        },
      ],
    },
    options: createChartOptions({ integerTicks: true }),
  },
);

async function loadCallsByHour(location, start, end, signal) {
  try {
    const data = await fetchJson(
      apiUrl(location, "calls-by-hour", start, end),
      signal,
    );

    const chart = inboundOutboundCallsChart;

    chart.data.labels = data.map(
      (row) => `${String(Number(row.hour)).padStart(2, "0")} Uhr`,
    );
    chart.data.datasets[0].data = data.map((row) => Number(row.total_calls));
    chart.data.datasets[1].data = data.map((row) => Number(row.answered_calls));
    chart.data.datasets[2].data = data.map((row) => Number(row.outbound_calls));
    chart.update();
  } catch (error) {
    if (isAbort(error)) return;
    console.error("Stundenwerte konnten nicht geladen werden:", error);
  }
}

// =====================================================
// KPIs
// =====================================================

function startKpiLoading(elementId) {
  const element = document.getElementById(elementId);
  element.classList.remove("kpi-updated");
  element.classList.add("kpi-loading");
}

function updateKpi(elementId, value) {
  const element = document.getElementById(elementId);

  // Kein Wert (z. B. keine Anrufe im Zeitraum) -> Gedankenstrich
  element.textContent = value ?? "–";
  element.classList.remove("kpi-loading");

  // Animation neu starten
  void element.offsetWidth;
  element.classList.add("kpi-updated");
}

// Generischer KPI-Lader für alle Kennzahlen
async function loadKpi(kpi, location, start, end, signal) {
  startKpiLoading(kpi.id);

  try {
    const data = await fetchJson(
      apiUrl(location, kpi.endpoint, start, end),
      signal,
    );
    updateKpi(kpi.id, data[kpi.field]);
  } catch (error) {
    // Abgebrochene (veraltete) Anfrage: die neuere Anfrage
    // steuert die Anzeige, daher hier nichts anfassen.
    if (isAbort(error)) return;

    console.error(`KPI "${kpi.endpoint}" konnte nicht geladen werden:`, error);

    // Fehler sichtbar machen, statt einen alten Wert stehen zu lassen
    updateKpi(kpi.id, "–");
  }
}

// =====================================================
// DASHBOARD INITIALISIERUNG
// =====================================================

function loadDashboard(location, start, end) {
  // Laufende Anfragen des vorherigen Zustands abbrechen
  if (dashboardController) {
    dashboardController.abort();
  }
  dashboardController = new AbortController();
  const { signal } = dashboardController;

  kpis.forEach((kpi) => loadKpi(kpi, location, start, end, signal));

  loadDailyTotalCalls(location, start, end, signal);
  loadDailyMissedCalls(location, start, end, signal);
  loadInboundCallsByHour(location, start, end, signal);
  loadCallsByHour(location, start, end, signal);
}

loadDashboard(selectedLocation, selectedStart, selectedEnd);