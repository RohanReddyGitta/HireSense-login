// =======================
// Hire Sense Server.js
// =======================

const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const path = require("path");
const User = require("./models/User");

const app = express();

// =======================
// MongoDB Connection (FIXED)
// =======================
mongoose.connect("mongodb://127.0.0.1:27017/hire_sense")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log("MongoDB connection error:", err));

// =======================
// Middleware
// =======================
app.use(express.urlencoded({ extended: false }));
app.set("view engine", "ejs");

app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: "hiresense_secret",
    resave: false,
    saveUninitialized: false,
  })
);

// =======================
// Auth Middleware
// =======================
function isAuthenticated(req, res, next) {
  if (req.session.userId) return next();
  res.redirect("/login");
}

// =======================
// Routes
// =======================

app.get("/", (req, res) => {
  if (!req.session.userId) return res.redirect("/login");
  res.redirect("/dashboard");
});

// ---------- Signup ----------
app.get("/signup", (req, res) => {
  res.render("signup");
});

app.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.send("Email already exists!");

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
    });

    await newUser.save();
    res.redirect("/login");

  } catch (error) {
    console.log(error);
    res.send("Error creating account!");
  }
});

// ---------- Login ----------
app.get("/login", (req, res) => {
  res.render("login");
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.send("User not found!");

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.send("Incorrect password!");

    req.session.userId = user._id;
    res.redirect("/dashboard");

  } catch (err) {
    console.log(err);
    res.send("Login error!");
  }
});

// ---------- Dashboard ----------
app.get("/dashboard", isAuthenticated, async (req, res) => {
  const user = await User.findById(req.session.userId);
  res.render("dashboard", { user });
});

// ---------- Logout ----------
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login");
});

// =======================
// Start Server
// =======================
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Hire Sense running on http://localhost:${PORT}`);
});