const express = require("express");

module.exports = (pool) => {
  const router = express.Router();

  // Gesamtanrufe Dietmannsried - Mai 2026
  router.get("/api/calls/dietmannsried/monthly", async (req, res) => {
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
      console.error("Fehler beim Abrufen der Anrufdaten:", error);

      res.status(500).json({
        error: "Fehler beim Abrufen der Anrufdaten",
      });
    }
  });

  return router;
};
