import axios from "axios";

export async function getOrderbook(symbol, limit = 50) {
  const { data } = await axios.get(
    `https://api.binance.com/api/v3/depth?symbol=${symbol}&limit=${limit}`
  );
  return data;
}

export async function getTop(symbol) {
  const ob = await getOrderbook(symbol, 5);

  return {
    bestBid: ob.bids[0],
    bestAsk: ob.asks[0]
  };
}

export async function getDepth(symbol, limit = 100) {
  return getOrderbook(symbol, limit);
}
