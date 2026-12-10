# MedBridge: medicine supply intelligence

MedBridge helps district and facility staff prevent avoidable medicine stockouts and expiry waste. It predicts which medicine will run out, where and when, suggests safe transfers between facilities, plans purchases, and explains every recommendation. People approve every action; nothing is applied automatically.

All built-in data is **simulated**. No real patient or stock data is used.

## What it does

- **Stockout prediction:** day-by-day simulation shows when each medicine runs out at each facility, with a risk status (Critical, Watch, OK) and a forecast confidence (High, Medium, Low).
- **Expiry intelligence:** finds units likely to expire unused and suggests how to use them first or move them.
- **Safe transfer suggestions:** a transfer is suggested only if the sender stays covered for its own supplier lead time plus 7 days, the units survive the journey, and the receiver can use them before expiry. Staff approve or reject each one.
- **Purchase planning:** order quantities from demand, usable stock and supplier lead time.
- **Life-saving medicines first:** medicines flagged as life-saving (for example insulin) are ranked first in warnings, transfers, the action plan and the analyst.
- **Cost of doing nothing:** compares doing nothing with approving every suggestion (items that run out, days without stock, units that expire).
- **AI Action Agent:** one click produces a ranked plan of up to 5 actions with reason, urgency and risk if ignored. It only suggests; people approve.
- **Ask MedBridge:** plain-language questions and an Explain button on every stockout row. Answers use only the calculated numbers.
- **What-if scenarios:** demand slider, supplier delay slider and one-click "Dengue outbreak" and "Supplier delay" presets.
- **Charts:** days of cover, 60-day stock projection, 90-day demand and forecast, surplus and shortage by medicine.
- **Your own data:** upload a CSV, with validation and a downloadable sample.
- **Data health check:** a score and list of issues (for example zero usage with stock, batches about to expire, very large counts).
- **WhatsApp sharing:** copy or send a ready transfer or purchase request message.
- **Audit trail:** every approval is time-stamped and can be downloaded as a CSV.

## How it decides

1. **Daily use** = 60% of the last 14 days' average + 40% of the 90-day average, scaled by the demand slider.
2. **Stockout and waste dates** come from a day-by-day simulation over 365 days that uses the earliest-expiring batch first.
3. **Status:** Critical means stock ends before a new order could arrive; Watch means it ends within 7 days after that.
4. **Orders** cover demand over the lead time plus 30 days, minus usable stock.
5. **AI:** when a Gemini key is configured, the AI answers questions and drafts the action plan from the calculated numbers only. Without a key, a built-in offline analyst gives the same kind of answers from the same numbers, and the page labels which mode is active.

## Run it

Open `index.html` in any browser. No installation or build step is needed. The app then runs in offline analyst mode.

## Turn on AI mode (optional)

1. Deploy the repository on Vercel.
2. Create a free Gemini API key at https://aistudio.google.com.
3. In Vercel, add an environment variable named `GEMINI_API_KEY` with the key, then redeploy.

The key is read only by `api/ask.js` on the server. It is never stored in this repository or sent to the browser.

## CSV format

Required columns: `facility, medicine, daily_use, units, days_to_expiry, lead_time_days`. Optional: `critical` (yes or no). One row per batch. Use the "Download sample CSV" button for an example.

## Limitations

- Data is simulated. For uploaded CSVs, the 90-day usage history is generated from `daily_use` because a CSV has no history, so forecast confidence is indicative only.
- The forecast is a weighted average, not a trained machine-learning model. The AI explains and prioritises; the calculations are rule-based and transparent.
- Travel time between facilities is a fixed default (1 day) for uploaded data.
- Impact figures count existing stock and transfers only; they do not model orders arriving inside the lead time.
- Nothing is saved after a page refresh.

## Future work

A shared database so every hospital sees one inventory, user logins and roles, real consumption history, and real transport routes and costs.
