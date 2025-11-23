const host = typeof window !== "undefined" ? window.location.hostname : "localhost";
const protocol = typeof window !== "undefined" ? window.location.protocol : "http:";
const wsProtocol = protocol === "https:" ? "wss:" : "ws:";
const backendPort = 3001;

export const environment = {
  production: true,
  apiBaseUrl: `${protocol}//${host}:${backendPort}`,
  wsUrl: `${wsProtocol}//${host}:${backendPort}/ws`,
  defaultSymbol: "BTCUSDT",
  defaultInterval: "1m"
};
