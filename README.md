# Portal Boundary Desk

A local, browser-only starter for **Cloud Architecture Diagrams and Trust Boundaries**. It runs one synthetic upload and lets you map and check the proposed cloud layout. No installation, account, terminal, or internet connection is required after extraction.

## Start

1. Download the ZIP and extract it fully. Keep `index.html`, `desk.css`, and `desk.js` in the same folder.
2. Open `index.html` in your browser. Choose **Run synthetic upload**. Open **Inspect components and observed hops** and export the inventory.
3. Use that run to fill the diagram. Mark the zone and owner for each component, all four directed hops, both trust boundaries, and two action labels. **Run result check** and correct anything marked Fail.
4. Finish the three notes fields and choose **Print or save as PDF → Save as PDF**. Name it `portal-cloud-evidence.pdf`. Open the saved PDF and check for your diagram, notes, inventory, and passing result log under the same run ID. Upload only that PDF. The inventory TXT is for cross-checking, not a separate submission.

`portal-template.drawio` supplies blank zones and component cards for optional sketching. Make the final selections in the Desk so its PDF records the diagram that was checked. `hint-sheet.md` gives prompts without the answers.

## What this proves

The browser app calls an application handler, queues a synthetic job, then processes and stores a preview in memory. The inventory captures the calls made during that run; cloud zones and owners are declared parts of the model. The checker compares your diagram choices with that run. It does not authenticate anyone or verify a provider network rule. The proposed configuration action is a label, not an applied change. No data is saved in the browser between reloads, so export before closing the tab.

Use only built-in data. Do not put names, real records, passwords, or tokens in your notes.
