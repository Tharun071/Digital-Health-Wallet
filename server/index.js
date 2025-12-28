// ===== Digital Health Wallet - Single File Backend =====

const express = require("express");
const cors = require("cors");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(express.json());

// ---------- DATABASE ----------
const db = new sqlite3.Database("health_wallet.db");

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT,
    report_type TEXT,
    report_date TEXT,
    vitals TEXT,
    user_id INTEGER
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS vitals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vital_type TEXT,
    value TEXT,
    date TEXT,
    user_id INTEGER
  )`);
});

// ---------- AUTH ----------
const SECRET = "SECRET_KEY";

function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
}

// ---------- REGISTER ----------
app.post("/register", async (req, res) => {
  const { email, password } = req.body;
  const hash = await bcrypt.hash(password, 10);

  db.run(
    "INSERT INTO users (email, password) VALUES (?, ?)",
    [email, hash],
    err => {
      if (err) return res.status(400).json({ message: "User exists" });
      res.json({ message: "User registered" });
    }
  );
});

// ---------- LOGIN ----------
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  db.get("SELECT * FROM users WHERE email=?", [email], async (err, user) => {
    if (!user) return res.status(404).json({ message: "User not found" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: "Wrong password" });

    const token = jwt.sign({ id: user.id }, SECRET);
    res.json({ token });
  });
});

// ---------- FILE UPLOAD ----------
if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");

const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) =>
    cb(null, Date.now() + "-" + file.originalname)
});

const upload = multer({ storage });

app.post("/upload", auth, upload.single("report"), (req, res) => {
  const { report_type, report_date, vitals } = req.body;

  db.run(
    `INSERT INTO reports (filename, report_type, report_date, vitals, user_id)
     VALUES (?, ?, ?, ?, ?)`,
    [req.file.filename, report_type, report_date, vitals, req.user.id],
    () => res.json({ message: "Report uploaded" })
  );
});

// ---------- GET REPORTS ----------
app.get("/reports", auth, (req, res) => {
  db.all(
    "SELECT * FROM reports WHERE user_id=?",
    [req.user.id],
    (err, rows) => res.json(rows)
  );
});

// ---------- VITALS ----------
app.post("/vitals", auth, (req, res) => {
  const { vital_type, value, date } = req.body;

  db.run(
    "INSERT INTO vitals (vital_type, value, date, user_id) VALUES (?, ?, ?, ?)",
    [vital_type, value, date, req.user.id],
    () => res.json({ message: "Vital saved" })
  );
});

app.get("/vitals", auth, (req, res) => {
  db.all(
    "SELECT * FROM vitals WHERE user_id=?",
    [req.user.id],
    (err, rows) => res.json(rows)
  );
});

// ---------- TEST ----------
app.get("/", (req, res) => {
  res.json({ status: "Backend running" });
});

// ---------- START ----------
app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});
