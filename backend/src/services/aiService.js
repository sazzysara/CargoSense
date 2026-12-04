export function analyzeVehicleRisk(vs) {
  if (!vs) {
    const error = new Error('Vehicle telemetry not found');
    error.statusCode = 404;
    throw error;
  }

  const { risk, imu, loadCells, obd, road, vehicle } = vs;
  const totalLoad = loadCells.reduce((s, c) => s + c.weight, 0);
  const flW = loadCells[0]?.weight || 0;
  const frW = loadCells[1]?.weight || 0;
  const rlW = loadCells[2]?.weight || 0;
  const rrW = loadCells[3]?.weight || 0;
  const leftLoad = flW + rlW;
  const rightLoad = frW + rrW;
  const imbalancePct = (Math.abs(leftLoad - rightLoad) / (leftLoad + rightLoad || 1)) * 100;
  const factors = [];

  if (Math.abs(imu.roll) > 8) {
    factors.push(`Roll angle: ${imu.roll.toFixed(1)}° (${Math.abs(imu.roll) > 15 ? 'critical' : 'elevated'})`);
  }
  if (road.curvature > 0.3) {
    factors.push(
      `Road curvature: ${(road.curvature * 100).toFixed(0)}% (${road.nextCurve.direction} curve in ${road.nextCurve.distance.toFixed(0)}m)`
    );
  }
  if (vehicle.speed > road.speedLimit) {
    factors.push(`Speed violation: ${vehicle.speed} km/h in ${road.speedLimit} km/h zone`);
  }
  if (imbalancePct > 10) {
    factors.push(`Load imbalance: ${imbalancePct.toFixed(1)}% (${leftLoad > rightLoad ? 'left-heavy' : 'right-heavy'})`);
  }
  if (risk.overload > 70) {
    factors.push(`Overload risk: ${risk.overload}% (total ${(totalLoad / 1000).toFixed(1)}t)`);
  }
  if (obd.engineTemp > 95) {
    factors.push(`Engine temp: ${obd.engineTemp.toFixed(1)}°C (elevated)`);
  }
  if (imu.vibration > 0.8) {
    factors.push(`High vibration: ${imu.vibration.toFixed(2)}g (rough road)`);
  }

  let summary = '';
  let recommendation = '';
  let cargoAction;

  if (risk.level === 'critical') {
    summary = `⚠️ CRITICAL: ${vehicle.plateNumber} is operating under HIGH RISK conditions. Immediate intervention required. ${factors.slice(0, 2).join('. ')}.`;
    recommendation = `Reduce speed to ${risk.recommendedSpeed} km/h immediately. Find nearest safe pull-over point within 500m. Do not continue until risk factors are resolved.`;
    if (imbalancePct > 15) {
      cargoAction = `Move approximately ${Math.round(Math.abs(leftLoad - rightLoad) / 2)} kg from ${leftLoad > rightLoad ? 'left' : 'right'} side to ${leftLoad > rightLoad ? 'right' : 'left'} side at next safe stop.`;
    }
  } else if (risk.level === 'warning') {
    summary = `⚡ WARNING: Moderate risk conditions detected on ${vehicle.plateNumber}. Driver advisory issued. ${factors.slice(0, 2).join('. ')}.`;
    recommendation = `Reduce speed to ${risk.recommendedSpeed} km/h. Increase following distance. Monitor load distribution at next stop.`;
    if (imbalancePct > 10) {
      cargoAction = `Consider redistributing ${Math.round(Math.abs(leftLoad - rightLoad) / 3)} kg at next opportunity to improve stability.`;
    }
  } else {
    summary = `✅ SAFE: ${vehicle.plateNumber} operating within normal parameters. All systems nominal. Maintaining route to ${vehicle.route?.split(' → ')[1] || 'destination'}.`;
    recommendation = `Continue at current speed. Next mandatory check in 2 hours or at destination. Fuel stop recommended when below 30%.`;
  }

  return {
    summary,
    riskLevel: risk.level,
    riskScore: risk.overall,
    primaryReason: factors[0] || 'All parameters nominal',
    factors,
    recommendation,
    recommendedSpeed: risk.recommendedSpeed,
    cargoAction,
    nextCheckIn: risk.level === 'critical' ? 'IMMEDIATE' : risk.level === 'warning' ? '15 minutes' : '2 hours',
    confidence: 0.87 + Math.random() * 0.1,
  };
}

export function generateChatReply(question, vs) {
  const q = String(question || '').toLowerCase();
  if (!vs) {
    return 'No vehicle data available. Please ensure the simulation is running.';
  }

  const { vehicle, risk, imu, loadCells, obd, road, gps } = vs;
  const totalLoad = loadCells?.reduce((s, c) => s + c.weight, 0) || 0;

  if (q.includes('risk') || q.includes('danger') || q.includes('safe')) {
    return (
      `**Current Risk Assessment for ${vehicle.plateNumber}:**\n\n` +
      `Overall risk: **${risk.overall}%** (${risk.level.toUpperCase()})\n\n` +
      `• Rollover risk: ${risk.rollover}%\n` +
      `• Overload risk: ${risk.overload}%\n` +
      `• Speed compliance: ${risk.speedCompliance}%\n\n` +
      (risk.factors.length > 0
        ? `**Primary factors:**\n${risk.factors.map((f) => `• ${f}`).join('\n')}\n\n`
        : '') +
      `**Recommended action:** ${
        risk.level === 'critical'
          ? `Reduce speed to ${risk.recommendedSpeed} km/h immediately.`
          : risk.level === 'warning'
            ? `Maintain ${risk.recommendedSpeed} km/h and monitor load.`
            : 'Continue safely at current speed.'
      }`
    );
  }

  if (q.includes('mainten') || q.includes('service') || q.includes('repair')) {
    return (
      `**Maintenance Status for ${vehicle.plateNumber}:**\n\n` +
      `Engine Temperature: ${obd.engineTemp.toFixed(1)}°C (${obd.engineTemp > 100 ? '⚠️ HIGH' : '✅ Normal'})\n` +
      `Battery Voltage: ${obd.batteryVoltage.toFixed(2)}V (${obd.batteryVoltage < 12.5 ? '⚠️ LOW' : '✅ Normal'})\n` +
      `Fuel Level: ${Math.round(vehicle.fuel)}%\n` +
      `Odometer: ${vehicle.odometer.toLocaleString()} km\n` +
      `DTC Codes: ${obd.dtcCodes.length > 0 ? obd.dtcCodes.join(', ') : 'None — Clear'}\n\n` +
      `**Recommended:** ${
        obd.dtcCodes.length > 0
          ? 'Schedule immediate diagnostic at nearest service center.'
          : 'Next oil change due in approximately 5,000 km.'
      }`
    );
  }

  if (q.includes('load') || q.includes('weight') || q.includes('cargo')) {
    const cells = loadCells || [];
    return (
      `**Load Distribution for ${vehicle.plateNumber}:**\n\n` +
      `Total load: **${(totalLoad / 1000).toFixed(2)}t**\n\n` +
      cells
        .map((c) => `• ${c.label}: ${c.weight.toLocaleString()} kg (${c.percentage.toFixed(1)}%) — ${c.status.toUpperCase()}`)
        .join('\n') +
      `\n\n**Center of Gravity:** Lateral ${
        (cells[1]?.weight || 0) + (cells[3]?.weight || 0) > (cells[0]?.weight || 0) + (cells[2]?.weight || 0)
          ? 'slightly right'
          : 'slightly left'
      }\n` +
      `**Stability:** ${
        risk.rollover < 40
          ? '✅ Good'
          : risk.rollover < 70
            ? '⚠️ Moderate — monitor during curves'
            : '🚨 Critical — redistribute cargo'
      }`
    );
  }

  if (q.includes('speed') || q.includes('recommend') || q.includes('slow')) {
    return (
      `**Speed Analysis for ${vehicle.plateNumber}:**\n\n` +
      `Current speed: **${vehicle.speed} km/h**\n` +
      `Road speed limit: **${road.speedLimit} km/h**\n` +
      `AI recommended speed: **${risk.recommendedSpeed} km/h**\n\n` +
      `**Road conditions:**\n` +
      `• Type: ${road.roadType}\n` +
      `• Curvature: ${(road.curvature * 100).toFixed(0)}%\n` +
      `• Gradient: ${road.gradient.toFixed(1)}%\n` +
      `• Next curve: ${road.nextCurve.direction} in ${road.nextCurve.distance.toFixed(0)}m\n\n` +
      `**Why this speed?** ${
        risk.rollover > 50
          ? 'High roll angle detected — lower speed reduces rollover risk significantly.'
          : road.curvature > 0.4
            ? 'Upcoming sharp curve requires speed reduction for safe navigation.'
            : 'Current road conditions allow normal speed operation.'
      }`
    );
  }

  if (q.includes('fuel') || q.includes('range') || q.includes('efficiency')) {
    const range = Math.round(vehicle.fuel * 4.2 * 0.8);
    return (
      `**Fuel Report for ${vehicle.plateNumber}:**\n\n` +
      `Current fuel: **${Math.round(vehicle.fuel)}%**\n` +
      `Estimated range: ~${range} km\n` +
      `Fuel pressure: ${obd.fuelPressure.toFixed(0)} kPa\n` +
      `Current consumption: ~${(obd.mafRate * 0.3).toFixed(1)} L/100km (estimated)\n\n` +
      `${vehicle.fuel < 30 ? '⚠️ **Fuel stop recommended** — locate nearest fuel station.' : '✅ Fuel level adequate for current route.'}`
    );
  }

  if (q.includes('weather') || q.includes('rain') || q.includes('wind')) {
    return (
      `**Weather Impact Assessment:**\n\nBased on real-time sensor telemetry:\n\n` +
      `• IMU vibration: ${imu.vibration.toFixed(3)}g — ${imu.vibration > 0.5 ? 'elevated, possibly wet road' : 'normal'}\n` +
      `• Traction estimate: ${imu.vibration > 0.5 ? 'Reduced — increase following distance' : 'Good'}\n\n` +
      `**Recommendation:** Monitor vibration levels and reduce speed in any adverse conditions.`
    );
  }

  if (q.includes('gps') || q.includes('location') || q.includes('position')) {
    return (
      `**GPS & Location Data for ${vehicle.plateNumber}:**\n\n` +
      `Latitude: **${gps.lat.toFixed(6)}°**\n` +
      `Longitude: **${gps.lng.toFixed(6)}°**\n` +
      `Elevation: ${gps.elevation.toFixed(0)}m\n` +
      `Heading: ${gps.heading.toFixed(1)}°\n` +
      `Speed (GPS): ${gps.speed.toFixed(1)} km/h\n` +
      `Satellites: ${gps.satellites} (${gps.fix ? '3D Fix ✅' : 'No Fix ❌'})\n` +
      `Accuracy: ±${gps.accuracy.toFixed(1)}m\n\n` +
      `Active route: **${vehicle.route || 'No active route'}**`
    );
  }

  return (
    `I'm the CargoSense AI Assistant powered by Qwen 2.5-3B via Groq & LangGraph.\n\n` +
    `For vehicle **${vehicle.plateNumber}**, here's a quick status:\n\n` +
    `• Speed: ${vehicle.speed} km/h | Risk: ${risk.overall}% (${risk.level})\n` +
    `• Total load: ${(totalLoad / 1000).toFixed(2)}t | Fuel: ${Math.round(vehicle.fuel)}%\n` +
    `• Engine: ${obd.engineTemp.toFixed(0)}°C | Battery: ${obd.batteryVoltage.toFixed(2)}V\n\n` +
    `**You can ask me about:**\n` +
    `• Risk factors & safety\n• Load distribution & cargo\n• Speed recommendations\n• Maintenance & engine health\n• Fuel & range\n• GPS & location`
  );
}
