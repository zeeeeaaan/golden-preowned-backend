const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 4000;

// VERY SIMPLE ADMIN SECRET (for demo only)
const ADMIN_SECRET = process.env.ADMIN_SECRET || "golden-secret-123";

const DATA_FILE = path.join(__dirname, "cars.json");

// Helpers to read/write JSON file
function readCars() {
  try {
    const data = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function writeCars(cars) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(cars, null, 2));
}

// Middleware
app.use(cors());
app.use(express.json());

// Routes

// Health check
app.get("/", (req, res) => {
  res.json({ ok: true, message: "Golden Pre Owned Cars API" });
});

// Get all cars
app.get("/api/cars", (req, res) => {
  const cars = readCars();
  res.json(cars);
});

// Get single car
app.get("/api/cars/:id", (req, res) => {
  const id = Number(req.params.id);
  const cars = readCars();
  const car = cars.find((c) => c.id === id);
  if (!car) {
    return res.status(404).json({ error: "Car not found" });
  }
  res.json(car);
});

// Admin login (very simple)
app.post("/api/admin/login", (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_SECRET) {
    // Return simple flag, no JWT to keep it beginner-friendly
    return res.json({ success: true });
  }
  return res.status(401).json({ success: false, error: "Invalid password" });
});

// Add new car (admin protected)
app.post("/api/cars", (req, res) => {
  const adminSecret = req.headers["x-admin-secret"];
  if (adminSecret !== ADMIN_SECRET) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const cars = readCars();
  const {
    title,
    brand,
    price,
    year,
    km,
    fuel,
    transmission,
    image,
    description,
  } = req.body;

  if (!title || !brand || !price || !year || !km || !fuel || !transmission) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const newId =
    cars.length > 0 ? Math.max(...cars.map((c) => c.id)) + 1 : 1;

  const newCar = {
    id: newId,
    title,
    brand,
    price: Number(price),
    year: Number(year),
    km: Number(km),
    fuel,
    transmission,
    image:
      image ||
      "https://via.placeholder.com/600x350?text=Golden+Pre+Owned+Cars",
    description: description || "",
  };

  cars.push(newCar);
  writeCars(cars);

  res.status(201).json(newCar);
});

// Delete car
app.delete("/api/cars/:id", (req, res) => {
  const adminSecret = req.headers["x-admin-secret"];
  if (adminSecret !== ADMIN_SECRET) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const id = Number(req.params.id);
  const cars = readCars();
  const index = cars.findIndex((c) => c.id === id);

  if (index === -1) {
    return res.status(404).json({ error: "Car not found" });
  }

  const removed = cars.splice(index, 1)[0];
  writeCars(cars);

  res.json({ success: true, removed });
});

// Start server
app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});
