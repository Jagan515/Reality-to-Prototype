import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ScannedObjectData } from "../types";

const PROMPT = `
You are an expert 3D Graphics Engineer and Computer Vision specialist.
You are provided with one or more images of an object. 
The first image is the Primary/Front view (masked). 
Subsequent images (if any) are Side or Top views (unmasked reference).

**TASK:**
1. **Dimensionality Check**: Determine if the object is 2D (e.g., a playing card, poster, screen, piece of paper) or 3D.
2. **Analysis**:
   - IF 2D: Treat it as a flat plane. 
   - IF 3D: Use all provided views to synthesize a single set of 3D geometric primitives. Use the side/top views to infer depth (Z-axis) and asymmetry.

**OUTPUT REQUIREMENTS:**
- **is2D**: Boolean. True if flat.
- **shapes**:
  - If 2D: Return a SINGLE shape of type 'plane'. Set 'scale' x/y to match the aspect ratio of the object. Set 'color' to #ffffff.
  - If 3D: Deconstruct into 'box', 'sphere', 'cylinder', 'cone', 'capsule'. Merge details from all views.

**JSON STRUCTURE:**
{
  "name": "Object Name",
  "description": "Short description",
  "is2D": false, 
  "shapes": [
    {
      "type": "cylinder", 
      "position": [0, 0, 0], 
      "rotation": [0, 0, 0], 
      "scale": [1, 1, 1],
      "args": [0.5, 0.5, 2, 32],
      "color": "#ff0000",
      "material": { "roughness": 0.5, "metalness": 0.1, "textureType": "noise" }
    }
  ],
  "threeJsCode": "// Three.js code...",
  "explanation": "Brief reasoning...",
  "usageExamples": []
}
`;

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    description: { type: Type.STRING },
    is2D: { type: Type.BOOLEAN },
    explanation: { type: Type.STRING },
    threeJsCode: { type: Type.STRING },
    shapes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, enum: ['box', 'sphere', 'cylinder', 'cone', 'capsule', 'plane'] },
          position: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          rotation: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          scale: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          args: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          color: { type: Type.STRING },
          material: {
            type: Type.OBJECT,
            properties: {
              roughness: { type: Type.NUMBER },
              metalness: { type: Type.NUMBER },
              opacity: { type: Type.NUMBER, nullable: true },
              transparent: { type: Type.BOOLEAN, nullable: true },
              textureType: { type: Type.STRING, enum: ['none', 'noise', 'brushed', 'pitted'], nullable: true },
              bumpScale: { type: Type.NUMBER, nullable: true }
            }
          }
        }
      }
    },
    usageExamples: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          code: { type: Type.STRING }
        }
      }
    }
  }
};

export const analyzeObject = async (images: string[]): Promise<ScannedObjectData> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("API Key not found");

    const ai = new GoogleGenAI({ apiKey });
    
    // Prepare parts: Image parts followed by the text prompt
    const imageParts = images.map(img => {
      const cleanBase64 = img.split(',')[1] || img;
      return { inlineData: { mimeType: 'image/jpeg', data: cleanBase64 } };
    });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [...imageParts, { text: PROMPT }]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    return JSON.parse(text) as ScannedObjectData;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};