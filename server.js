const express = require("express");
const path = require("path");

const livereload = require("livereload");
const connectLivereload = require("connect-livereload");

const { Pool } = require("pg");
require("dotenv").config();

const app = express();
const PORT = 3000;

// Live Reload für automatische Browser-Aktualisierung
const liveReloadServer = livereload.createServer();

liveReloadServer.watch(path.join(__dirname, "public"));

app.use(connectLivereload());

// Verbindung zu PostgreSQL
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// Frontend aus dem public-Ordner bereitstellen
app.use(express.static(path.join(__dirname, "public")));

// API-Routen
const callsRouter = require("./routes/calls");

app.use("/api/calls", callsRouter(pool));

// Datenbankverbindung testen
pool
  .query("SELECT NOW()")
  .then((result) => {
    console.log("PostgreSQL verbunden!");
    console.log("Datenbankzeit:", result.rows[0].now);
  })
  .catch((error) => {
    console.error("PostgreSQL-Verbindung fehlgeschlagen:");
    console.error(error);
  });


// Express-Server starten
app.listen(PORT, () => {
  console.log(`Server läuft auf http://localhost:${PORT}`);
});
