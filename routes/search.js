const express = require("express");
const pool = require("../db");
const es = require("../esClient");

const router = express.Router();

router.post("/", async (req, res) => {
  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ error: "Search text is required" });
  }

  try {
    // Search in Elasticsearch by body text
    const result = await es.search({
      index: "emails",
      size: 50, // adjust as needed
      query: {
        bool: {
          must: [{ match: { body: text } }],
        },
      },
    });

    // Extract identifiers (accountId + folder + uid)
    const hits = result.hits.hits.map(hit => ({
      accountId: hit._source.accountId,
      folder: hit._source.folder,
      uid: hit._source.uid,
    }));

    if (hits.length === 0) {
      return res.json([]);
    }

    // Build SQL query to fetch full details
    const conditions = hits.map(() => "(e.account_id = ? AND e.folder = ? AND e.uid = ?)").join(" OR ");
    const params = hits.flatMap(h => [h.accountId, h.folder, h.uid]);

    const [rows] = await pool.query(
      `
      SELECT 
        e.uid, e.folder, e.sender, e.subject, e.received_at, e.category,
        a.email AS accountEmail
      FROM emails e
      JOIN accounts a ON e.account_id = a.id
      WHERE ${conditions}
      ORDER BY e.received_at DESC
      `,
      params
    );

    res.json(rows);
  } catch (err) {
    console.error("Error searching:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
