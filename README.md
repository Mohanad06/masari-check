# Masari static page (GitHub Pages)

Static, no server, no API key. Files: index.html, style.css, app.js, logic.js (JS port of riasec.py + pathway_fit.py), data.js (generated from the Python repo), config.js, apps_script/Code.gs.

Parity test (needs Node): `node tests/parity.js` checks logic.js against outputs recorded from the Python code.

Feedback: deploy apps_script/Code.gs as a Web app, put its URL in config.js (FEEDBACK_URL). Empty URL = sending is off.

Sources and method (kept out of the student page on purpose; the result page keeps a short caveat):
- Questions: 18REST short RIASEC measure, PMC6967077, CC BY 4.0. Arabic wording is our translation, not specialist-reviewed.
- Score per type: (sum of 3 answers - 3) / 12 * 100. Ties break in R I A S E C order.
- Pathway link: "Majors by Holland Code", SRJC Petaluma, https://petaluma.santarosa.edu/majors-holland-code (rules and per-major codes in data.js / data/pathway_rules.json). Grouping US majors into the 4 pathways and the overlap rule are ours.
- Pathway names: Egyptian Minister of Education statement on sis.gov.eg.
