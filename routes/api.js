console.log("ONELINK API FILE LOADED");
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
router.post("/profile", (req, res) => {
    // Check if user is logged in
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please log in first"
        });
    }

    // Get profile details
    const { username, displayName, bio, profileImage } = req.body;

    // Check required fields
    if (!username || !displayName) {
        return res.status(400).json({
            message: "Username and display name are required"
        });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanDisplayName = displayName.trim();

    // Check username format
    if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
        return res.status(400).json({
            message: "Username must be 3-20 characters, using letters, numbers, or underscores"
        });
    }

    try {
        // Save profile in SQLite
        db.prepare(`
            INSERT INTO profiles
            (user_id, username, display_name, bio, profile_image)
            VALUES (?, ?, ?, ?, ?)
        `).run(
            req.session.userId,
            cleanUsername,
            cleanDisplayName,
            bio || "",
            profileImage || ""
        );

        res.status(201).json({
            message: "Profile created successfully!"
        });

    } catch (error) {
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                message: "Username is already taken or you already created a profile"
            });
        }

        console.error(error);

        res.status(500).json({
            message: "Could not create profile"
        });
    }
});

router.get("/profile", (req, res) => {
    // Check if user is logged in
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please log in first"
        });
    }

    // Get the logged-in user's profile
    const profile = db.prepare(`
        SELECT username, display_name, bio, profile_image
        FROM profiles
        WHERE user_id = ?
    `).get(req.session.userId);

    // Check if profile exists
    if (!profile) {
        return res.status(404).json({
            message: "Profile not found"
        });
    }

    res.json({
        message: "Profile found successfully!",
        profile: profile
    });
});

router.put("/profile", (req, res) => {
    // Check if user is logged in
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please log in first"
        });
    }

    const { displayName, bio, profileImage } = req.body;

    // Update the user's existing profile
    const result = db.prepare(`
        UPDATE profiles
        SET display_name = ?,
            bio = ?,
            profile_image = ?
        WHERE user_id = ?
    `).run(
        displayName,
        bio || "",
        profileImage || "",
        req.session.userId
    );

    // Check whether a profile was found
    if (result.changes === 0) {
        return res.status(404).json({
            message: "Profile not found"
        });
    }

    res.json({
        message: "Profile updated successfully!"
    });
});

router.delete("/profile", (req, res) => {
    // Check if user is logged in
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please log in first"
        });
    }

    // Delete only the logged-in user's profile
    const result = db.prepare(`
        DELETE FROM profiles
        WHERE user_id = ?
    `).run(req.session.userId);

    // Check whether a profile was deleted
    if (result.changes === 0) {
        return res.status(404).json({
            message: "Profile not found"
        });
    }

    res.json({
        message: "Profile deleted successfully!"
    });
});


router.post("/links", (req, res) => {
    // Check if user is logged in
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please log in first"
        });
    }

    const { title, url } = req.body;

    // Check required fields
    if (!title || !url) {
        return res.status(400).json({
            message: "Title and URL are required"
        });
    }

    const cleanTitle = title.trim();
    const cleanUrl = url.trim();

    // Check if the URL is valid
    let parsedUrl;

    try {
        parsedUrl = new URL(cleanUrl);
    } catch {
        return res.status(400).json({
            message: "Please enter a valid URL"
        });
    }

    // Allow only website links
    if (
        parsedUrl.protocol !== "http:" &&
        parsedUrl.protocol !== "https:"
    ) {
        return res.status(400).json({
            message: "URL must start with http:// or https://"
        });
    }

    // Count the user's existing links
    const linkCount = db.prepare(`
        SELECT COUNT(*) AS count
        FROM links
        WHERE user_id = ?
    `).get(req.session.userId).count;

    // Limit each user to 20 links
    if (linkCount >= 20) {
        return res.status(400).json({
            message: "You can add a maximum of 20 links"
        });
    }

    // Save the new link
    db.prepare(`
        INSERT INTO links (user_id, title, url, position)
        VALUES (?, ?, ?, ?)
    `).run(
        req.session.userId,
        cleanTitle,
        cleanUrl,
        linkCount
    );

    res.status(201).json({
        message: "Link added successfully!"
    });
});

router.get("/links", (req, res) => {
    // Check if user is logged in
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please log in first"
        });
    }

    // Get all links belonging to this user
    const links = db.prepare(`
        SELECT link_id, title, url, position
        FROM links
        WHERE user_id = ?
        ORDER BY position ASC
    `).all(req.session.userId);

    res.json({
        message: "Links found successfully!",
        links: links
    });
});
router.put("/links/reorder", (req, res) => {
    // Check if user is logged in
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please log in first"
        });
    }

    const { linkIds } = req.body;

    // Check that linkIds is an array
    if (!Array.isArray(linkIds)) {
        return res.status(400).json({
            message: "linkIds must be an array"
        });
    }

    // Get this user's existing link IDs
    const existingLinks = db.prepare(`
        SELECT link_id
        FROM links
        WHERE user_id = ?
    `).all(req.session.userId);

    const existingIds = existingLinks.map(link => link.link_id);

    // Check that the user sent every link exactly once
    if (
        linkIds.length !== existingIds.length ||
        new Set(linkIds).size !== linkIds.length ||
        !linkIds.every(id => existingIds.includes(id))
    ) {
        return res.status(400).json({
            message: "Please send all your link IDs in the new order"
        });
    }

    // Update the position of each link
    const updatePosition = db.prepare(`
        UPDATE links
        SET position = ?
        WHERE link_id = ? AND user_id = ?
    `);

    const updateAll = db.transaction(() => {
        linkIds.forEach((id, index) => {
            updatePosition.run(
                index,
                id,
                req.session.userId
            );
        });
    });

    updateAll();

    res.json({
        message: "Links reordered successfully!"
    });
});
router.put("/links/:id", (req, res) => {
    // Check if user is logged in
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please log in first"
        });
    }

    const { title, url } = req.body;
    const linkId = Number(req.params.id);

    // Check required details
    if (!title || !url) {
        return res.status(400).json({
            message: "Title and URL are required"
        });
    }

    // Check link ID
    if (!Number.isInteger(linkId) || linkId <= 0) {
        return res.status(400).json({
            message: "Invalid link ID"
        });
    }

    const cleanTitle = title.trim();
    const cleanUrl = url.trim();

    // Check URL format
    let parsedUrl;

    try {
        parsedUrl = new URL(cleanUrl);
    } catch {
        return res.status(400).json({
            message: "Please enter a valid URL"
        });
    }

    if (
        parsedUrl.protocol !== "http:" &&
        parsedUrl.protocol !== "https:"
    ) {
        return res.status(400).json({
            message: "URL must start with http:// or https://"
        });
    }

    // Update only this user's link
    const result = db.prepare(`
        UPDATE links
        SET title = ?, url = ?
        WHERE link_id = ? AND user_id = ?
    `).run(
        cleanTitle,
        cleanUrl,
        linkId,
        req.session.userId
    );

    if (result.changes === 0) {
        return res.status(404).json({
            message: "Link not found"
        });
    }

    res.json({
        message: "Link updated successfully!"
    });
});

router.delete("/links/:id", (req, res) => {
    // Check if user is logged in
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please log in first"
        });
    }

    const linkId = Number(req.params.id);

    // Check link ID
    if (!Number.isInteger(linkId) || linkId <= 0) {
        return res.status(400).json({
            message: "Invalid link ID"
        });
    }

    // Delete only this user's link
    const result = db.prepare(`
        DELETE FROM links
        WHERE link_id = ? AND user_id = ?
    `).run(
        linkId,
        req.session.userId
    );

    if (result.changes === 0) {
        return res.status(404).json({
            message: "Link not found"
        });
    }

    res.json({
        message: "Link deleted successfully!"
    });
});
// Get a public profile by username
router.get("/public/:username", (req, res) => {
    const username = req.params.username;

    const profile = db.prepare(`
        SELECT username, display_name, bio, profile_image
        FROM profiles
        WHERE username = ?
    `).get(username);

    if (!profile) {
        return res.status(404).json({
            message: "Profile not found"
        });
    }

    const links = db.prepare(`
        SELECT title, url, position
        FROM links
        WHERE user_id = (
            SELECT user_id
            FROM profiles
            WHERE username = ?
        )
        ORDER BY position
    `).all(username);

    res.json({
        profile,
        links
    });
});



module.exports = router;
