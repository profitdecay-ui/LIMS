import axios from 'axios';

export const api = axios.create({
  baseURL: '/',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Add request interceptor
api.interceptors.request.use(
  (config) => {
    // Add any auth tokens or other headers here if needed
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle common API errors here
    if (error.response) {
      // Server responded with an error status
      if (error.response.status === 401) {
        // Unauthorized - redirect to login or show message
        console.error('Authentication error:', error.response.data);
        // Can redirect to login if needed:
        // window.location.href = '/auth';
      } else if (error.response.status === 403) {
        // Forbidden - user doesn't have necessary permissions
        console.error('Permission error:', error.response.data);
      } else if (error.response.status === 500) {
        // Server error
        console.error('Server error:', error.response.data);
      }
    } else if (error.request) {
      // Request was made but no response received
      console.error('Network error - no response received:', error.request);
    } else {
      // Something happened in setting up the request
      console.error('Request configuration error:', error.message);
    }
    
    return Promise.reject(error);
  }
);