const express = require("express");

const app = express();
const PORT = 3000;

/*
app.get("/", (req, res) => {
    res.send("3CX Dashboard Server läuft!");
});
*/

// Dateien aus dem public-Ordner bereitstellen
app.use(express.static("public"));

app.listen(PORT, () => {
    console.log(`Server läuft auf Port ${PORT}`);
});