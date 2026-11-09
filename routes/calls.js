const express = require("express");

module.exports = (pool) => {
  const router = express.Router();

  const locations = {
    augsburg: {
      ringGroup: "Rufgruppe Augsburg (2600)",
      extensions: ["AUG, Anmeldung 1 (2610)", "AUG, Anmeldung 2 (2611)"],
    },
    "bad-groenenbach": {
      ringGroup: "Rufgruppe Bad Grönenbach (2000)",
      extensions: ["BG, Anmeldung 1 (2010)", "BG, Anmeldung 2 (2011)"],
    },
    dietmannsried: {
      ringGroup: "Rufgruppe Dietmannsried (2400)",
      extensions: ["DI, Anmeldung 2 (2411)", "DI, Anmeldung 1 (2410)"],
    },
    "reha-30": {
      ringGroup: "Reha-30 (Ziffer 3) (1030)",
      extensions: ["Reha, Anmeldung 1 (1034)", "Reha Anmeldung 2 (1035)"],
    },
    vertrieb: {
      ringGroup: "Rufgruppe Vertrieb (1139)",
      extensions: ["Hartmann, Markus (1137)", "Schnitzler, Martin (1138)", "Fritsch, Manuela (1136)", "Dorn, Michael (1135)"],
    },
  };
  const callcenterExtensions = [
    "Agent 1, Callcenter (5101)",
    "Agent 2, Callcenter (5102)",
    "Agent 3, Callcenter (5103)",
  ];

  router.param("location", (req, res, next, location) => {
    const config = locations[location];

    if (!config) {
      return res.status(404).json({ error: "Unbekannter Standort" });
    }

    req.dashboardLocation = config;
    next();
  });

  // Gesamtanrufe
  router.get("/:location/monthlytotal", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
      SELECT COUNT(DISTINCT call_id) AS total_calls
      FROM call_reports
      WHERE call_time >= $1::date
        AND call_time < ($2::date + INTERVAL '1 day')
        AND caller_to = $3
      `,
        [start, end, req.dashboardLocation.ringGroup],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der Gesamtanrufe",
      });
    }
  });

  // Angenommene Anrufe
  router.get("/:location/answered", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
            SELECT COUNT(DISTINCT c.call_id) AS answered_calls
            FROM call_reports c
            WHERE c.call_time >= $1::date
                AND c.call_time < ($2::date + INTERVAL '1 day')
                AND c.status = 'Answered'
                AND c.caller_to = ANY($3::text[])
                AND c.call_id IN (
                    SELECT DISTINCT call_id
                    FROM call_reports
                    WHERE call_time >= $1::date
                        AND call_time < ($2::date + INTERVAL '1 day')
                        AND caller_to = $4
                    )
                `,
        [start, end, req.dashboardLocation.extensions, req.dashboardLocation.ringGroup],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der angenommenen Anrufe",
      });
    }
  });

  // Verpasste Anrufe
  router.get("/:location/missed", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
      SELECT COUNT(DISTINCT call_id) AS missed_calls
      FROM call_reports
      WHERE call_time >= $1::date
        AND call_time < ($2::date + INTERVAL '1 day')
        AND caller_to = $3
        AND status = 'Unanswered'
    `,
        [start, end, req.dashboardLocation.ringGroup],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der verpassten Anrufe",
      });
    }
  });

  // An Callcenter weitergeleitet
  router.get("/:location/forwarded-callcenter", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
        SELECT COUNT(DISTINCT c.call_id) AS an_callcenter_weitergeleitet
        FROM call_reports c
        WHERE c.call_time >= $1::date
          AND c.call_time < ($2::date + INTERVAL '1 day')
          AND c.caller_to ILIKE 'Callcenter%'
          AND c.call_id IN (
        SELECT DISTINCT call_id
        FROM call_reports
        WHERE call_time >= $1::date
          AND call_time < ($2::date + INTERVAL '1 day')
          AND caller_to = $3
          AND status = 'Unanswered'
      )
  `,
        [start, end, req.dashboardLocation.ringGroup],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der Callcenter-Weiterleitungen",
      });
    }
  });

  // Vor Annahme beendet
  router.get("/:location/ended-before-answer", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
      SELECT COUNT(DISTINCT c.call_id) AS vor_annahme_beendet
      FROM call_reports c
      WHERE c.call_time >= $1::date
        AND c.call_time < ($2::date + INTERVAL '1 day')

        AND c.call_id IN (
          SELECT DISTINCT call_id
          FROM call_reports
          WHERE call_time >= $1::date
            AND call_time < ($2::date + INTERVAL '1 day')
            AND caller_to = $3
        )

        AND (
          c.call_activity_details ILIKE '%Ended by Deutsche Telekom%'
          OR c.call_activity_details ILIKE '%Ended by anonymous%'
        )

        AND c.call_id NOT IN (
          SELECT DISTINCT call_id
          FROM call_reports
          WHERE call_time >= $1::date
            AND call_time < ($2::date + INTERVAL '1 day')
            AND status = 'Answered'
            AND caller_to = ANY($4::text[])
        )
    `,
        [
          start,
          end,
          req.dashboardLocation.ringGroup,
          [...req.dashboardLocation.extensions, ...callcenterExtensions],
        ],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der vor Annahme beendeten Anrufe",
      });
    }
  });

  // Ausgehende Anrufe
  router.get("/:location/outbound", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
      SELECT COUNT(DISTINCT call_id) AS ausgehende_anrufe
      FROM call_reports
      WHERE call_time >= $1::date
        AND call_time < ($2::date + INTERVAL '1 day')
        AND direction = 'Outbound'
        AND caller_from = ANY($3::text[])
    `,
        [start, end, req.dashboardLocation.extensions],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der ausgehenden Anrufe",
      });
    }
  });

  // Durchschnittliche Gesprächsdauer
  router.get("/:location/average-talk-time", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
      SELECT
        TO_CHAR(AVG(c.talking), 'MI:SS') || ' min'
          AS durchschnittliche_gespraechsdauer
      FROM call_reports c
      WHERE c.call_time >= $1::date
        AND c.call_time < ($2::date + INTERVAL '1 day')
        AND c.status = 'Answered'
        AND c.caller_to = ANY($3::text[])
        AND c.call_id IN (
          SELECT DISTINCT call_id
          FROM call_reports
          WHERE call_time >= $1::date
            AND call_time < ($2::date + INTERVAL '1 day')
            AND caller_to = $4
        )
    `,
        [start, end, req.dashboardLocation.extensions, req.dashboardLocation.ringGroup],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der durchschnittlichen Gesprächsdauer",
      });
    }
  });

  // Durchschnittliche Klingeldauer
  router.get("/:location/average-ring-time", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
      SELECT
        TO_CHAR(
            AVG(c.ringing) + INTERVAL '0.005 seconds',
            'SS'
      )
      || '.'
      || LEFT(
          TO_ChAR(
              AVG(c.ringing) + INTERVAL '0.005 seconds',
              'MS'
              ),
              2
         ) || ' s' AS durchschnittliche_klingeldauer
      FROM call_reports c
      WHERE c.call_time >= $1::date
        AND c.call_time < ($2::date + INTERVAL '1 day')
        AND c.status = 'Answered'
        AND c.caller_to = ANY($3::text[])
        AND c.call_id IN (
          SELECT DISTINCT call_id
          FROM call_reports
          WHERE call_time >= $1::date
            AND call_time < ($2::date + INTERVAL '1 day')
            AND caller_to = $4
        )
    `,
        [start, end, req.dashboardLocation.extensions, req.dashboardLocation.ringGroup],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der durchschnittlichen Klingeldauer",
      });
    }
  });

  // Gesamtanrufe pro Tag
  router.get("/:location/daily-total", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
      SELECT
        days.date,
        COUNT(DISTINCT c.call_id) AS total_calls
      FROM generate_series(
        $1::date,
        $2::date,
        INTERVAL '1 day'
      ) AS days(date)

      LEFT JOIN call_reports c
        ON c.call_time >= days.date
        AND c.call_time < days.date + INTERVAL '1 day'
        AND c.caller_to = $3

      GROUP BY days.date
      ORDER BY days.date
      `,
        [start, end, req.dashboardLocation.ringGroup],
      );

      res.json(result.rows);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der täglichen Gesamtanrufe",
      });
    }
  });

  // Nicht angenommene Anrufe pro Tag
  router.get("/:location/missed-calls-detail", async (req, res) => {
  try {
    const { start, end } = req.query;

    if (!start || !end) {
      return res.status(400).json({
        error: "Start- und Enddatum sind erforderlich",
      });
    }

    const result = await pool.query(
      `
      WITH days AS (
        SELECT generate_series(
          $1::date,
          $2::date,
          INTERVAL '1 day'
        )::date AS date
      ),

      -- Alle Anrufe der Rufgruppe im gewählten Zeitraum
      rg_calls AS (
        SELECT
          call_time::date AS date,
          call_id,

          -- Prüfen, ob die Call-ID an der Rufgruppe
          -- den Status Unanswered hatte
          BOOL_OR(status = 'Unanswered') AS is_missed

        FROM call_reports
        WHERE call_time >= $1::date
          AND call_time < $2::date + INTERVAL '1 day'
          AND caller_to = $3

        GROUP BY
          call_time::date,
          call_id
      ),

      -- Alle Weiterleitungen zum Callcenter
      callcenter_calls AS (
        SELECT DISTINCT
          call_time::date AS date,
          call_id

        FROM call_reports
        WHERE call_time >= $1::date
          AND call_time < $2::date + INTERVAL '1 day'
          AND caller_to ILIKE 'Callcenter%'
      ),

      -- Ergebnisse pro Tag zusammenfassen
      daily_values AS (
        SELECT
          rg.date,

          COUNT(*) AS total_calls,

          COUNT(*) FILTER (
            WHERE rg.is_missed
          ) AS missed_calls,

          COUNT(*) FILTER (
            WHERE rg.is_missed
              AND cc.call_id IS NOT NULL
          ) AS forwarded_calls

        FROM rg_calls rg

        LEFT JOIN callcenter_calls cc
          ON cc.call_id = rg.call_id
          AND cc.date = rg.date

        GROUP BY rg.date
      )

      -- Auch Tage ohne Anrufe zurückgeben
      SELECT
        days.date,
        COALESCE(daily_values.total_calls, 0) AS total_calls,
        COALESCE(daily_values.missed_calls, 0) AS missed_calls,
        COALESCE(daily_values.forwarded_calls, 0) AS forwarded_calls

      FROM days

      LEFT JOIN daily_values
        ON daily_values.date = days.date

      ORDER BY days.date
      `,
      [start, end, req.dashboardLocation.ringGroup],
    );

    res.json(result.rows);
  } catch (error) {
    console.error(
      "API-Fehler bei nicht angenommenen Anrufen pro Tag:",
      error,
    );

    res.status(500).json({
      error: "Fehler beim Abrufen der täglichen Anrufe",
    });
  }
});

  // Angenommene Anrufe nach Uhrzeit

  router.get("/:location/inbound-by-hour", async (req, res) => {
  try {
    const { start, end } = req.query;

    if (!start || !end) {
      return res.status(400).json({
        error: "Start- und Enddatum sind erforderlich",
      });
    }

    const result = await pool.query(
      `
      SELECT
        hours.hour,
        COUNT(DISTINCT c.call_id) AS total_calls
      FROM generate_series(6, 17) AS hours(hour)

      LEFT JOIN call_reports c
        ON EXTRACT(HOUR FROM c.call_time) = hours.hour
        AND c.call_time >= $1::date
        AND c.call_time < $2::date + INTERVAL '1 day'
        AND c.caller_to = ANY($3::text[])
        AND c.status = 'Answered'
        AND c.call_id IN (
          SELECT DISTINCT call_id
          FROM call_reports
          WHERE call_time >= $1::date
            AND call_time < $2::date + INTERVAL '1 day'
            AND caller_to = $4
        )

      GROUP BY hours.hour
      ORDER BY hours.hour;
      `,
      [start, end, req.dashboardLocation.extensions, req.dashboardLocation.ringGroup],
    );

    res.json(result.rows);
  } catch (error) {
    console.error(
      "API-Fehler beim Abrufen der Anrufe pro Stunde:",
      error,
    );

    res.status(500).json({
      error: "Fehler beim Abrufen der Anrufe pro Stunde",
    });
  }
});

// Anrufaufkommen, Nichtannahmequote & Outbound Calls nach Uhrzeit

router.get("/:location/calls-by-hour", async (req, res) => {
  try {
    const { start, end } = req.query;

    const result = await pool.query(
      `
      WITH hours AS (
        SELECT generate_series(6,17) AS hour
      )

      SELECT
        h.hour,

        COUNT(DISTINCT CASE
          WHEN c.caller_to = $3
          THEN c.call_id
        END) AS total_calls,

        COUNT(DISTINCT CASE
          WHEN c.caller_to = ANY($4::text[])
           AND c.status = 'Answered'
          THEN c.call_id
        END) AS answered_calls,

        COUNT(DISTINCT CASE
          WHEN c.direction = 'Outbound'
           AND c.caller_from = ANY($4::text[])
          THEN c.call_id
        END) AS outbound_calls

      FROM hours h

      LEFT JOIN call_reports c
        ON EXTRACT(HOUR FROM c.call_time) = h.hour
       AND c.call_time >= $1::date
       AND c.call_time < ($2::date + INTERVAL '1 day')

      GROUP BY h.hour
      ORDER BY h.hour
      `,
      [start, end, req.dashboardLocation.ringGroup, req.dashboardLocation.extensions],
    );

    res.json(result.rows);
  } catch (error) {
    console.error("API-Fehler:", error);

    res.status(500).json({
      error: "Fehler beim Abrufen der Stundenwerte",
    });
  }
});

  return router;
};
