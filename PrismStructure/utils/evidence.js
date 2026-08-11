const path = require('path');

const EVIDENCE_DIR = path.join(__dirname, '..', '..', 'execution-evidence', 'screenshots');

async function captureEvidence(page, name) {
  await page.screenshot({ path: path.join(EVIDENCE_DIR, `${name}.png`), fullPage: true });
}

module.exports = { captureEvidence };
