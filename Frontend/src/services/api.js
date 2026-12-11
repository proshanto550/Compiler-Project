const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

export async function compileCode(sourceCode) {
  const response = await fetch(`${API_BASE_URL}/api/compile`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ sourceCode })
  });

  const data = await response.json().catch(() => null);
  if (!response.ok && !data) {
    throw new Error(`Server responded with status ${response.status}`);
  }
  return data;
}
