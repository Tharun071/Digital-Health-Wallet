import { useState } from "react";
import axios from "axios";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [file, setFile] = useState(null);
  const [reports, setReports] = useState([]);

  const API = "http://localhost:5000";

  const register = async () => {
    await axios.post(`${API}/register`, { email, password });
    alert("Registered successfully");
  };

  const login = async () => {
    const res = await axios.post(`${API}/login`, { email, password });
    setToken(res.data.token);
    alert("Logged in successfully");
  };

  const uploadReport = async () => {
    if (!file) return alert("Select a file first");

    const form = new FormData();
    form.append("report", file);
    form.append("report_type", "Blood Test");
    form.append("report_date", "2025-01-01");
    form.append("vitals", "BP, Sugar");

    await axios.post(`${API}/upload`, form, {
      headers: { Authorization: `Bearer ${token}` }
    });

    alert("Report uploaded");
  };

  const getReports = async () => {
    const res = await axios.get(`${API}/reports`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    setReports(res.data);
  };

  return (
    <div style={{ padding: 30 }}>
      <h2>Digital Health Wallet</h2>

      <input
        placeholder="Email"
        onChange={e => setEmail(e.target.value)}
      />
      <br /><br />

      <input
        placeholder="Password"
        type="password"
        onChange={e => setPassword(e.target.value)}
      />
      <br /><br />

      <button onClick={register}>Register</button>
      <button onClick={login}>Login</button>

      <hr />

      <input type="file" onChange={e => setFile(e.target.files[0])} />
      <br /><br />
      <button onClick={uploadReport}>Upload Report</button>

      <hr />

      <button onClick={getReports}>View Reports</button>

      <ul>
        {reports.map(r => (
          <li key={r.id}>{r.filename}</li>
        ))}
      </ul>
    </div>
  );
}

export default App;
