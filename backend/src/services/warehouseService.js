import { INITIAL_PALLETS } from '../data/seedData.js';

const MAX_WEIGHT = 30000;

let pallets = [...INITIAL_PALLETS];

function generateBarcode() {
  return `CS-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

export function getPallets() {
  return pallets;
}

export function suggestPalletPosition(newWeight = 0) {
  const positions = ['fl', 'fr', 'rl', 'rr', 'center'];
  const weights = { fl: 0, fr: 0, rl: 0, rr: 0, center: 0 };

  pallets.forEach((p) => {
    if (p.position && p.status === 'loaded') {
      weights[p.position] = (weights[p.position] || 0) + p.weight;
    }
  });

  const sorted = [...positions].sort((a, b) => (weights[a] || 0) - (weights[b] || 0));
  const position = sorted[0] || 'center';

  const labels = {
    fl: 'Front Left',
    fr: 'Front Right',
    rl: 'Rear Left',
    rr: 'Rear Right',
    center: 'Center',
  };

  const totalAfter = pallets
    .filter((p) => p.status === 'loaded')
    .reduce((sum, p) => sum + p.weight, 0) + Number(newWeight || 0);

  return {
    position,
    withinCapacity: totalAfter <= MAX_WEIGHT,
    reason: `${labels[position]} has the lowest load (${((weights[position] || 0) / 1000).toFixed(1)}t). Placing here balances the vehicle's center of gravity.`,
  };
}

export function addPallet({ description, weight, destination, position }) {
  const numericWeight = Number(weight);
  if (!description || !destination || !Number.isFinite(numericWeight) || numericWeight <= 0) {
    const error = new Error('Valid description, destination, and positive weight are required');
    error.statusCode = 400;
    throw error;
  }

  const chosenPosition = position || suggestPalletPosition(numericWeight).position;
  const newPallet = {
    id: Date.now().toString(),
    description: String(description).trim(),
    weight: numericWeight,
    destination: String(destination).trim(),
    barcode: generateBarcode(),
    position: chosenPosition,
    status: 'loaded',
  };

  pallets = [...pallets, newPallet];
  return newPallet;
}

export function removePallet(id) {
  const exists = pallets.some((p) => p.id === id);
  pallets = pallets.filter((p) => p.id !== id);
  return exists;
}
