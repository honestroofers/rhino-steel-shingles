// app/admin/utils/api-client.js

// Helper function for all admin API calls
export async function adminFetch(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Content-Type': 'application/json',
    },
    credentials: 'include', // Important: This sends cookies
  });

  if (!response.ok) {
    if (response.status === 401) {
      // Redirect to login if unauthorized
      window.location.href = '/admin/login';
      throw new Error('Unauthorized - Please login');
    }
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.error || `API error: ${response.statusText}`);
  }

  return response.json();
}

// Convenience methods
export const adminAPI = {
  get: (url) => adminFetch(url, { method: 'GET' }),
  
  post: (url, data) => adminFetch(url, {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  
  put: (url, data) => adminFetch(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  
  delete: (url) => adminFetch(url, { method: 'DELETE' }),
  
  // For file uploads
  postFormData: (url, formData) => fetch(url, {
    method: 'POST',
    body: formData,
    credentials: 'include',
  }).then(res => {
    if (!res.ok) {
      if (res.status === 401) {
        window.location.href = '/admin/login';
        throw new Error('Unauthorized - Please login');
      }
      throw new Error(`API error: ${res.statusText}`);
    }
    return res.json();
  }),
};