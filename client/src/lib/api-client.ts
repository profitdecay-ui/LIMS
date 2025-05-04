import axios from 'axios';

// Create a new instance of axios with default config
const apiClient = axios.create({
  baseURL: '/api', // Base URL that will be prepended to all requests
  timeout: 30000, // 30 seconds timeout
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  }
});

// Add request interceptor to handle auth
apiClient.interceptors.request.use(
  (config) => {
    // You can add auth headers or other logic here
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to handle common errors
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle common errors like 401 Unauthorized
    if (error.response && error.response.status === 401) {
      // Redirect to login page or take appropriate action
      window.location.href = '/login';
    }
    
    // Handle 403 Forbidden
    if (error.response && error.response.status === 403) {
      console.error('Permission denied:', error.response.data.message);
    }
    
    // Handle 404 Not Found
    if (error.response && error.response.status === 404) {
      console.error('Resource not found:', error.response.data.message);
    }
    
    // Handle 500 Internal Server Error
    if (error.response && error.response.status === 500) {
      console.error('Server error:', error.response.data.message);
    }
    
    return Promise.reject(error);
  }
);

export { apiClient };