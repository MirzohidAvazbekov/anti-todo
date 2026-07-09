import axios, { AxiosError } from "axios";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 30_000, // Increased timeout for slower connections
  headers: {
    "Content-Type": "application/json",
  },
});

// Retry configuration
const maxRetries = 2;
const retryableStatusCodes = [408, 429, 500, 502, 503, 504];
const retryableErrorCodes = [
  "ECONNABORTED",
  "ETIMEDOUT",
  "ECONNREFUSED",
  "ERR_NETWORK",
];
let requestCount = 0;

api.interceptors.request.use((config) => {
  const initData = window.Telegram?.WebApp?.initData;

  if (initData) {
    config.headers.Authorization = `Bearer ${initData}`;
  }

  // Add request ID for tracking
  config.headers["X-Request-ID"] = `${Date.now()}-${++requestCount}`;

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ detail?: string }>) => {
    const config = error.config;
    const status = error.response?.status;
    const detail = error.response?.data?.detail;
    const errorCode = error.code;

    // Determine if error is retryable
    const isNetworkError = !error.response;
    const isRetryableStatus = status && retryableStatusCodes.includes(status);
    const isRetryableCode =
      errorCode && retryableErrorCodes.includes(errorCode);
    const isGetRequest = config?.method?.toUpperCase() === "GET";
    const retryCount = (config as any)?.__retryCount || 0;

    // Retry logic - retry GET requests on transient errors
    if (
      (isNetworkError || isRetryableStatus || isRetryableCode) &&
      retryCount < maxRetries &&
      isGetRequest
    ) {
      (config as any).__retryCount = retryCount + 1;

      // Wait before retrying (exponential backoff)
      const delayMs = Math.pow(2, retryCount) * 1000;
      await new Promise((resolve) => setTimeout(resolve, delayMs));

      console.warn(
        `Retrying request (attempt ${retryCount + 1}/${maxRetries}) after ${delayMs}ms`,
        {
          url: config?.url,
          status,
          errorCode,
        },
      );

      try {
        return api.request(config!);
      } catch (retryError) {
        // If retry fails, fall through to error handling below
        if (retryError instanceof AxiosError) {
          return Promise.reject(retryError);
        }
        throw retryError;
      }
    }

    // Better error messages
    let message: string;

    if (isNetworkError) {
      if (errorCode === "ECONNREFUSED") {
        message =
          "Cannot reach the server. Make sure the backend is running on http://localhost:8000";
      } else if (errorCode === "ECONNABORTED" || errorCode === "ETIMEDOUT") {
        message = "Request timeout. The server took too long to respond.";
      } else if (error.message === "Network Error") {
        message =
          "Network connection failed. Please check your internet connection.";
      } else {
        message = "Unable to connect to the server. Please try again.";
      }
    } else if (status === 401 || status === 403) {
      message = "You are not authorized. Please refresh and try again.";
    } else if (status === 404) {
      message = detail || "Resource not found.";
    } else if (status === 422) {
      message = detail || "Invalid request data.";
    } else if (status && status >= 500) {
      message = "Server error. Please try again later.";
    } else {
      message = detail ?? error.message ?? "API request failed";
    }

    console.error("API request failed", {
      status,
      errorCode,
      message,
      url: error.config?.url,
      retryCount,
    });

    return Promise.reject(new Error(message));
  },
);
