const express = require("express");
const router = express.Router();
const db = require("../database/db");
const bcrypt = require("bcrypt");

router.get("/message", (req, res) => {
    res.json({
        message: "Welcome to OneLink API!",
        status: "success"
    });
});


router.post("/signup", async (req, res) => {
    const { email, password } = req.body;

    // Check required fields
    if (!email || !password) {
        return res.status(400).json({
            message: "Email and password are required"
        });
    }

    // Basic password length check
    if (password.length < 8) {
        return res.status(400).json({
            message: "Password must be at least 8 characters"
        });
    }

    const cleanEmail = email.trim().toLowerCase();

    try {
        // Hash the password
        const passwordHash = await bcrypt.hash(password, 10);

        // Save the new user
        const result = db.prepare(`
            INSERT INTO users (email, password_hash)
            VALUES (?, ?)
        `).run(cleanEmail, passwordHash);

        res.status(201).json({
            message: "Account created successfully!",
            userId: result.lastInsertRowid
        });

    } catch (error) {
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        res.status(500).json({
            message: "Something went wrong"
        });
    }
});
router.post("/login", async (req, res) => {
    const { email, password } = req.body;

    // Check required fields
    if (!email || !password) {
        return res.status(400).json({
            message: "Email and password are required"
        });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Find the user in the database
    const user = db.prepare(`
        SELECT user_id, email, password_hash
        FROM users
        WHERE email = ?
    `).get(cleanEmail);

    // Check whether the user exists
    if (!user) {
        return res.status(401).json({
            message: "Invalid email or password"
        });
    }

    // Compare the entered password with the saved hash
    const isMatch = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!isMatch) {
        return res.status(401).json({
            message: "Invalid email or password"
        });
    }

    // Remember the logged-in user
    req.session.userId = user.user_id;

    res.json({
        message: "Login successful"
    });
});
router.get("/me", (req, res) => {
    // Check if a user is logged in
    if (!req.session.userId) {
        return res.status(401).json({
            message: "You are not logged in"
        });
    }

    // Find the logged-in user
    const user = db.prepare(`
        SELECT user_id, email
        FROM users
        WHERE user_id = ?
    `).get(req.session.userId);

    if (!user) {
        return res.status(401).json({
            message: "User not found"
        });
    }

    res.json({
        message: "You are logged in!",
        user: user
    });
});
router.post("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                message: "Could not log out"
            });
        }

        res.clearCookie("connect.sid");

        res.json({
            message: "Logout successful"
        });
    });
});

module.exports = router;
