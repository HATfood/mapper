import { GoogleGenAI } from "@google/genai";
import { GeocodeResult } from '../types';

const MODEL_ID = 'gemini-2.5-flash';

/**
 * Attempts to find coordinates for a given address using Gemini with Google Maps tool.
 */
export const geocodeAddress = async (address: string): Promise<GeocodeResult> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing");
  }

  const ai = new GoogleGenAI({ apiKey });

  // We ask the model to find the coordinates. 
  // We use the googleMaps tool so it has access to real-world data.
  const prompt = `
    Find the precise latitude and longitude for the following address: "${address}".
    
    Strictly follow this format for your response:
    LATITUDE: <lat>
    LONGITUDE: <lng>
    ADDRESS: <full formatted address found on map>
    
    If you cannot find the specific address, find the center of the city or region mentioned.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: prompt,
      config: {
        tools: [{ googleMaps: {} }],
        // We cannot use responseMimeType: 'application/json' with tools in the same request easily 
        // for all models/tools combinations, so we parse text.
        temperature: 0.1, // Low temperature for deterministic results
      },
    });

    const text = response.text || "";
    
    // Extract grounding metadata if available (for the map link)
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    let mapUrl = undefined;
    
    if (groundingChunks) {
      // Look for a maps chunk
      const mapChunk = groundingChunks.find(c => c.maps?.uri);
      if (mapChunk && mapChunk.maps) {
        mapUrl = mapChunk.maps.uri;
      }
    }

    // Parse the text response for coordinates using regex
    const latMatch = text.match(/LATITUDE:\s*(-?\d+(\.\d+)?)/i);
    const lngMatch = text.match(/LONGITUDE:\s*(-?\d+(\.\d+)?)/i);
    const addressMatch = text.match(/ADDRESS:\s*(.*)/i);

    if (latMatch && lngMatch) {
      return {
        lat: parseFloat(latMatch[1]),
        lng: parseFloat(lngMatch[1]),
        formattedAddress: addressMatch ? addressMatch[1].trim() : address,
        mapUrl,
      };
    }

    throw new Error("Could not extract coordinates from model response.");

  } catch (error) {
    console.error("Geocoding error:", error);
    throw error;
  }
};
