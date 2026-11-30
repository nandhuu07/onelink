require("dotenv").config();

const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);

const express = require("express");
const app = express();
const PORT = 3000;
const db = require("./database/db");
const apiRoutes = require("./routes/api");

app.use(express.json());
app.use(express.static("public"));
app.get("/:username", (req, res) => {
    res.sendFile(__dirname + "/public/profile.html");
});

app.use(session({
    store: new SQLiteStore({
        db: "sessions.db",
        dir: "./database"
    }),

    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: 1000 * 60 * 60 * 24
    }
}));

app.use("/api", apiRoutes);

app.listen(PORT, () => {
    console.log(`OneLink server running at http://localhost:${PORT}`);
});