import { fleetService } from '../services/fleetService.js';
import { analyzeVehicleRisk, generateChatReply } from '../services/aiService.js';

export function runRiskAnalysis(req, res) {
  const { vehicleId } = req.body || {};
  const vs = fleetService.getVehicle(vehicleId);
  const analysis = analyzeVehicleRisk(vs);
  res.json(analysis);
}

export function chatWithAssistant(req, res) {
  const { question, vehicleId } = req.body || {};
  const vs = fleetService.getVehicle(vehicleId);
  const reply = generateChatReply(question, vs);
  res.json({
    reply,
    timestamp: new Date().toISOString(),
  });
}
