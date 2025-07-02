const express = require("express");
const app = express();
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const PORT = 3000;
const USERS_FILE = "./users.json";

// Middleware
app.use(express.static("public"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create users.json if not exist
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, "[]");

// Category folders setup
const categories = ["travel", "food", "entertainment", "memories"];
categories.forEach((category) => {
  const dir = `./public/images/${category}`;
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const cat = req.body.category;
    cb(null, `./public/images/${cat}`);
  },
  filename: (req, file, cb) => {
    const name = Date.now() + "-" + file.originalname;
    cb(null, name);
  },
});
const upload = multer({ storage });

// Serve Pages
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
app.get("/home.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "home.html"));
});
app.get("/upload.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "upload.html"));
});

// Upload image
app.post("/upload", upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).send("Upload failed");
  res.send("Upload successful!");
});

// Load images
app.get("/images/:category", (req, res) => {
  const dir = path.join(__dirname, "public", "images", req.params.category);
  if (!fs.existsSync(dir)) return res.json([]);
  fs.readdir(dir, (err, files) => {
    if (err) return res.status(500).json([]);
    res.json(files);
  });
});

// Delete image
app.post("/delete", (req, res) => {
  const { category, file } = req.body;
  const filePath = path.join(__dirname, "public", "images", category, file);
  fs.unlink(filePath, (err) => {
    if (err) return res.status(500).send("Delete failed");
    res.send("Deleted successfully");
  });
});

// Add friend
app.post("/add-friend", (req, res) => {
  const { username, password } = req.body;
  const users = JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));

  if (users.find((u) => u.username === username)) {
    return res.status(400).send("User already exists");
  }

  users.push({ username, password });
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
  res.send("Friend added successfully");
});

// Get all friends
app.get("/get-friends", (req, res) => {
  const users = JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));
  res.json(users);
});

// Delete friend
app.post("/delete-friend", (req, res) => {
  let users = JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));
  users = users.filter((u) => u.username !== req.body.username);
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
  res.send("Friend deleted");
});

// ✅ Login Route (IMPORTANT)
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  // Admin login
  if (username === "admin" && password === "adminpass") {
    return res.json({ success: true, isAdmin: true });
  }

  // Load users from file
  let users = [];
  try {
    users = JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));
  } catch (err) {
    return res.json({ success: false });
  }

  const found = users.find(user => user.username === username && user.password === password);
  if (found) {
    res.json({ success: true, isAdmin: false });
  } else {
    res.json({ success: false });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
