import { getCache, setCache } from "./redis";

export interface CryptoMarketData {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
  market_cap: number;
  total_volume: number;
  sparkline_in_7d?: {
    price: number[];
  };
}

const SUPPORTED_COINS = [
  "bitcoin",
  "ethereum",
  "binancecoin",
  "solana",
  "ripple",
  "dogecoin",
  "cardano",
  "tron",
  "sui",
  "the-open-network",
];

const CACHE_KEY = "market_data_coingecko";
const CACHE_TTL = 60; // 1 minute

export async function getMarketData(): Promise<CryptoMarketData[]> {
  // 1. Check cache
  const cachedData = await getCache<CryptoMarketData[]>(CACHE_KEY);
  if (cachedData) {
    return cachedData;
  }

  // 2. Fetch from CoinGecko
  try {
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${SUPPORTED_COINS.join(
      ","
    )}&order=market_cap_desc&per_page=50&page=1&sparkline=true&price_change_percentage=24h`;
    
    const response = await fetch(url, {
      next: { revalidate: 60 }, // Next.js fetch cache as fallback
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`CoinGecko API returned status ${response.status}`);
    }

    const data = await response.json() as CryptoMarketData[];
    
    // 3. Set cache
    await setCache(CACHE_KEY, data, CACHE_TTL);
    
    return data;
  } catch (error) {
    console.error("Error fetching market data:", error);
    // Return fallback data if API fails to prevent UI breakage
    return getFallbackData();
  }
}

function getFallbackData(): CryptoMarketData[] {
  return [
    { id: "bitcoin", symbol: "btc", name: "Bitcoin", current_price: 64230, price_change_percentage_24h: 2.4, market_cap: 1200000000000, total_volume: 35000000000, sparkline_in_7d: { price: Array(24).fill(64000).map((v, i) => v + Math.random() * 2000 - 1000) } },
    { id: "ethereum", symbol: "eth", name: "Ethereum", current_price: 3450, price_change_percentage_24h: -1.2, market_cap: 400000000000, total_volume: 15000000000, sparkline_in_7d: { price: Array(24).fill(3400).map((v, i) => v + Math.random() * 100 - 50) } },
    { id: "binancecoin", symbol: "bnb", name: "BNB", current_price: 580, price_change_percentage_24h: 0.5, market_cap: 85000000000, total_volume: 1200000000, sparkline_in_7d: { price: Array(24).fill(580).map((v, i) => v + Math.random() * 20 - 10) } },
    { id: "solana", symbol: "sol", name: "Solana", current_price: 145, price_change_percentage_24h: 5.6, market_cap: 65000000000, total_volume: 4500000000, sparkline_in_7d: { price: Array(24).fill(140).map((v, i) => v + Math.random() * 10 - 5) } },
  ];
}
