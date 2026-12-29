
import { useState, useEffect } from "react";
import api from "./api";
import "./App.css";

function App() {
  const [page, setPage] = useState(
    localStorage.getItem("token") ? "dashboard" : "signup"
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const [date, setDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [slot, setSlot] = useState("Morning (fasting)");
  const [value, setValue] = useState("");
  const [readings, setReadings] = useState([]);

  // Edit states
  const [editId, setEditId] = useState(null);
  const [editDate, setEditDate] = useState("");
  const [editSlot, setEditSlot] = useState("Morning (fasting)");
  const [editValue, setEditValue] = useState("");

  const user = JSON.parse(localStorage.getItem("user") || "null");

  const authHeaders = {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  };

  // Load readings
  const fetchReadings = async () => {
    try {
      const response = await api.get("/readings", {
        headers: authHeaders,
      });
      setReadings(response.data);
    } catch (error) {
      setMessage("Unable to load readings");
    }
  };

  useEffect(() => {
    if (page === "dashboard") {
      fetchReadings();
    }
  }, [page]);

  // Signup
  const handleSignup = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post("/auth/signup", {
        name,
        email,
        password,
      });
      setMessage(response.data.message);
      setPage("login");
      setName("");
      setPassword("");
    } catch (error) {
      setMessage(error.response?.data?.message || "Signup failed");
    }
  };

  // Login
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post("/auth/login", {
        email,
        password,
      });
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      setMessage("Login successful!");
      setPage("dashboard");
    } catch (error) {
      setMessage(error.response?.data?.message || "Login failed");
    }
  };

  // Add Reading
  const addReading = async (e) => {
    e.preventDefault();
    try {
      await api.post(
        "/readings",
        {
          reading_date: date,
          slot,
          glucose_level: Number(value),
        },
        { headers: authHeaders }
      );

      setMessage("Reading saved successfully!");
      setValue("");
      fetchReadings();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to save reading");
    }
  };

  // Start editing
  const startEdit = (reading) => {
    setEditId(reading.id);
    setEditDate(String(reading.reading_date).slice(0, 10));
    setEditSlot(reading.slot);
    setEditValue(String(reading.glucose_level));
  };

  // Update Reading
  const updateReading = async (e) => {
    e.preventDefault();

    try {
      await api.put(
        `/readings/${editId}`,
        {
          reading_date: editDate,
          slot: editSlot,
          glucose_level: Number(editValue),
        },
        { headers: authHeaders }
      );

      setMessage("Reading updated successfully!");
      setEditId(null);
      fetchReadings();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to update reading");
    }
  };

  // Delete Reading
  const deleteReading = async (id) => {
    try {
      await api.delete(`/readings/${id}`, {
        headers: authHeaders,
      });
      setMessage("Reading deleted successfully!");
      fetchReadings();
    } catch (error) {
      setMessage("Failed to delete reading");
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setReadings([]);
    setPage("login");
    setMessage("Logged out successfully");
    setEmail("");
    setPassword("");
  };

  const highest =
    readings.length > 0
      ? Math.max(...readings.map((r) => Number(r.glucose_level)))
      : 0;

  const lowest =
    readings.length > 0
      ? Math.min(...readings.map((r) => Number(r.glucose_level)))
      : 0;

  const average =
    readings.length > 0
      ? Math.round(
          readings.reduce(
            (total, r) => total + Number(r.glucose_level),
            0
          ) / readings.length
        )
      : 0;

  return (
    <div className="app">
      <h1>Sweety - Blood Glucose Tracker</h1>

      {message && <p>{message}</p>}

      {page === "signup" && (
        <div>
          <h2>Create Account</h2>
          <form onSubmit={handleSignup}>
            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit">Sign Up</button>
          </form>
          <p>
            Already have an account?{" "}
            <button onClick={() => setPage("login")}>Login</button>
          </p>
        </div>
      )}

      {page === "login" && (
        <div>
          <h2>Login</h2>
          <form onSubmit={handleLogin}>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit">Login</button>
          </form>
          <p>
            Don't have an account?{" "}
            <button onClick={() => setPage("signup")}>Sign Up</button>
          </p>
        </div>
      )}

      {page === "dashboard" && (
        <div>
          <h2>Welcome {user?.name}!</h2>
          <button onClick={handleLogout}>Logout</button>

          <hr />
          <h2>Add Glucose Reading</h2>

          <form onSubmit={addReading}>
            <label>Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />

            <label>Reading Slot</label>
            <select value={slot} onChange={(e) => setSlot(e.target.value)}>
              <option>Morning (fasting)</option>
              <option>After breakfast</option>
              <option>Before lunch</option>
              <option>After lunch</option>
              <option>Before dinner</option>
              <option>After dinner</option>
            </select>

            <label>Glucose Level (mg/dL)</label>
            <input
              type="number"
              min="40"
              max="600"
              placeholder="Enter glucose level"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              required
            />

            <button type="submit">Add Reading</button>
          </form>

          <hr />
          <h2>Statistics</h2>
          <p>Highest: {highest}</p>
          <p>Lowest: {lowest}</p>
          <p>Average: {average}</p>
          <p>Total Readings: {readings.length}</p>

          <hr />
          <h2>My Readings</h2>

          {readings.length === 0 ? (
            <p>No readings found.</p>
          ) : (
            readings.map((reading) => (
              <div key={reading.id}>
                {editId === reading.id ? (
                  <form onSubmit={updateReading}>
                    <label>Date</label>
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      required
                    />

                    <label>Reading Slot</label>
                    <select
                      value={editSlot}
                      onChange={(e) => setEditSlot(e.target.value)}
                    >
                      <option>Morning (fasting)</option>
                      <option>After breakfast</option>
                      <option>Before lunch</option>
                      <option>After lunch</option>
                      <option>Before dinner</option>
                      <option>After dinner</option>
                    </select>

                    <label>Glucose Level</label>
                    <input
                      type="number"
                      min="40"
                      max="600"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      required
                    />

                    <button type="submit">Save Changes</button>
                    <button type="button" onClick={() => setEditId(null)}>
                      Cancel
                    </button>
                  </form>
                ) : (
                  <>
                    <p>Date: {String(reading.reading_date).slice(0, 10)}</p>
                    <p>Slot: {reading.slot}</p>
                    <p>Glucose: {reading.glucose_level} mg/dL</p>

                    <button onClick={() => startEdit(reading)}>Edit</button>
                    <button onClick={() => deleteReading(reading.id)}>
                      Delete
                    </button>
                  </>
                )}
                <hr />
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default App;
