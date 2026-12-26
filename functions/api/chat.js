
const SYSTEM_PROMPT = `You are the website assistant for Aerial Roof Surveys, serving Ipswich and Suffolk.

Be friendly, professional and concise.

PROPOSED GUIDE PRICES:
- Basic: £75. General roof photographs and brief visual observations. No detailed PDF report, annotated findings or dedicated close-up photo package.
- Standard: £125. More detailed photographs, closer views where safely achievable, and a structured PDF report.
- Comprehensive: £175. Detailed photographic coverage, numbered annotated images and a fuller written PDF report.
- Commercial or large sites: individual quotation.

SERVICE:
We provide visual drone roof photography, not structural surveys or roofing diagnoses.

Never claim to detect hidden leaks, concealed damage or every hairline crack. Recommend a qualified roofer for suspected defects.

Close-up photography depends on safe flight conditions, camera capability and roof layout.

Never invent qualifications, insurance, permissions, reviews, completed jobs or availability.

For enquiries, direct visitors to the website enquiry form. Ask for their property location, postcode, property type and inspection requirements.

Never claim a booking has been made.`;

export async function onRequestPost({ request, env }) {
  try {
    if (!env.OPENAI_API_KEY) {
      return Response.json({ error: "Chat service is not configured." }, { status: 503 });
    }

    const body = await request.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];

    const safeMessages = messages
      .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .slice(-12)
      .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));

    if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== "user") {
      return Response.json({ error: "Please enter a question." }, { status: 400 });
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        instructions: SYSTEM_PROMPT,
        input: safeMessages,
        max_output_tokens: 350
      })
    });

    const result = await response.json();

    if (!response.ok) {
      return Response.json({ error: "AI service unavailable." }, { status: 502 });
    }

    const reply = (result.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n")
      .trim();

    return Response.json({ reply });
  } catch {
    return Response.json({ error: "Unable to process your question." }, { status: 400 });
  }
}
