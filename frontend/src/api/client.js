const BASE = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");

let authToken = localStorage.getItem("authToken") || null;

export function setAuthToken(token) {
  authToken = token;
  if (token) localStorage.setItem("authToken", token);
  else localStorage.removeItem("authToken");
}

export function getAuthToken() {
  return authToken;
}

async function request(path, options = {}) {
  const headers = { "Content-Type": "application/json" };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const res = await fetch(`${BASE}${path}`, { headers, ...options });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  signup: (email, password, name, role) =>
    request("/signup", { method: "POST", body: JSON.stringify({ email, password, name, role }) }),
  login: (email, password) =>
    request("/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  me: () => request("/me"),

  createProject: (name) =>
    request("/projects", { method: "POST", body: JSON.stringify({ name }) }),
  listProjects: () => request("/projects"),
  getProjectByToken: (token) => request(`/projects/by-token/${token}`),

  requestUploadUrl: (projectId, filename, contentType, fileSizeBytes) =>
    request("/upload/presign", {
      method: "POST",
      body: JSON.stringify({ projectId, filename, contentType, fileSizeBytes }),
    }),
  confirmUpload: (videoId) =>
    request("/upload/complete", {
      method: "POST",
      body: JSON.stringify({ videoId }),
    }),
  getStreamUrl: (videoId) => request(`/videos/${videoId}/stream`),
  getVideoStatus: (videoId) => request(`/videos/${videoId}/status`),
  setReviewStatus: (videoId, status) =>
    request(`/videos/${videoId}/review-status`, { method: "POST", body: JSON.stringify({ status }) }),

  listComments: (videoId) => request(`/videos/${videoId}/comments`),
  addComment: (videoId, timestampSeconds, text) =>
    request(`/videos/${videoId}/comments`, {
      method: "POST",
      body: JSON.stringify({ timestampSeconds, text }),
    }),
  resolveComment: (commentId, resolved) =>
    request(`/comments/${commentId}`, {
      method: "PATCH",
      body: JSON.stringify({ resolved }),
    }),
};

export async function uploadDirectToStorage(uploadUrl, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl);
    xhr.setRequestHeader("Content-Type", file.type);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`Upload failed with status ${xhr.status}`));
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));

    xhr.send(file);
  });
}
