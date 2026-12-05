// Small wrapper around the Fetch API that adds the auth token and
// turns Django REST Framework errors into readable messages.

export const API_URL = "http://127.0.0.1:8000/api";

export function getToken() {
  return localStorage.getItem("token");
}

// DRF errors come back as {"field": ["msg"]} or {"detail": "msg"}
function formatErrors(data) {
  if (!data) return "Something went wrong.";
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  return Object.entries(data)
    .map(([field, msgs]) => {
      const text = Array.isArray(msgs) ? msgs.join(" ") : String(msgs);
      return field === "non_field_errors" ? text : `${field}: ${text}`;
    })
    .join("\n");
}

export async function apiRequest(path, { method = "GET", body, isForm = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Token ${token}`;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Is the Django backend running?", 0);
  }

  if (response.status === 401) {
    // Token expired or invalid: log out
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    if (!path.startsWith("/auth/")) window.location.href = "/login";
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(formatErrors(data), response.status, data);
  }
  return data;
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export const STATUS_LABELS = {
  interested: "Interested",
  preparing: "Preparing",
  submitted: "Submitted",
  accepted: "Accepted",
  rejected: "Rejected",
};

export const DOC_TYPES = {
  cv: "CV / Resume",
  transcript: "Transcript",
  degree: "Degree",
  lor: "Recommendation Letter",
  sop: "Statement of Purpose",
  test: "Test Score (IELTS/GRE)",
  passport: "Passport",
  other: "Other",
};

export const DOC_STATUS = {
  need: "Need",
  in_progress: "In Progress",
  have: "Have",
};
