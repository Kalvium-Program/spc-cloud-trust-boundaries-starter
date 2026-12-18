# Portal Boundary Desk

A local, browser-only starter for **Cloud Architecture Diagrams and Trust Boundaries**. It runs one synthetic upload and lets you map and check the proposed cloud layout. No installation, account, terminal, or internet connection is required after extraction.

## Start

1. Download the ZIP and extract it fully. Keep `index.html`, `desk.css`, and `desk.js` in the same folder.
2. Open `index.html` in your browser. Choose **Run synthetic upload**. Open **Inspect components and observed hops** and export the inventory.
3. Use that run to fill the diagram. Mark the zone and owner for each component, all four directed hops, both trust boundaries, and two action labels. **Run result check** and correct anything marked Fail.
4. From the same passing run, save the diagram PNG, inventory TXT, check log, and `notes.md`. Check that all four show the same run ID. Follow the assignment’s upload instructions.

`portal-template.drawio` supplies blank zones and component cards for sketching or working in draw.io where available. If you use draw.io for your final image, mirror the final placements and labels in the Desk for the result check, and include the same run ID on your PNG. `hint-sheet.md` gives prompts without the answers.

## What this proves

The browser app calls an application handler, queues a synthetic job, then processes and stores a preview in memory. The inventory captures the calls made during that run; cloud zones and owners are declared parts of the model. The checker compares your diagram choices with that run. It does not inspect a separately drawn PNG, authenticate anyone, or verify a provider network rule. The proposed configuration action is a label, not an applied change. No data is saved in the browser between reloads, so export before closing the tab.

Use only built-in data. Do not put names, real records, passwords, or tokens in your notes.
