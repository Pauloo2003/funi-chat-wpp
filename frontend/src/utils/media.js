const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export function mediaFileUrl(id) {
  return `${API_URL}/media/${id}/file`;
}
