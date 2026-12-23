// Vercel serverless function: keeps the API key off the browser
export default async function handler(request, response) {
  if (request.method !== "POST") return response.status(405).end();
  const { image, question, language } = request.body || {};
  const validImage = typeof image === "string" && image.length < 3_000_000;
  const validQuestion = typeof question === "string" && question.length <= 500;
  if (!validImage && !validQuestion) return response.status(400).end();

  const replyLanguage = language === "ta" ? "Tamil" : "simple English";
  const content = validImage
    ? [
        { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
        { type: "text", text: "Diagnose this leaf. Give: crop, likely problem, confidence, safe next steps. If unclear or not a leaf, say so." },
      ]
    : question;

  const apiResponse = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-5-6",
      max_tokens: 1500,
      system: `You are a crop clinic assistant for farmers. Reply in ${replyLanguage}, plain text. State uncertainty. Do not invent pesticide doses; refer to a local agriculture officer.`,
      messages: [{ role: "user", content }],
    }),
  });
  if (!apiResponse.ok) return response.status(502).end();
  const data = await apiResponse.json();
  const text = data.content.filter((block) => block.type === "text").map((block) => block.text).join("\n");
  response.status(200).json({ text });
}
