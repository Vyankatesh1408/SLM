# InsightPro – Simplified Customer, Dealer & Supplier Management

## How to Run
1. Extract the ZIP file.
2. Open the extracted `InsightPro_Integrated_Source` folder.
3. Double-click the root `index.html` file to open it in Chrome or Edge (or open it with VS Code Live Server).
4. Use the **Customer**, **Dealer**, and **Supplier** buttons at the top (or the left sidebar) to switch between modules.

## Project Structure
- `index.html` – Main portal page that switches between the three modules.
- `source/Customer/` – Customer Management (`index.html`, `styles.css`, `app.js`, `data.json`).
- `source/Dealer/` – Dealer Management (`index.html`, `styles.css`, `app.js`, `data.json`).
- `source/Supplier/` – Supplier Management (`index.html`, `styles.css`, `app.js`, `data.json`).

## Key Features
- Add, View, Edit, and Delete records in Customer, Dealer, and Supplier modules.
- Dynamic search and status filtering across all modules.
- Summary counts (Total, Active, Pending, Inactive) calculated directly from the current records.
- Data is saved in browser `localStorage` and remains compatible with existing saved records.
