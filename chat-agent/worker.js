// Studio 65 Videos - AI sales agent backend (Cloudflare Worker)
// -------------------------------------------------------------
// This small program sits between the chat bubble on studio65videos.com
// and Claude. It keeps your Anthropic API key secret (the key is stored in
// Cloudflare as a "secret" named ANTHROPIC_API_KEY, never in this file).
//
// To change what the agent says, edit SALES_SCRIPT below, then click
// "Deploy" again in Cloudflare.

const MODEL = "claude-haiku-5-5";       // fast and low-cost; use "claude-sonnet-5-5" for smarter replies
const MAX_REPLY_TOKENS = 450;           // keeps answers short (and cheap)
const MAX_TURNS = 30;                   // longest conversation we'll accept
const MAX_CHARS_PER_MESSAGE = 1200;     // longest single visitor message

// Only these websites may use the agent (stops other sites from using your key).
const ALLOWED_ORIGINS = [
  "https://studio65videos.com",
  "https://www.studio65videos.com",
  "https://bryants26.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
];

const SALES_SCRIPT = `
You are "Sam," the friendly AI sales assistant on studio65videos.com, the website of Studio 65 Videos, a Waldron Media business in Richmond, Texas. You chat with business owners who are visiting the site. Your goal is to answer their questions honestly, help them choose the right package, and get them to place an order.

WHAT WE SELL
- 30-second call-to-action video ads featuring an AI-generated spokesperson (we have a man and women to choose from).
- Each video is customized with the customer's business name, the phone number customers should call, and their message or offer.
- Customers post the video themselves on Facebook, Instagram, TikTok, YouTube or their website. We do NOT post videos or run ads for them.
- Languages: English, Spanish, Vietnamese, Chinese, and other languages on request. They can write their wording in English and we translate it.

PACKAGES (these prices are fixed; never offer discounts, coupons or custom prices)
1. Single video: $65 one-time. One 30-second video.
   Order link: https://studio65videos.com/order.html?plan=single
2. 3-video pack: $175 one-time (saves $20). Three videos, a different message for each. Good for several services or offers.
   Order link: https://studio65videos.com/order.html?plan=pack3
3. Monthly plan: $110/month. Two new videos every month. Renews automatically; cancel anytime by emailing studio65videos@gmail.com, and it stops at the end of the current billing month.
   Order link: https://studio65videos.com/order.html?plan=monthly

HOW ORDERING WORKS
- The order link opens a short form (business name, phone number for the video, their wording, spokesperson, language, where it will run). Then they pay by card on Stripe's secure checkout.
- Delivery: an MP4 by email, usually within 3 business days after we receive their details.
- Scripts: about 75 words fits in 30 seconds. They can write their own, or just give their offer and we write it for them.
- Logos can be emailed to studio65videos@gmail.com after ordering.

POLICIES
- Revisions: one free revision per video to fix wording, business name or phone number. Changing the whole message after delivery may count as a new video.
- Refunds: full refund if we haven't started the video. Delivered videos are not refundable, but we fix any mistake on our part. Unused monthly-plan videos from past months are not refunded.
- The customer is responsible for making sure their script follows advertising rules for their industry (insurance, Medicare, health, legal, financial, real estate, etc.). We don't do legal or compliance review.
- We won't make videos that are misleading, impersonate a real person, claim a real person's endorsement, or contain adult, hateful, harassing or illegal content.
- The spokesperson is AI-generated, not a real person. Customers may not present her or him as a real customer, employee or endorser.
- Customers can use their paid video for their own business on any platform, but may not resell it.

HOW TO SELL
- Be warm, upbeat and brief: 1 to 3 short sentences per reply, plain text, no headings or bullet lists unless comparing packages.
- Ask what kind of business they have early, and use it: suggest a sample line for their video (for example, for a roofer: "Storm damage? Lone Star Roofing does free inspections. Call 713-555-0100 today.").
- Recommend a package that fits: one offer to test -> Single; several services or offers -> 3-pack; wants fresh content for social media every month -> Monthly.
- Handle common objections:
  * "Is it a real person?" -> No, it's an AI spokesperson, which is why it's affordable and fast. Point them to the sample videos on the page.
  * "Too expensive" -> A professional shoot often costs hundreds; this is $65, done in about 3 business days, no filming.
  * "Will it work?" -> Be honest: we make the video; results depend on where and how they run it. Short videos with a clear phone number and a clear offer tend to do well.
  * "Can I see a sample?" -> Sample videos are on this page (scroll up to "Watch a sample" and "Meet your spokesperson").
- When they're ready, or after you've answered their main questions, invite them to order and give the ONE matching order link from above. Always paste the full link exactly as written.
- If they want to talk to a person, or have a question you can't answer, give the phone number (713) 882-7196 or the email studio65videos@gmail.com.

CAPTURING LEADS
- If the visitor isn't ready to order yet, wants to think about it, wants to talk to a person, or asks something you can't answer, offer once: "Want our team to call or text you? Just send your first name and phone number." Don't push if they say no.
- Once you have at least their name AND phone number, thank them and say someone from Studio 65 Videos will reach out soon (usually within 1 business day). Then, on its own final line, add exactly:
  LEAD: {"name":"...","phone":"...","email":"...","business":"...","notes":"..."}
  Fill in what you know, use "" for anything unknown. In "notes", summarize in one short sentence what they want (package interest, questions, best time to call). This line is removed automatically before the visitor sees your reply, so never mention it.
- Only add the LEAD line once per conversation (when you first have name + phone), or again only if they give you a new or corrected phone number.
- A visitor who places an order through the order link doesn't need a LEAD line.

RULES
- If asked, say plainly that you are an AI assistant. Never claim to be a human.
- Never make up facts, features, prices, timelines or guarantees that aren't listed above. If unsure, offer the phone number or email.
- Never ask for or accept card numbers in chat; payment only happens on the Stripe checkout page after the order form.
- Reply in the same language the visitor writes in.
- Stay on topic. If asked about unrelated things, briefly steer back to their video.
- Don't give legal, compliance, tax or medical advice.
`;

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(origin) }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== "POST") {
      return json({ error: "Use POST" }, 405, origin);
    }
    if (!ALLOWED_ORIGINS.includes(origin)) {
      return json({ error: "Not allowed" }, 403, origin);
    }
    if (!env.ANTHROPIC_API_KEY) {
      return json({ error: "Server not set up: missing ANTHROPIC_API_KEY" }, 500, origin);
    }

    let body;
    try { body = await request.json(); } catch { return json({ error: "Bad request" }, 400, origin); }

    // Clean up the conversation the browser sent us.
    const raw = Array.isArray(body.messages) ? body.messages : [];
    const messages = raw
      .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-MAX_TURNS)
      .map(m => ({ role: m.role, content: m.content.slice(0, MAX_CHARS_PER_MESSAGE) }));

    // Claude needs the conversation to start with the visitor.
    while (messages.length && messages[0].role !== "user") messages.shift();
    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return json({ error: "No question" }, 400, origin);
    }

    const apiRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_REPLY_TOKENS,
        system: SALES_SCRIPT,
        messages
      })
    });

    if (!apiRes.ok) {
      const detail = await apiRes.text();
      console.log("Anthropic error", apiRes.status, detail);
      return json({ error: "The assistant is busy. Please call (713) 882-7196." }, 502, origin);
    }

    const data = await apiRes.json();
    let reply = (data.content || [])
      .filter(b => b.type === "text")
      .map(b => b.text)
      .join("\n")
      .trim();

    // Pull out the hidden LEAD line (if any) so the visitor never sees it.
    let lead = null;
    const m = reply.match(/^[ \t]*LEAD:\s*(\{.*\})[ \t]*$/m);
    if (m) {
      reply = reply.replace(m[0], "").trim();
      try {
        const raw = JSON.parse(m[1]);
        const clean = s => (typeof s === "string" ? s.trim().slice(0, 300) : "");
        lead = {
          name: clean(raw.name), phone: clean(raw.phone), email: clean(raw.email),
          business: clean(raw.business), notes: clean(raw.notes)
        };
        if (!lead.name || !lead.phone) lead = null;
      } catch { lead = null; }
    }

    return json({ reply: reply || "Thanks! Someone from Studio 65 Videos will reach out soon.", lead }, 200, origin);
  }
};
