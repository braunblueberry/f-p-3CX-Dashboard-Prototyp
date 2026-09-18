const express = require("express");

module.exports = (pool) => {
  const router = express.Router();

  // Gesamtanrufe Dietmannsried - Mai 2026
  router.get("/dietmannsried/monthlytotal", async (req, res) => {
    try {
      const result = await pool.query(`
      SELECT COUNT(DISTINCT call_id) AS total_calls
      FROM call_reports
      WHERE call_time >= '2026-05-01'
        AND call_time < '2026-06-01'
        AND caller_to = 'Rufgruppe Dietmannsried (2400)'
      `);

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der Anrufdaten",
      });
    }
  });

  // Angenommene Anrufe Dietmannsried - Mai 2026
  router.get("/dietmannsried/answered", async (req, res) => {
    try {
      const result = await pool.query(`
            SELECT COUNT(DISTINCT c.call_id) AS answered_calls
            FROM call_reports c
            WHERE c.call_time >= '2026-05-01'
                AND c.call_time < '2026-06-01'
                AND c.status = 'Answered'
                AND c.caller_to = 'DI, Anmeldung 1 (2410)'
                AND c.call_id IN (
                    SELECT DISTINCT call_id
                    FROM call_reports
                    WHERE call_time >= '2026-05-01'
                        AND call_time < '2026-06-01'
                        AND caller_to = 'Rufgruppe Dietmannsried (2400)'
                    )
                `);

      res.json(result.rows[0]);
    } catch (error) {
      console.error("API-Fehler:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der angenommenen Anrufe",
      });
    }
  });

  return router;
};
