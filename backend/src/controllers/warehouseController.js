import {
  getPallets,
  suggestPalletPosition,
  addPallet,
  removePallet,
} from '../services/warehouseService.js';

export function listPallets(_req, res) {
  res.json({ pallets: getPallets() });
}

export function suggestPosition(req, res) {
  const { weight } = req.body || {};
  const suggestion = suggestPalletPosition(weight);
  res.json(suggestion);
}

export function createPallet(req, res) {
  const pallet = addPallet(req.body || {});
  res.status(201).json({ pallet, pallets: getPallets() });
}

export function deletePallet(req, res) {
  const deleted = removePallet(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Pallet not found' });
  }
  return res.json({ ok: true, pallets: getPallets() });
}
