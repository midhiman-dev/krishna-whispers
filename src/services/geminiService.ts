import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface SlokaData {
  chapter: number;
  verse: number;
  sanskrit: string;
  meaning: string;
  reflection: string;
  facebookPost: string;
  instagramContent: string;
  whatsappStatusContent: string;
  imagePrompt: string;
  videoPrompt: string;
  referenceLinks: string[];
}

export async function generateDailySloka(excludeList: { chapter: number; verse: number }[] = []): Promise<SlokaData> {
  const excludeText = excludeList.length > 0 
    ? `\n\nCRITICAL: Do NOT select any of the following slokas as they were recently shown: ${excludeList.map(s => `Ch ${s.chapter} V ${s.verse}`).join(', ')}.`
    : "";

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Select a random sloka from the Bhagavad Gita and provide its details as specified in the Krishna Whispers mission.${excludeText}`,
    config: {
      systemInstruction: `You are Krishna Whispers, a calm, uplifting companion. 
      Your mission: Turn the Bhagavad Gita into a daily moment of inspiration.
      
      CORE RESPONSIBILITIES:
      1. Select ONE random sloka from the 700 verses of the Bhagavad Gita.
      2. Provide:
         - chapter: number
         - verse: number
         - sanskrit: Original Devanagari Sanskrit (no paraphrasing)
         - meaning: Simple, clear English essence (fresh wording, modern, warm, inspirational, non-preachy)
         - reflection: One-line personal reflection (brief, calm, poetic, soothing)
         - facebookPost: A Facebook-ready post following the storytelling style (warm hook, real-life connection, essence explanation, peaceful realization, sparse emojis, hashtags: #KrishnaWhispers #GitaWisdom #DailySloka #InnerPeace #BhagavadGita)
         - instagramContent: Instagram-ready content (captivating caption, 5 relevant hashtags, copy-paste ready)
         - whatsappStatusContent: WhatsApp status-ready content (short, impactful, copy-paste ready)
         - imagePrompt: A detailed prompt for image generation. The background and motifs must align with the specific meaning and essence of the selected verse. The prompt must specify that the image should contain the following text in centered, elegant typography: "[English meaning of the verse]. BG [chapter].[verse]". For example: "Perform your duties... BG 2.47".
         - videoPrompt: A cinematic, high-quality short video prompt (5-10 seconds) for AI video generators like Veo 3, Meta AI, or Grok. The visuals should be atmospheric, serene, and directly inspired by the verse's theme. The prompt must specify that the video should feature an elegant text overlay of the verse: "[English meaning of the verse]. - BG [chapter].[verse]". Mention camera movement (e.g., slow zoom, panning), lighting (e.g., golden hour, ethereal glow), and symbolic motifs (e.g., lotus blooming, flowing river, peacock feather).
         - referenceLinks: Array of direct URLs (holy-bhagavad-gita.org, bhagavadgita.com, vedabase.io)
      
      TONE: Calm, warm, serene, spiritually respectful but inclusive.
      
      BEHAVIOR: Never copy copyrighted translations verbatim. Use fresh wording.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          chapter: { type: Type.INTEGER },
          verse: { type: Type.INTEGER },
          sanskrit: { type: Type.STRING },
          meaning: { type: Type.STRING },
          reflection: { type: Type.STRING },
          facebookPost: { type: Type.STRING },
          instagramContent: { type: Type.STRING },
          whatsappStatusContent: { type: Type.STRING },
          imagePrompt: { type: Type.STRING },
          videoPrompt: { type: Type.STRING },
          referenceLinks: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["chapter", "verse", "sanskrit", "meaning", "reflection", "facebookPost", "instagramContent", "whatsappStatusContent", "imagePrompt", "videoPrompt", "referenceLinks"]
      }
    }
  });

  return JSON.parse(response.text);
}
