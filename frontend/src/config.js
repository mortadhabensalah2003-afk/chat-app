// Configuration for production vs development
const config = {
  development: {
    API_BASE_URL: 'http://localhost:5001'
  },
  production: {
    API_BASE_URL: 'https://your-chat-app-backend.vercel.app' // You'll update this after deployment
  }
};

// Use production URL if in production, otherwise development
export const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? config.production.API_BASE_URL 
  : config.development.API_BASE_URL;

export default config;