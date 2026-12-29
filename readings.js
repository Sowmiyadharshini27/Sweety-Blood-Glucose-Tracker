
    
const express = require("express");
const pool = require("../db");
const jwt = require("jsonwebtoken");

const router = express.Router();

// Verify Login Token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Login required" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

// Add Reading
router.post("/", verifyToken, async (req, res) => {
  try {
    const { reading_date, slot, glucose_level } = req.body;

    if (!reading_date || !slot || glucose_level === undefined) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!Number.isInteger(Number(glucose_level)) ||
        Number(glucose_level) < 40 ||
        Number(glucose_level) > 600) {
      return res.status(400).json({ message: "Glucose level must be between 40 and 600" });
    }

    const result = await pool.query(
      `INSERT INTO readings
       (user_id, reading_date, slot, glucose_level)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.userId, reading_date, slot, glucose_level]
    );

    res.status(201).json({
      message: "Reading saved successfully",
      reading: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to save reading" });
  }
});

// Get Readings
router.get("/", verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM readings WHERE user_id = $1 ORDER BY reading_date DESC",
      [req.userId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to get readings" });
  }
});

// Update Reading
router.put("/:id", verifyToken, async (req, res) => {
  try {
    const { reading_date, slot, glucose_level } = req.body;

    if (!reading_date || !slot || glucose_level === undefined) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!Number.isInteger(Number(glucose_level)) ||
        Number(glucose_level) < 40 ||
        Number(glucose_level) > 600) {
      return res.status(400).json({ message: "Glucose level must be between 40 and 600" });
    }

    const result = await pool.query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, glucose_level = $3
       WHERE id = $4 AND user_id = $5
       RETURNING *`,
      [reading_date, slot, glucose_level, req.params.id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Reading not found" });
    }

    res.json({
      message: "Reading updated successfully",
      reading: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update reading" });
  }
});

// Delete Reading
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING *",
      [req.params.id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Reading not found" });
    }

    res.json({ message: "Reading deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete reading" });
  }
});

module.exports = router;
