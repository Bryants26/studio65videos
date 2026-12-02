# Turning on the Studio 65 Videos AI sales agent

The chat bubble is already on the site, but it stays hidden until these 3 steps are done (about 20 minutes).

## 1. Get a Claude API key (Anthropic)
1. Go to **console.anthropic.com** and sign up with studio65videos@gmail.com.
2. **Billing**: add a card and buy a small amount of credit (for example $10). A chat costs a fraction of a cent.
3. **Limits**: set a monthly spend limit (for example $20) so a flood of chats can never run up a big bill.
4. **API Keys** > **Create Key**, name it `studio65-chat`, and copy it. Keep it private; you'll paste it in step 2.

## 2. Create the backend on Cloudflare (free)
1. Go to **dash.cloudflare.com** and sign up (free plan).
2. Left menu: **Workers & Pages** > **Create** > **Create Worker**. Name it `studio65-chat` and click **Deploy**.
3. Click **Edit code**. Delete everything in the editor, paste the full contents of `chat-agent/worker.js` from the GitHub repo, then click **Deploy**.
4. Go back to the worker > **Settings** > **Variables and Secrets** > **Add**:
   - Type: **Secret**
   - Name: `ANTHROPIC_API_KEY`
   - Value: the key from step 1
   - Click **Deploy**.
5. Copy the worker's address at the top, like `https://studio65-chat.yourname.workers.dev`.

## 3. Switch the chat bubble on
1. On GitHub, open `chat-widget.js` in the studio65videos repo and click the pencil (edit).
2. Change the line `var WORKER_URL = "";` to your address, for example:
   `var WORKER_URL = "https://studio65-chat.yourname.workers.dev";`
3. **Commit changes**. In 1 to 2 minutes, the orange "Questions? Chat with us" button appears on studio65videos.com.

## Test it
Open the site on your phone and try: "How much?", "Is she a real person?", "Too expensive", "Hablas español?", and "I'm ready to order". It should always end by giving an order link or your number.

Then test a lead: say "I'm not ready yet," give a first name and phone number, and check studio65videos@gmail.com (and spam) for an email titled **"New chat lead: ..."** with the full chat attached.

## Chat leads
When a visitor gives Sam their name and phone number, it's emailed to you through the same Formspree form as your orders. The email includes their notes and the whole chat. Leads go out once per phone number per visit. Call or text them back within 1 business day; that's what Sam promises.

## Changing what the agent says
Edit the `SALES_SCRIPT` section in `worker.js` inside Cloudflare (Edit code > Deploy). Change prices, policies or sales tips there. If you change prices on the site, change them in the script too.
