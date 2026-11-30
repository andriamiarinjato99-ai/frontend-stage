export const ENV = {
    name: import.meta.env.VITE_APP_ENV,
    apiUrl: import.meta.env.VITE_API_URL
  };
  
  export const isProduction = ENV.name === "production";
  export const isPreprod = ENV.name === "preprod";
  export const isDevelopment = ENV.name === "development";