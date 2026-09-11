Chart.register(ChartDataLabels);

const monthlyChart = document.getElementById("monthlyChart");

const labels = [];

for (let day = 3; day <= 31; day++) {
  labels.push(`${day.toString().padStart(2, "0")}.05`);
}

const data = {
  labels: labels,

  datasets: [
    {
      label: "Gesamtanrufe",

      data: [
        2, 38, 28, 35, 30, 13, 0, 1, 25, 24, 25, 2, 32, 0, 1, 40, 17, 34, 27, 9,
        0, 1, 20, 21, 12, 14, 0, 1, 1,
      ],

      tension: 0.1,

      segment: {
        borderColor: (ctx) => {
          const index = ctx.p0DataIndex;

          if (index < 7) {
            return "blue";
          }

          if (index < 14) {
            return "green";
          }

          if (index < 21) {
            return "orange";
          }

          return "red";
        },
      },
    },
  ],
};

const config = {
  type: "line",
  data: data,

  options: {
    responsive: true,
    maintainAspectRatio: false,

    plugins: {
      datalabels: {
        anchor: "end",
        align: "top",
        offset: 4,
        font: {
          size: 11,
        },
      },

      legend: {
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

new Chart(monthlyChart, config);
