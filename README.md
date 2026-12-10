# MedBridge
AI-powered medicine supply intelligence platform that predicts shortages, identifies expiry waste, recommends safe stock redistribution, and plans procurement across healthcare facilities. All built-in data is simulated.

## Features
- **Summary bar:** live counts of critical items, units at risk of expiry, pending transfers, and estimated stockouts prevented if all suggestions are approved.
- **Stockout warnings:** predicts when each medicine at each facility runs out (Critical, Watch, OK).
- **Expiry alerts:** identifies batches likely to expire unused over the next 365 days.
- **Smart redistribution:** proposes safe facility-to-facility transfers respecting travel time, expiry, and donor safety cover; authorised staff can approve or reject each proposal.
- **Purchase plan:** calculates order quantities from forecast demand, supplier lead time, and review period.
- **What-if sliders:** adjust demand (50%–250%) and supplier delay (0–10 extra days) in real time.
- **CSV upload:** load custom batch data (`facility, medicine, daily_use, units, days_to_expiry, lead_time_days`), download a sample CSV, or switch back to demo data.
- **Ask MedBridge:** interactive Q&A panel with example questions backed by `POST /api/ask` (Gemini API) and an automatic offline local analyst fallback.

## How it works
- **Forecast:** daily use = 60% of the last 14 days' average + 40% of the 90-day average, scaled by the demand slider.
- **Simulation:** day-by-day simulation over 365 days consuming earliest-expiry stock first (FEFO).
- **Safety rules:** a donor facility only transfers stock if it stays covered for `lead time + supplier delay + 7 safety days` and the receiver can consume the stock before expiry after travel.
- **Procurement:** order quantity = demand over `effective lead time + 30 review days` minus usable stock.

## How to run
Open `index.html` directly in any modern web browser. No installation or build step is required.

## How to enable AI
Deploy the folder to Vercel and add `GEMINI_API_KEY` as an environment variable in your Vercel project settings. `api/ask.js` calls the Google Gemini API using only the computed metrics from the app. When `/api/ask` is unavailable or `GEMINI_API_KEY` is not set, the app automatically switches to **Offline analyst mode**.

## Limitations
- Built-in demo data is simulated for 3 facilities and 4 medicines.
- Demand forecasting uses weighted statistical averages rather than a trained ML model.
- Uploaded CSV files assume 1-day travel between different facilities; changes are not persisted after a page refresh.
- The AI assistant only explains the currently computed numbers and does not access external systems.
