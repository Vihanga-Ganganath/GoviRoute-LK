const express = require('express');
const exportHubService = require('../services/exportHubService');

const router = express.Router();

// Async wrapper to forward errors to Express error handler
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

router.get('/health', (req, res) => {
  res.json({
    module: 'export-hub',
    status: 'OK',
    timestamp: new Date().toISOString(),
  });
});

// Metadata: hubs, crops, stakeholders, enums
router.get('/meta', (req, res) => {
  res.json(exportHubService.getMetadata());
});

// Step 1: Farmer Crop Submissions
router.get('/submissions', (req, res) => {
  const data = exportHubService.listSubmissions(req.query);
  res.json({ submissions: data });
});

router.post(
  '/submissions',
  asyncHandler(async (req, res) => {
    const created = await exportHubService.registerCropSubmission(req.body);
    res.status(201).json({
      message: 'Crop harvest registered with status PENDING_QA.',
      submission: created,
    });
  })
);

// Step 2 & 3: QA Verification, Grading, and 1,000 kg Auto-Pooling
router.patch(
  '/submissions/:id/verify',
  asyncHandler(async (req, res) => {
    const result = await exportHubService.verifyAndRouteSubmission(req.params.id, req.body);
    res.json({
      message:
        result.routing === 'LOCAL_DISTRIBUTION'
          ? 'Verified as Grade B and routed to Local Distribution.'
          : 'Verified as Grade A and pooled into Export Hub Lot.',
      ...result,
    });
  })
);

// Step 3 & 4: Export Hub Lots
router.get('/lots', (req, res) => {
  const lots = exportHubService.listLots();
  res.json({ lots });
});

router.get('/lots/:lotId', (req, res) => {
  const lot = exportHubService.getLotById(req.params.lotId);
  res.json({ lot });
});

// Step 4: Buyer Paths & Transparent Payout Split
router.post(
  '/lots/:lotId/sell',
  asyncHandler(async (req, res) => {
    const lot = await exportHubService.sellExportLot(req.params.lotId, req.body);
    res.json({
      message: `Export lot assigned (${lot.status}) and farmer payouts calculated.`,
      lot,
    });
  })
);

// QR Traceability Endpoint
router.get('/trace/:qrToken', (req, res) => {
  const trace = exportHubService.getTraceabilityByQr(req.params.qrToken);
  res.json(trace);
});

// Demo utility: Reset & re-seed sample Sri Lankan data
router.post('/demo/reset', (req, res) => {
  exportHubService.resetDemoData();
  res.json({ message: 'Export Hub demo data reset to initial seed state.' });
});

module.exports = router;
