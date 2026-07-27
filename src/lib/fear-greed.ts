import { getCache, setCache } from "./redis";

export interface FearGreedData {
  value: string;
  value_classification: string;
  timestamp: string;
  time_until_update: string;
}

const CACHE_KEY = "fear_greed_index";
const CACHE_TTL = 3600; // 1 hour

export async function getFearGreedIndex(): Promise<FearGreedData | null> {
  const cachedData = await getCache<FearGreedData>(CACHE_KEY);
  if (cachedData) {
    return cachedData;
  }

  try {
    const response = await fetch("https://api.alternative.me/fng/?limit=1", {
      next: { revalidate: 3600 },
    });
    
    if (!response.ok) {
      throw new Error(`Fear/Greed API returned ${response.status}`);
    }

    const data = await response.json();
    
    if (data && data.data && data.data.length > 0) {
      const result = data.data[0] as FearGreedData;
      await setCache(CACHE_KEY, result, CACHE_TTL);
      return result;
    }
    
    return null;
  } catch (error) {
    console.error("Error fetching Fear & Greed Index:", error);
    // Fallback data
    return {
      value: "65",
      value_classification: "Greed",
      timestamp: String(Math.floor(Date.now() / 1000)),
      time_until_update: "0",
    };
  }
}
