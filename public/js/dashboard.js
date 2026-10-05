const defaultStart = "2026-01-01";
const defaultEnd = "2026-01-31";

function formatDateForApi(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDateForDisplay(dateString) {
  const [year, month, day] = dateString.split("-");

  return `${day}.${month}.${year}`;
}

document.getElementById("dateRangeDisplay").textContent =
  `${formatDateForDisplay(defaultStart)} - ${formatDateForDisplay(defaultEnd)}`;

const dateRangePicker = flatpickr("#dateRangePicker", {
  mode: "range",
  dateFormat: "Y-m-d",

  defaultDate: [defaultStart, defaultEnd],

  onChange: function (selectedDates) {
    if (selectedDates.length === 2) {
      const startDate = selectedDates[0];
      const endDate = selectedDates[1];

      const displayStart = startDate.toLocaleDateString("de-DE");

      const displayEnd = endDate.toLocaleDateString("de-DE");

      document.getElementById("dateRangeDisplay").textContent =
        `${displayStart} - ${displayEnd}`;

      // Für API formatieren
      const apiStart = formatDateForApi(startDate);
      const apiEnd = formatDateForApi(endDate);

      // Gesamtanrufe neu laden
      loadTotalCallsDietmannsried(apiStart, apiEnd);
    }
  },
});

document.getElementById("dateRangeBox").addEventListener("click", () => {
  dateRangePicker.open();
});


Chart.register(ChartDataLabels);

const monthlyChart = document.getElementById("monthlyChart");
const monthlyLabels = [];

for (let day = 1; day <= 31; day++) {
  monthlyLabels.push(`${day.toString().padStart(2, "0")}.05`);
}

const monthlyData = {
  labels: monthlyLabels,

  datasets: [
    {
      label: "Gesamtanrufe",

      data: [
        0, 0, 2, 38, 28, 35, 30, 13, 0, 1, 25, 24, 25, 2, 32, 0, 1, 40, 17, 34,
        27, 9, 0, 1, 20, 21, 12, 14, 0, 1, 1,
      ],

      tension: 0.1,

      segment: {
        borderColor: (ctx) => {
          const index = ctx.p0DataIndex;

          if (index < 3) {
            return "yellow";
          }

          if (index < 10) {
            return "blue";
          }

          if (index < 17) {
            return "green";
          }

          if (index < 24) {
            return "orange";
          }

          return "red";
        },
      },
    },
  ],
};

const monthlyConfig = {
  type: "line",
  data: monthlyData,

  options: {
    responsive: true,
    maintainAspectRatio: false,

    scales: {
      y: {
        min: 0,
        max: 50,
        ticks: {
          stepSize: 10,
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

          generateLabels: function () {
            return [
              {
                text: "Woche 1 (04.05.-10.05.)",
                strokeStyle: "blue",
                fillStyle: "blue",
              },
              {
                text: "Woche 2 (11.05.-17.05.)",
                strokeStyle: "green",
                fillStyle: "green",
              },
              {
                text: "Woche 3 (18.05.-24.05.)",
                strokeStyle: "orange",
                fillStyle: "orange",
              },
              {
                text: "Woche 4 (25.05.-31.05.)",
                strokeStyle: "red",
                fillStyle: "red",
              },
            ];
          },
        },
      },
    },
  },
};

new Chart(monthlyChart, monthlyConfig);

const missedCallsChart = document.getElementById("missedCallsChart");
const missedCallsLabels = [];

for (let day = 1; day <= 31; day++) {
  missedCallsLabels.push(`${day.toString().padStart(2, "0")}.05`);
}

const missedCallsData = {
  labels: missedCallsLabels,
  datasets: [
    {
      label: "Gesamtanrufe",
      data: [
        0, 0, 2, 38, 28, 35, 30, 13, 0, 1, 25, 2, 32, 0, 1, 40, 17, 34, 27, 9,
        0, 1, 20, 21, 12, 14, 0, 1, 1,
      ],
      backgroundColor: ["blue"],
      borderColor: ["blue"],
      borderWidth: 1,
    },

    {
      label: "An Callcenter weitergeleitet",
      data: [
        0, 0, 1, 27, 23, 18, 19, 5, 0, 0, 16, 10, 18, 2, 18, 1, 0, 29, 13, 24,
        26, 5, 1, 0, 0, 14, 14, 12, 7, 0, 3,
      ],
      backgroundColor: ["orange"],
      borderColor: ["orange"],
      borderWidth: 1,
    },
  ],
};

const missedCallsConfig = {
  type: "bar",
  data: missedCallsData,

  options: {
    responsive: true,
    maintainAspectRatio: false,

    scales: {
      y: {
        min: 0,
        max: 50,
        ticks: {
          stepSize: 10,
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

new Chart(missedCallsChart, missedCallsConfig);

const answeredCallsChart = document.getElementById("answeredCallsChart");
const answeredCallsLabels = [];

for (let hour = 7; hour <= 17; hour++) {
  answeredCallsLabels.push(`${hour.toString().padStart(2, "0")} Uhr`);
}

const answeredCallsData = {
  labels: answeredCallsLabels,
  datasets: [
    {
      label: "Angenommene Anrufe",
      data: [5, 14, 24, 32, 26, 15, 13, 5, 5, 0, 1],
      backgroundColor: "lightblue",
      borderColor: "lightgreen",
      borderWidth: 1,
    },
  ],
};

const answeredCallsConfig = {
  type: "bar",
  data: answeredCallsData,
  options: {
    responsive: true,
    maintainAspectRatio: false,

    scales: {
      y: {
        min: 0,
        max: 40,
        ticks: {
          stepsize: 10,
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

new Chart(answeredCallsChart, answeredCallsConfig);

const inboundOutboundCallsChart = document.getElementById(
  "inboundOutboundCallsChart",
);
const inboundOutboundCallsLabels = [];

for (let hour = 7; hour <= 17; hour++) {
  inboundOutboundCallsLabels.push(`${hour.toString().padStart(2, "0")} Uhr`);
}

const inboundOutboundCallsData = {
  labels: inboundOutboundCallsLabels,
  datasets: [
    {
      label: "Gesamtanrufe",
      data: [15, 42, 76, 98, 83, 48, 42, 15, 15, 0, 12],
      backgroundColor: "lightblue",
      borderColor: "lightblue",
      borderWidth: 1,
    },

    {
      label: "Angenommene Anrufe",
      data: [5, 14, 24, 32, 26, 15, 13, 5, 5, 0, 1],
      backgroundColor: "green",
      borderColor: "green",
      borderWidth: 1,
    },

    {
      label: "Outbound Calls",
      data: [9, 28, 50, 36, 34, 33, 23, 14, 28, 0, 12],
      backgroundColor: "purple",
      borderColor: "purple",
      borderWidth: 1,
    },
  ],
};

const inboundOutboundCallsConfig = {
  type: "bar",
  data: inboundOutboundCallsData,

  options: {
    responsive: true,
    maintainAspectRatio: false,

    scales: {
      y: {
        min: 0,
        max: 120,
        ticks: {
          stepSize: 20,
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

new Chart(inboundOutboundCallsChart, inboundOutboundCallsConfig);

async function loadTotalCallsDietmannsried(start, end) {
  try {
    const response = await fetch(
      `/api/calls/dietmannsried/monthlytotal?start=${start}&end=${end}`,
    );

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Gesamtanrufe:", data);

    document.getElementById("totalCallsDietmannsried").textContent =
      data.total_calls;
  } catch (error) {
    console.error("Gesamtanrufe konnten nicht geladen werden:", error);
  }
}

loadTotalCallsDietmannsried(defaultStart, defaultEnd);

async function loadAnsweredCallsDietmannsried() {
  try {
    const response = await fetch("/api/calls/dietmannsried/answered");

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Dietmannsried API:", data);

    document.getElementById("answeredCallsDietmannsried").textContent =
      data.answered_calls;
  } catch (error) {
    console.error("Anrufdaten konnten nicht geladen werden:", error);
  }
}

loadAnsweredCallsDietmannsried();

async function loadMissedCallsDietmannsried() {
  try {
    const response = await fetch("/api/calls/dietmannsried/missed");

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Dietmannsried API:", data);

    document.getElementById("missedCallsDietmannsried").textContent =
      data.missed_calls;
  } catch (error) {
    console.error("Verpasste Anrufe konnten nicht geladen werden:", error);
  }
}

loadMissedCallsDietmannsried();

async function loadForwardedCallcenterDietmannsried() {
  try {
    const response = await fetch(
      "/api/calls/dietmannsried/forwarded-callcenter",
    );

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Dietmannsried API:", data);

    document.getElementById("forwardedCallcenterDietmannsried").textContent =
      data.an_callcenter_weitergeleitet;
  } catch (error) {
    console.error("Verpasste Anrufe konnten nicht geladen werden:", error);
  }
}

loadForwardedCallcenterDietmannsried();

async function loadEndedBeforeAnswerDietmannsried() {
  try {
    const response = await fetch(
      "/api/calls/dietmannsried/ended-before-answer",
    );

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Dietmannsried API:", data);

    document.getElementById("endedBeforeAnswerDietmannsried").textContent =
      data.vor_annahme_beendet;
  } catch (error) {
    console.error("Verpasste Anrufe konnten nicht geladen werden:", error);
  }
}

loadEndedBeforeAnswerDietmannsried();

async function loadOutboundCallsDietmannsried() {
  try {
    const response = await fetch("/api/calls/dietmannsried/outbound");

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Dietmannsried API:", data);

    document.getElementById("outboundCallsDietmannsried").textContent =
      data.ausgehende_anrufe;
  } catch (error) {
    console.error("Verpasste Anrufe konnten nicht geladen werden:", error);
  }
}

loadOutboundCallsDietmannsried();

async function loadAverageTalkTimeDietmannsried() {
  try {
    const response = await fetch("/api/calls/dietmannsried/average-talk-time");

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Dietmannsried API:", data);

    document.getElementById("averageTalkTimeDietmannsried").textContent =
      data.durchschnittliche_gespraechsdauer;
  } catch (error) {
    console.error("Verpasste Anrufe konnten nicht geladen werden:", error);
  }
}

loadAverageTalkTimeDietmannsried();

async function loadAverageRingTimeDietmannsried() {
  try {
    const response = await fetch("/api/calls/dietmannsried/average-ring-time");

    if (!response.ok) {
      throw new Error(`HTTP-Fehler: ${response.status}`);
    }

    const data = await response.json();

    console.log("Dietmannsried API:", data);

    document.getElementById("averageRingTimeDietmannsried").textContent =
      data.durchschnittliche_klingeldauer;
  } catch (error) {
    console.error("Verpasste Anrufe konnten nicht geladen werden:", error);
  }
}

loadAverageRingTimeDietmannsried();
