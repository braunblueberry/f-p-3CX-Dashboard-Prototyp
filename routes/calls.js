const express = require("express");

module.exports = (pool) => {
  const router = express.Router();

  // =====================================================
  // KONFIGURATION
  // =====================================================
  const locations = {
    augsburg: {
      ringGroup: "Rufgruppe Augsburg (2600)",
      extensions: ["AUG, Anmeldung 1 (2610)", "AUG, Anmeldung 2 (2611)"],
    },
    "bad-groenenbach": {
      ringGroup: "Rufgruppe Bad Grönenbach (2000)",
      extensions: ["BG, Anmeldung 1 (2010)", "BG, Anmeldung 2 (2011)"],
    },
    diagnostik: {
      ringGroup: "Rufgruppe Diagnostik (1088)",
      extensions: [
        "Lutz, Fabian (1080)",
        "Starz, Carolin (1083)",
        "Kempten, Diagnostik (1082)",
      ],
    },
    dietmannsried: {
      ringGroup: "Rufgruppe Dietmannsried (2400)",
      extensions: ["DI, Anmeldung 2 (2411)", "DI, Anmeldung 1 (2410)"],
    },
    "ergo-68": {
      ringGroup: "Ergo-68 (1068)",
      extensions: [
        "Ergo, Anmeldung-1 (1066)",
        "Ergo, Anmeldung-2 (1067)",
        "Ergo, Anmeldung-3 (1062)",
        "Ergo, Backoffice (1069)",
      ],
    },
    "fitness-50": {
      ringGroup: "Fitness-50 (Ziffer 2) (1050)",
      extensions: ["FIT-Theke-1 (1051)", "FIT-Theke-2 (1052)"],
    },
    "f+p al fitness": {
      ringGroup: "f+p AL Fitness (8000)",
      extensions: [
        "Vislei, Cassio (1054)",
        "Neumann, Lukas (1056)",
        "Jänisch, Carl (1058)",
        "Werbel, Annika (1057)",
        "Michel, Marvin (2850)",
      ],
    },
    "immenstadt 1": {
      ringGroup: "Rufgruppe Immenstadt 1 (2200)",
      extensions: ["IMM-1, Anmeldung 1 (2210)", "IMM-1, Anmeldung 2 (2211)"],
    },
    "immenstadt 2": {
      ringGroup: "Rufgruppe Immenstadt 2 (2700)",
      extensions: ["IMM-2, Anmeldung 1 (2710)", "IMM-2, Anmeldung 2 (2711)"],
    },
    "ke-bucher hang": {
      ringGroup: "zentrale Gruppe KE- Bucher Hang (1110)",
      extensions: ["Bruckner, Pia (1172)"],
    },
    "ke-reha planung": {
      ringGroup: "Rufruppe KE-Reha Planung (1033)",
      extensions: [
        "Zentner, Melany (1041)",
        "Diethelm, Saskia (1042)",
        "Bentele, Stephanie (1044)",
        "Halm, Angelina (1049)",
        "Specht, Nicole (1070)",
        "Kleß, Louisa (1071)",
        "Heininger, Nadine (1043)",
      ],
    },
    legau: {
      ringGroup: "Rufgruppe Legau (2500)",
      extensions: ["LE, Anmeldung 1 (2510)", "LE, Anmeldung 2 (2511)"],
    },
    memmingen: {
      ringGroup: "Rufgruppe Memmingen (2100)",
      extensions: ["MM, Anmeldung 1 (2110)", "MM, Anmeldung 2 (2111)"],
    },
    "mm-reha anmeldung": {
      ringGroup: "Rufgruppe MM-Reha Anmeldung (2900)",
      extensions: [
        "MM-Reha, Anmeldung Sabine (2901)",
        "MM-Reha, Anmeldung Finster (2906)",
        "MM-Reha, Anmeldung Kathrin (2902)",
        "MM-Reha, Anmeldung Anne (2907)",
        "MM-Reha, Anmeldung Kerstin (2908)",
      ],
    },
    "mm-reha planung": {
      ringGroup: "Rufgruppe MM-Reha Planung (2920)",
      extensions: ["Weiß, Melanie (2921)", "Derks, Yvonne (2922)"],
    },
    münchen: {
      ringGroup: "Rufgruppe München (2300)",
      extensions: ["MTU-München, Anmeldung 1 (2310)"],
    },
    "physio-10": {
      ringGroup: "Physio-10 (Ziffer 1)",
      extensions: [
        "Physio, Anmeldung-1 (1011)",
        "Physio, Anmeldung-2 (1012)",
        "Physio, Anmeldung-3 (1009)",
      ],
    },
    "reha-30": {
      ringGroup: "Reha-30 (Ziffer 3) (1030)",
      extensions: ["Reha, Anmeldung-1 (1034)", "Reha, Anmeldung-2 (1035)"],
    },
    sportpark: {
      ringGroup: "Rufgruppe-Sportpark (2800)",
      extensions: ["Sportpark, Theke-1 (2810)", "Sportpark, Theke-2 (2811)"],
    },
    vertrieb: {
      ringGroup: "Rufgruppe Vertrieb (1139)",
      extensions: [
        "Hartmann, Markus (1137)",
        "Schnitzler, Martin (1138)",
        "Fritsch, Manuela (1136)",
        "Dorn, Michael (1135)",
      ],
    },
    weitnau: {
      ringGroup: "Rufgruppe Weitnau",
      extensions: [
        "Anmeldung 1, Weitnau (3010)",
        "Anmeldung 2, Weitnau (3011)",
      ],
    },
  };

  const callcenterExtensions = [
    "Agent 1, Callcenter (5101)",
    "Agent 2, Callcenter (5102)",
    "Agent 3, Callcenter (5103)",
  ];

  const MAX_RANGE_DAYS = 366;

  // =====================================================
  // HILFSFUNKTIONEN
  // =====================================================

  // Prüft "YYYY-MM-DD" inkl. echtem Kalenderdatum (kein 2026-02-31)
  function parseIsoDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return null;
    }
    const [y, m, d] = value.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));

    const valid =
      date.getUTCFullYear() === y &&
      date.getUTCMonth() === m - 1 &&
      date.getUTCDate() === d;

    return valid ? date : null;
  }

  // Standort auflösen
  router.param("location", (req, res, next, location) => {
    const config = Object.hasOwn(locations, location)
      ? locations[location]
      : null;

    if (!config) {
      return res.status(404).json({ error: "Unbekannter Standort" });
    }

    req.dashboardLocation = config;
    next();
  });

  // Start/Ende prüfen (Format, Reihenfolge, maximale Länge)
  function validateRange(req, res, next) {
    const start = parseIsoDate(req.query.start);
    const end = parseIsoDate(req.query.end);

    if (!start || !end) {
      return res.status(400).json({
        error: "start und end sind erforderlich (Format YYYY-MM-DD)",
      });
    }

    if (start > end) {
      return res.status(400).json({
        error: "start darf nicht nach end liegen",
      });
    }

    const days = (end - start) / 86400000 + 1;
    if (days > MAX_RANGE_DAYS) {
      return res.status(400).json({
        error: `Zeitraum darf höchstens ${MAX_RANGE_DAYS} Tage umfassen`,
      });
    }

    next();
  }

  // Einheitliche Endpunkt-Definition: Validierung + try/catch an einer Stelle.
  // handler(start, end, location) liefert die JSON-Antwort.
  function endpoint(path, errorMessage, handler) {
    router.get(`/:location/${path}`, validateRange, async (req, res) => {
      try {
        const { start, end } = req.query;
        res.json(await handler(start, end, req.dashboardLocation));
      } catch (error) {
        console.error(`API-Fehler (${path}):`, error);
        res.status(500).json({ error: errorMessage });
      }
    });
  }

  // =====================================================
  // SQL-BAUSTEINE
  // Parameter-Konvention:
  //   $1 = Start, $2 = Ende, $3 = Rufgruppe, $4 = Extensions
  // =====================================================

  // Zeitraumfilter (optional mit Tabellen-Alias)
  const range = (alias = "") => {
    const p = alias ? `${alias}.` : "";
    return `${p}call_time >= $1::date
        AND ${p}call_time < ($2::date + INTERVAL '1 day')`;
  };

  // Alle Call-IDs, die die Rufgruppe erreicht haben
  const ringGroupCalls = `
    rg AS (
      SELECT DISTINCT call_id
      FROM call_reports
      WHERE ${range()}
        AND caller_to = $3
    )`;

  // =====================================================
  // KPI-ENDPUNKTE
  // =====================================================

  // Gesamtanrufe
  endpoint(
    "monthlytotal",
    "Fehler beim Abrufen der Gesamtanrufe",
    async (start, end, loc) => {
      const result = await pool.query(
        `
        SELECT COUNT(DISTINCT call_id) AS total_calls
        FROM call_reports
        WHERE ${range()}
          AND caller_to = $3
        `,
        [start, end, loc.ringGroup],
      );
      return result.rows[0];
    },
  );

  // Angenommene Anrufe
  endpoint(
    "answered",
    "Fehler beim Abrufen der angenommenen Anrufe",
    async (start, end, loc) => {
      const result = await pool.query(
        `
        WITH ${ringGroupCalls}
        SELECT COUNT(DISTINCT c.call_id) AS answered_calls
        FROM call_reports c
        JOIN rg ON rg.call_id = c.call_id
        WHERE ${range("c")}
          AND c.status = 'Answered'
          AND c.caller_to = ANY($4::text[])
        `,
        [start, end, loc.ringGroup, loc.extensions],
      );
      return result.rows[0];
    },
  );

  // Verpasste Anrufe
  endpoint(
    "missed",
    "Fehler beim Abrufen der verpassten Anrufe",
    async (start, end, loc) => {
      const result = await pool.query(
        `
        SELECT COUNT(DISTINCT call_id) AS missed_calls
        FROM call_reports
        WHERE ${range()}
          AND caller_to = $3
          AND status = 'Unanswered'
        `,
        [start, end, loc.ringGroup],
      );
      return result.rows[0];
    },
  );

  // An Callcenter weitergeleitet
  endpoint(
    "forwarded-callcenter",
    "Fehler beim Abrufen der Callcenter-Weiterleitungen",
    async (start, end, loc) => {
      const result = await pool.query(
        `
        WITH missed_rg AS (
          SELECT DISTINCT call_id
          FROM call_reports
          WHERE ${range()}
            AND caller_to = $3
            AND status = 'Unanswered'
        )
        SELECT COUNT(DISTINCT c.call_id) AS an_callcenter_weitergeleitet
        FROM call_reports c
        JOIN missed_rg m ON m.call_id = c.call_id
        WHERE ${range("c")}
          AND c.caller_to ILIKE 'Callcenter%'
        `,
        [start, end, loc.ringGroup],
      );
      return result.rows[0];
    },
  );

  // Vor Annahme beendet
  endpoint(
    "ended-before-answer",
    "Fehler beim Abrufen der vor Annahme beendeten Anrufe",
    async (start, end, loc) => {
      const result = await pool.query(
        `
        WITH ${ringGroupCalls}
        SELECT COUNT(DISTINCT c.call_id) AS vor_annahme_beendet
        FROM call_reports c
        JOIN rg ON rg.call_id = c.call_id
        WHERE ${range("c")}
          AND (
            c.call_activity_details ILIKE '%Ended by Deutsche Telekom%'
            OR c.call_activity_details ILIKE '%Ended by anonymous%'
          )
          AND NOT EXISTS (
            SELECT 1
            FROM call_reports a
            WHERE a.call_id = c.call_id
              AND ${range("a")}
              AND a.status = 'Answered'
              AND a.caller_to = ANY($4::text[])
          )
        `,
        [
          start,
          end,
          loc.ringGroup,
          // Bewusst inkl. Callcenter-Agents: dort angenommene Anrufe
          // gelten nicht als "vor Annahme beendet".
          [...loc.extensions, ...callcenterExtensions],
        ],
      );
      return result.rows[0];
    },
  );

  // Ausgehende Anrufe
  // (nur Standort-Extensions, Callcenter-Agents zählen hier bewusst nicht)
  endpoint(
    "outbound",
    "Fehler beim Abrufen der ausgehenden Anrufe",
    async (start, end, loc) => {
      const result = await pool.query(
        `
        SELECT COUNT(DISTINCT call_id) AS ausgehende_anrufe
        FROM call_reports
        WHERE ${range()}
          AND direction = 'Outbound'
          AND caller_from = ANY($3::text[])
        `,
        [start, end, loc.extensions],
      );
      return result.rows[0];
    },
  );

  // Durchschnittliche Gesprächsdauer
  endpoint(
    "average-talk-time",
    "Fehler beim Abrufen der durchschnittlichen Gesprächsdauer",
    async (start, end, loc) => {
      const result = await pool.query(
        `
        WITH ${ringGroupCalls}
        SELECT
          TO_CHAR(AVG(c.talking), 'MI:SS') || ' min'
            AS durchschnittliche_gespraechsdauer
        FROM call_reports c
        JOIN rg ON rg.call_id = c.call_id
        WHERE ${range("c")}
          AND c.status = 'Answered'
          AND c.caller_to = ANY($4::text[])
        `,
        [start, end, loc.ringGroup, loc.extensions],
      );
      return result.rows[0];
    },
  );

  // Durchschnittliche Klingeldauer (Sekunden mit 2 Nachkommastellen)
  endpoint(
    "average-ring-time",
    "Fehler beim Abrufen der durchschnittlichen Klingeldauer",
    async (start, end, loc) => {
      const result = await pool.query(
        `
        WITH ${ringGroupCalls}
        SELECT
          ROUND(EXTRACT(EPOCH FROM AVG(c.ringing))::numeric, 2) || ' s'
            AS durchschnittliche_klingeldauer
        FROM call_reports c
        JOIN rg ON rg.call_id = c.call_id
        WHERE ${range("c")}
          AND c.status = 'Answered'
          AND c.caller_to = ANY($4::text[])
        `,
        [start, end, loc.ringGroup, loc.extensions],
      );
      return result.rows[0];
    },
  );

  // =====================================================
  // DIAGRAMM-ENDPUNKTE
  // Datumswerte werden als reiner String "YYYY-MM-DD" geliefert,
  // damit keine Zeitzonen-Verschiebung im Frontend entsteht.
  // =====================================================

  // Gesamtanrufe pro Tag
  endpoint(
    "daily-total",
    "Fehler beim Abrufen der täglichen Gesamtanrufe",
    async (start, end, loc) => {
      const result = await pool.query(
        `
        SELECT
          TO_CHAR(days.date, 'YYYY-MM-DD') AS date,
          COUNT(DISTINCT c.call_id) AS total_calls
        FROM generate_series($1::date, $2::date, INTERVAL '1 day')
             AS days(date)
        LEFT JOIN call_reports c
          ON c.call_time >= days.date::date
         AND c.call_time <  days.date::date + INTERVAL '1 day'
         AND c.caller_to = $3
        GROUP BY days.date
        ORDER BY days.date
        `,
        [start, end, loc.ringGroup],
      );
      return result.rows;
    },
  );

  // Nicht angenommene Anrufe pro Tag
  endpoint(
    "missed-calls-detail",
    "Fehler beim Abrufen der täglichen Anrufe",
    async (start, end, loc) => {
      const result = await pool.query(
        `
        WITH days AS (
          SELECT generate_series($1::date, $2::date, INTERVAL '1 day')::date
            AS date
        ),

        -- Alle Anrufe der Rufgruppe; verpasst, wenn irgendeine Zeile
        -- an der Rufgruppe den Status Unanswered hat
        rg_calls AS (
          SELECT
            call_time::date AS date,
            call_id,
            BOOL_OR(status = 'Unanswered') AS is_missed
          FROM call_reports
          WHERE ${range()}
            AND caller_to = $3
          GROUP BY call_time::date, call_id
        ),

        -- Weiterleitungen zum Callcenter
        callcenter_calls AS (
          SELECT DISTINCT call_time::date AS date, call_id
          FROM call_reports
          WHERE ${range()}
            AND caller_to ILIKE 'Callcenter%'
        ),

        daily_values AS (
          SELECT
            rg.date,
            COUNT(*) AS total_calls,
            COUNT(*) FILTER (WHERE rg.is_missed) AS missed_calls,
            COUNT(*) FILTER (
              WHERE rg.is_missed AND cc.call_id IS NOT NULL
            ) AS forwarded_calls
          FROM rg_calls rg
          LEFT JOIN callcenter_calls cc
            ON cc.call_id = rg.call_id
           AND cc.date = rg.date
          GROUP BY rg.date
        )

        SELECT
          TO_CHAR(days.date, 'YYYY-MM-DD') AS date,
          COALESCE(dv.total_calls, 0)     AS total_calls,
          COALESCE(dv.missed_calls, 0)    AS missed_calls,
          COALESCE(dv.forwarded_calls, 0) AS forwarded_calls
        FROM days
        LEFT JOIN daily_values dv ON dv.date = days.date
        ORDER BY days.date
        `,
        [start, end, loc.ringGroup],
      );
      return result.rows;
    },
  );

  // Angenommene und verpasste Anrufe nach Uhrzeit
  endpoint(
    "inbound-by-hour",
    "Fehler beim Abrufen der Anrufe pro Stunde",
    async (start, end, loc) => {
      const result = await pool.query(
        `
      WITH ${ringGroupCalls},
      hourly AS (
        SELECT
          EXTRACT(HOUR FROM call_time)::int AS hour,
          call_id,
          caller_to,
          status
        FROM call_reports
        WHERE ${range()}
      )
      SELECT
        h.hour,

        -- angenommen (wie bisher)
        COUNT(DISTINCT CASE
          WHEN hr.caller_to = ANY($4::text[])
           AND hr.status = 'Answered'
           AND hr.call_id IN (SELECT call_id FROM rg)
          THEN hr.call_id
        END) AS answered_calls,

        -- verpasst (gleiche Definition wie die KPI "Verpasste Anrufe")
        COUNT(DISTINCT CASE
          WHEN hr.caller_to = $3
           AND hr.status = 'Unanswered'
          THEN hr.call_id
        END) AS missed_calls

      FROM generate_series(6, 17) AS h(hour)
      LEFT JOIN hourly hr ON hr.hour = h.hour
      GROUP BY h.hour
      ORDER BY h.hour
      `,
        [start, end, loc.ringGroup, loc.extensions],
      );
      return result.rows;
    },
  );

  // Anrufaufkommen, angenommene und ausgehende Anrufe nach Uhrzeit
  // Hinweis: "answered_calls" ist jetzt wie in "answered" und
  // "inbound-by-hour" auf Anrufe der Rufgruppe eingeschränkt,
  // damit Diagramm 3, Diagramm 4 und die KPI übereinstimmen.
  endpoint(
    "calls-by-hour",
    "Fehler beim Abrufen der Stundenwerte",
    async (start, end, loc) => {
      const result = await pool.query(
        `
        WITH ${ringGroupCalls},
        hourly AS (
          SELECT
            EXTRACT(HOUR FROM call_time)::int AS hour,
            call_id,
            caller_to,
            caller_from,
            status,
            direction
          FROM call_reports
          WHERE ${range()}
        )
        SELECT
          h.hour,

          COUNT(DISTINCT CASE
            WHEN hr.caller_to = $3
            THEN hr.call_id
          END) AS total_calls,

          COUNT(DISTINCT CASE
            WHEN hr.caller_to = ANY($4::text[])
             AND hr.status = 'Answered'
             AND hr.call_id IN (SELECT call_id FROM rg)
            THEN hr.call_id
          END) AS answered_calls,

          COUNT(DISTINCT CASE
            WHEN hr.direction = 'Outbound'
             AND hr.caller_from = ANY($4::text[])
            THEN hr.call_id
          END) AS outbound_calls

        FROM generate_series(6, 17) AS h(hour)
        LEFT JOIN hourly hr ON hr.hour = h.hour
        GROUP BY h.hour
        ORDER BY h.hour
        `,
        [start, end, loc.ringGroup, loc.extensions],
      );
      return result.rows;
    },
  );

  return router;
};
