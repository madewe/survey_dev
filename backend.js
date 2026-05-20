const fs = require("fs/promises");
const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

const DB_HOST = process.env.DB_HOST || "localhost";
const DB_PORT = process.env.DB_PORT || 3306;
const DB_PWD = process.env.DB_PWD;
const DB_USER = process.env.DB_USER;

async function db() {
  return mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PWD
  });
}

app.post("/api/submit", async (req, res) => {
  const { name, email, nummer, schuhgroesse, medien, wuensche, rest } = req.body;

  try {
    const conn = await db();

    await conn.execute(`CREATE DATABASE IF NOT EXISTS surveydb`);
    await conn.query(`USE surveydb`);
    await conn.execute(`
        CREATE TABLE IF NOT EXISTS surveydata (
        id INT AUTO_INCREMENT PRIMARY KEY NOT NULL,
        name VARCHAR(25),
        email VARCHAR(30),
        nummer INT,
        schuhgroesse VARCHAR(7),
        medien VARCHAR(15),
        wuensche TEXT,
        rest TEXT,
        zeitstempel TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);    

  await conn.execute(
    `INSERT INTO surveydata (name, email, nummer, schuhgroesse, medien, wuensche, rest)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      name,
      email,
      nummer,
      schuhgroesse,
      medien,
      JSON.stringify(wuensche),
      rest
    ]
  );

 //synchronizing fallback-data //////////////////////////
 let usedFallback = false;
 let numberEntries = 0;
  try {
    const file = await fs.readFile("./fallbackdata/fallback.json", "utf8");
    const entries = JSON.parse(file);
    numberEntries = entries.length;
    if(numberEntries > 0){
        for (const entry of entries){
            await conn.execute(
                `INSERT INTO surveydata (name, email, nummer, schuhgroesse, medien, wuensche, rest, zeitstempel) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    entry.name,
                    entry.email,
                    entry.nummer,
                    entry.schuhgroesse,
                    entry.medien,
                    JSON.stringify(entry.wuensche),
                    entry.rest,
                    entry.timestamp
                ]
            );
        }

        await fs.writeFile("./fallbackdata/fallback.json", "[]");
        usedFallback = true;
    }
  } catch(error){
        console.error("Sync-Fehler:", error);
  }
  ////////////////////////////////////////////////////////////

  await conn.end();

  res.json({ 
    status: "ok",
    syncfallback: usedFallback,
    numberSynced: numberEntries
   });

  } catch (error) {
      console.error("DB-Fehler, speichere lokal:", error);
      const fallbackData = {
          name: name,
          email: email,
          nummer: nummer,
          schuhgroesse: schuhgroesse,
          medien: medien,
          wuensche: wuensche,
          rest: rest,
          timestamp: new Date().toISOString().slice(0, 19).replace("T", " ")
      };
      try {
          let data = [];
          try {
              const file = await fs.readFile("./fallbackdata/fallback.json", "utf8");
              data = JSON.parse(file);
          } catch {

          }
          data.push(fallbackData);
          await fs.writeFile("./fallbackdata/fallback.json", JSON.stringify(data, null, 2));
          return res.json({status: "ok", source: "./fallbackdata/fallback-json"});
      } catch (fileError) {
          console.error("Fehler beim Schreiben der JSON-Fallback-Datei:", fileError);
          return res.status(500).json({status: "error", message: "Daten konnten nicht geschrieben werden"});
      }
  }    
});

app.listen(3000, () => console.log("Backend läuft auf Port 3000"));