const express = require("express");
const pool = require("../db");

const router = express.Router();

// GET /emails?account=<email>&folder=<folder>
router.get("/", async (req, res) => {
  try {
    const { account, folder } = req.query;

    const conditions = [];
    const params = [];

    let sql = `
      SELECT
        e.sender,
        e.subject,
        e.received_at,
        e.category,
        e.folder,
        a.email AS accountEmail
      FROM emails e
      JOIN accounts a ON e.account_id = a.id
    `;

    if (account) {
      conditions.push("a.email = ?");
      params.push(account);
    }
    if (folder) {
      conditions.push("e.folder = ?");
      params.push(folder);
    }

    if (conditions.length) {
      sql += " WHERE " + conditions.join(" AND ");
    }

    sql += " ORDER BY e.received_at DESC"; 

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("Error fetching emails:", err);
    res.status(500).json({ error: "Failed to fetch emails", detail: err.message });
  }
});

module.exports = router;
