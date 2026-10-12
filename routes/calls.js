const express = require("express");

module.exports = (pool) => {
  const router = express.Router();

  // Gesamtanrufe - Dietmannsried
  router.get("/dietmannsried/monthlytotal", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
      SELECT COUNT(DISTINCT call_id) AS total_calls
      FROM call_reports
      WHERE call_time >= $1::date
        AND call_time < ($2::date + INTERVAL '1 day')
        AND caller_to = 'Rufgruppe Dietmannsried (2400)'
      `,
        [start, end],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der Gesamtanrufe",
      });
    }
  });

  // Angenommene Anrufe - Dietmannsried
  router.get("/dietmannsried/answered", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
            SELECT COUNT(DISTINCT c.call_id) AS answered_calls
            FROM call_reports c
            WHERE c.call_time >= $1::date
                AND c.call_time < ($2::date + INTERVAL '1 day')
                AND c.status = 'Answered'
                AND c.caller_to = 'DI, Anmeldung 1 (2410)'
                AND c.call_id IN (
                    SELECT DISTINCT call_id
                    FROM call_reports
                    WHERE call_time >= $1::date
                        AND call_time < ($2::date + INTERVAL '1 day')
                        AND caller_to = 'Rufgruppe Dietmannsried (2400)'
                    )
                `,
        [start, end],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der angenommenen Anrufe",
      });
    }
  });

  // Verpasste Anrufe - Dietmannsried
  router.get("/dietmannsried/missed", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
      SELECT COUNT(DISTINCT call_id) AS missed_calls
      FROM call_reports
      WHERE call_time >= $1::date
        AND call_time < ($2::date + INTERVAL '1 day')
        AND caller_to = 'Rufgruppe Dietmannsried (2400)'
        AND status = 'Unanswered'
    `,
        [start, end],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der verpassten Anrufe",
      });
    }
  });

  // An Callcenter Weitergeleitet - Dietmannsried
  router.get("/dietmannsried/forwarded-callcenter", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
        SELECT COUNT(DISTINCT c.call_id) AS an_callcenter_weitergeleitet
        FROM call_reports c
        WHERE c.call_time >= $1::date
          AND c.call_time < ($2::date + INTERVAL '1 day')
          AND c.caller_to = 'Callcenter Dietmannsried (5806)'
          AND c.call_id IN (
        SELECT DISTINCT call_id
        FROM call_reports
        WHERE call_time >= $1::date
          AND call_time < ($2::date + INTERVAL '1 day')
          AND caller_to = 'Rufgruppe Dietmannsried (2400)'
          AND status = 'Unanswered'
      )
  `,
        [start, end],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der Callcenter-Weiterleitungen",
      });
    }
  });

  // Vor Annahme beendet - Dietmannsried
  router.get("/dietmannsried/ended-before-answer", async (req, res) => {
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
            AND caller_to = 'Rufgruppe Dietmannsried (2400)'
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
            AND caller_to IN (
              'DI, Anmeldung 1 (2410)',
              'Agent 1, Callcenter (5101)',
              'Agent 2, Callcenter (5102)',
              'Agent 3, Callcenter (5103)'
            )
        )
    `,
        [start, end],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der vor Annahme beendeten Anrufe",
      });
    }
  });

  // Ausgehende Anrufe - Dietmannsried
  router.get("/dietmannsried/outbound", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
      SELECT COUNT(DISTINCT call_id) AS ausgehende_anrufe
      FROM call_reports
      WHERE call_time >= $1::date
        AND call_time < ($2::date + INTERVAL '1 day')
        AND direction = 'Outbound'
        AND caller_from = 'DI, Anmeldung 1 (2410)'
    `,
        [start, end],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der ausgehenden Anrufe",
      });
    }
  });

  // Durchschnittliche Gesprächsdauer - Dietmannsried
  router.get("/dietmannsried/average-talk-time", async (req, res) => {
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
        AND c.caller_to = 'DI, Anmeldung 1 (2410)'
        AND c.call_id IN (
          SELECT DISTINCT call_id
          FROM call_reports
          WHERE call_time >= $1::date
            AND call_time < ($2::date + INTERVAL '1 day')
            AND caller_to = 'Rufgruppe Dietmannsried (2400)'
        )
    `,
        [start, end],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der durchschnittlichen Gesprächsdauer",
      });
    }
  });

  // Durchschnittliche Klingeldauer - Dietmannsried
  router.get("/dietmannsried/average-ring-time", async (req, res) => {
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
        AND c.caller_to = 'DI, Anmeldung 1 (2410)'
        AND c.call_id IN (
          SELECT DISTINCT call_id
          FROM call_reports
          WHERE call_time >= $1::date
            AND call_time < ($2::date + INTERVAL '1 day')
            AND caller_to = 'Rufgruppe Dietmannsried (2400)'
        )
    `,
        [start, end],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der durchschnittlichen Klingeldauer",
      });
    }
  });

  // Gesamtanrufe pro Tag - Dietmannsried
  router.get("/dietmannsried/daily-total", async (req, res) => {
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
        AND c.caller_to = 'Rufgruppe Dietmannsried (2400)'

      GROUP BY days.date
      ORDER BY days.date
      `,
        [start, end],
      );

      res.json(result.rows);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der täglichen Gesamtanrufe",
      });
    }
  });

  // Nicht angenommene Anrufe pro Tag - Dietmannsried
  router.get("/dietmannsried/missed-calls-detail", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
      SELECT
        days.date,

        -- Gesamtanrufe

        (
          SELECT COUNT(DISTINCT c.call_id)
          FROM call_reports c
          WHERE c.call_time >= days.date
            AND c.call_time < days.date + INTERVAL '1 day'
            AND c.caller_to = 'Rufgruppe Dietmannsried (2400)'
        ) AS total_calls,
        
        -- Verpasste Anrufe
        (
          SELECT COUNT(DISTINCT c.call_id)
          FROM call_reports c
          WHERE c.call_time >= days.date
            AND c.call_time < days.date + INTERVAL '1 day'
            AND c.caller_to = 'Rufgruppe Dietmannsried (2400)'
            AND c.status = 'Unanswered'
        ) AS missed_calls,
        
        -- An Callcenter weitergeleitet
        (
          SELECT COUNT(DISTINCT c.call_id)
          FROM call_reports c
          WHERE c.call_time >= days.date
            AND c.call_time < days.date + INTERVAL '1 day'
            AND c.caller_to = 'Callcenter Dietmannsried (5806)'

            AND c.call_id IN (
              SELECT DISTINCT r.call_id
              FROM call_reports r
              WHERE r.call_time >= days.date
                AND r.call_time < days.date + INTERVAL '1 day'
                AND r.caller_to = 'Rufgruppe Dietmannsried (2400)'
                AND r.status = 'Unanswered'
            )
        ) AS forwarded_calls

      FROM generate_series(
        $1::date,
        $2::date,
        INTERVAL '1 day'
      ) AS days(date)

      ORDER BY days.date
      `,
        [start, end],
      );

      res.json(result.rows);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json ({
        error: "Fehler beim Abrufen der täglichen Anrufe",
      });
    }
  });

  // Angenommene Anrufe nach Uhrzeit

    router.get("/dietmannsried/answered-calls", async (req, res) => {
    try {
      const { start, end } = req.query;

      const result = await pool.query(
        `
      SELECT
        days.date,
        COUNT(DISTINCT c.call_id) AS answered_calls
      FROM generate_series(
        $1::hour,
        $2::hour,
        INTERVAL '1 day'
      ) AS days(date)

      LEFT JOIN call_reports c
        ON c.call_time >= days.date
        AND c.call_time < days.date + INTERVAL '1 day'
        AND c.caller_to = 'Rufgruppe Dietmannsried (2400)'

      GROUP BY days.date
      ORDER BY days.date
      `,
        [start, end],
      );

      res.json(result.rows);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der täglichen Gesamtanrufe",
      });
    }
  });

  return router;
};
