const API = import.meta.env.VITE_API_URL || "https://ai-drone-security-analyst-backend.onrender.com";

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `Request failed: ${response.status}`);
  }
  return response.json();
}

export const getDashboard = () => request("/api/dashboard");
export const getFrames = (query = "") => request(`/api/frames?limit=100&query=${encodeURIComponent(query)}`);
export const getAlerts = () => request("/api/alerts");
export const runDemo = () => request("/api/demo/run", { method: "POST" });
export const askAnalyst = (question) => request("/api/analyst/ask", {
  method: "POST", body: JSON.stringify({ question }),
});
export const acknowledgeAlert = (id) => request(`/api/alerts/${id}/acknowledge`, { method: "POST" });
