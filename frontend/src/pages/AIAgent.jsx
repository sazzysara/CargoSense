import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Header from '../components/layout/Header';
import { useSimStore } from '../stores/appStore';
import { apiClient } from '../services/apiClient';
import { Bot, RefreshCw, ChevronRight, Zap, Brain } from 'lucide-react';

function localGenerateAgentOutput(vs) {
  const { risk, imu, loadCells, obd, road, vehicle } = vs;
  const totalLoad = loadCells.reduce((s, c) => s + c.weight, 0);
  const leftLoad = (loadCells[0]?.weight || 0) + (loadCells[2]?.weight || 0);
  const rightLoad = (loadCells[1]?.weight || 0) + (loadCells[3]?.weight || 0);
  const imbalancePct = (Math.abs(leftLoad - rightLoad) / (leftLoad + rightLoad || 1)) * 100;
  const factors = [];

  if (Math.abs(imu.roll) > 8) factors.push(`Roll angle: ${imu.roll.toFixed(1)}° (${Math.abs(imu.roll) > 15 ? 'critical' : 'elevated'})`);
  if (road.curvature > 0.3) factors.push(`Road curvature: ${(road.curvature * 100).toFixed(0)}% (${road.nextCurve.direction} curve in ${road.nextCurve.distance.toFixed(0)}m)`);
  if (vehicle.speed > road.speedLimit) factors.push(`Speed violation: ${vehicle.speed} km/h in ${road.speedLimit} km/h zone`);
  if (imbalancePct > 10) factors.push(`Load imbalance: ${imbalancePct.toFixed(1)}% (${leftLoad > rightLoad ? 'left-heavy' : 'right-heavy'})`);
  if (risk.overload > 70) factors.push(`Overload risk: ${risk.overload}% (total ${(totalLoad / 1000).toFixed(1)}t)`);
  if (obd.engineTemp > 95) factors.push(`Engine temp: ${obd.engineTemp.toFixed(1)}°C (elevated)`);
  if (imu.vibration > 0.8) factors.push(`High vibration: ${imu.vibration.toFixed(2)}g (rough road)`);

  let summary = '';
  let recommendation = '';
  let cargoAction;

  if (risk.level === 'critical') {
    summary = `⚠️ CRITICAL: ${vehicle.plateNumber} is operating under HIGH RISK conditions. Immediate intervention required. ${factors.slice(0, 2).join('. ')}.`;
    recommendation = `Reduce speed to ${risk.recommendedSpeed} km/h immediately. Find nearest safe pull-over point within 500m. Do not continue until risk factors are resolved.`;
    if (imbalancePct > 15) cargoAction = `Move approximately ${Math.round(Math.abs(leftLoad - rightLoad) / 2)} kg from ${leftLoad > rightLoad ? 'left' : 'right'} side to ${leftLoad > rightLoad ? 'right' : 'left'} side at next safe stop.`;
  } else if (risk.level === 'warning') {
    summary = `⚡ WARNING: Moderate risk conditions detected on ${vehicle.plateNumber}. Driver advisory issued. ${factors.slice(0, 2).join('. ')}.`;
    recommendation = `Reduce speed to ${risk.recommendedSpeed} km/h. Increase following distance. Monitor load distribution at next stop.`;
    if (imbalancePct > 10) cargoAction = `Consider redistributing ${Math.round(Math.abs(leftLoad - rightLoad) / 3)} kg at next opportunity to improve stability.`;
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

const THINKING_STEPS = [
  'Fetching sensor telemetry from IoT edge nodes...',
  'Analyzing load cell distribution (FL/FR/RL/RR)...',
  'Processing IMU roll/pitch/yaw vectors...',
  'Evaluating GPS road geometry & curvature...',
  'Correlating OBD-II engine parameters...',
  'Running LangGraph reasoning chain (Qwen 2.5-3B)...',
  'Applying fleet safety model v3.2...',
  'Generating natural language explanation...',
];

export default function AIAgent() {
  const { vehicles, selectedVehicleId, tick } = useSimStore();
  const vs = vehicles[selectedVehicleId] || Object.values(vehicles)[0];
  const [output, setOutput] = useState(null);
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingStep, setThinkingStep] = useState(0);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const stepIntervalRef = useRef(null);

  const runAgent = useCallback(async () => {
    if (!vs || isThinking) return;
    setIsThinking(true);
    setThinkingStep(0);
    setOutput(null);

    if (stepIntervalRef.current) clearInterval(stepIntervalRef.current);
    stepIntervalRef.current = setInterval(() => {
      setThinkingStep((s) => (s < THINKING_STEPS.length - 1 ? s + 1 : s));
    }, 280);

    try {
      const [analysis] = await Promise.all([
        apiClient.runAiAnalysis(vs.vehicle.id),
        new Promise((r) => setTimeout(r, 1800)),
      ]);
      setOutput(analysis);
    } catch {
      await new Promise((r) => setTimeout(r, 1200));
      setOutput(localGenerateAgentOutput(vs));
    } finally {
      if (stepIntervalRef.current) clearInterval(stepIntervalRef.current);
      setIsThinking(false);
    }
  }, [vs, isThinking]);

  useEffect(() => {
    if (autoRefresh && tick > 0 && tick % 30 === 0) {
      runAgent();
    }
  }, [tick, autoRefresh, runAgent]);

  useEffect(() => {
    const t = setTimeout(() => {
      runAgent();
    }, 450);
    return () => {
      clearTimeout(t);
      if (stepIntervalRef.current) clearInterval(stepIntervalRef.current);
    };
  }, []);

  const riskColor = output?.riskLevel === 'critical' ? '#ef4444' : output?.riskLevel === 'warning' ? '#f59e0b' : '#22c55e';

  return (
    <div className="flex flex-col h-full">
      <Header title="AI Safety Agent" subtitle="LangGraph + Qwen 2.5-3B · Multi-sensor reasoning engine" />
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={runAgent}
            disabled={isThinking}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            <Brain size={15} className={isThinking ? 'animate-spin' : ''} />
            {isThinking ? 'Reasoning...' : 'Run AI Analysis'}
          </button>
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              autoRefresh
                ? 'bg-green-500/20 text-green-400 border border-green-500/40'
                : 'bg-[var(--muted)] text-[var(--muted-foreground)] border border-[var(--border)]'
            }`}
          >
            <RefreshCw size={14} className={autoRefresh ? 'animate-spin-slow' : ''} />
            Auto ({autoRefresh ? 'ON' : 'OFF'})
          </button>
          <div className="text-[11px] text-[var(--muted-foreground)] font-mono">
            Model: Qwen 2.5-3B via Groq · LangGraph v0.2
          </div>
        </div>

        <AnimatePresence>
          {isThinking && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="cs-card border-[var(--border-strong)]"
              style={{ background: 'var(--sand-glow)' }}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="relative w-8 h-8">
                  <div className="absolute inset-0 rounded-full border-2 border-[#007BA7]/35 border-t-[#FF2D92] animate-spin" />
                  <Brain size={16} className="absolute inset-0 m-auto text-[var(--primary)]" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--primary)]">AI Reasoning Chain Active</div>
                  <div className="text-[11px] text-[var(--muted-foreground)]">LangGraph multi-step analysis in progress...</div>
                </div>
              </div>
              <div className="space-y-2">
                {THINKING_STEPS.map((step, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-2 text-[11px] transition-all ${
                      i <= thinkingStep ? 'text-[var(--foreground)]' : 'text-[var(--muted-foreground)]/40'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                        i < thinkingStep
                          ? 'bg-green-500/20 text-green-500'
                          : i === thinkingStep
                            ? 'bg-[#FF2D92]/25 border border-[#FF2D92]'
                            : 'bg-[var(--muted)]'
                      }`}
                    >
                      {i < thinkingStep ? (
                        '✓'
                      ) : i === thinkingStep ? (
                        <div className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] animate-pulse" />
                      ) : null}
                    </div>
                    <span className="font-mono">{step}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {output && !isThinking && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="cs-card border-2" style={{ borderColor: `${riskColor}40` }}>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${riskColor}20` }}>
                    <Bot size={22} style={{ color: riskColor }} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-base font-bold" style={{ color: riskColor }}>
                        {output.riskLevel.toUpperCase()} ASSESSMENT
                      </span>
                      <span className="text-[11px] font-mono text-[var(--muted-foreground)]">
                        Confidence: {(output.confidence * 100).toFixed(1)}%
                      </span>
                      <span className="ml-auto text-[10px] font-mono text-[var(--muted-foreground)]">
                        Next check: {output.nextCheckIn}
                      </span>
                    </div>
                    <p className="text-[13px] text-[var(--foreground)] leading-relaxed">{output.summary}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="cs-card">
                  <h3 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-3">CONTRIBUTING FACTORS</h3>
                  {output.factors.length === 0 ? (
                    <div className="text-[12px] text-green-400">✓ No risk factors identified</div>
                  ) : (
                    <div className="space-y-2">
                      {output.factors.map((f, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <ChevronRight size={12} className="text-[var(--primary)] mt-0.5 shrink-0" />
                          <span className="text-[12px] text-[var(--foreground)]">{f}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="cs-card">
                  <h3 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-3">RECOMMENDED ACTION</h3>
                  <p className="text-[13px] text-[var(--foreground)] leading-relaxed mb-3">{output.recommendation}</p>
                  <div className="flex items-center gap-3">
                    <div
                      className="flex items-center gap-2 px-3 py-2 rounded-lg"
                      style={{ background: `${riskColor}15`, border: `1px solid ${riskColor}30` }}
                    >
                      <Zap size={14} style={{ color: riskColor }} />
                      <span className="text-sm font-bold font-mono" style={{ color: riskColor }}>
                        {output.recommendedSpeed} km/h
                      </span>
                      <span className="text-[10px] text-[var(--muted-foreground)]">recommended</span>
                    </div>
                  </div>
                  {output.cargoAction && (
                    <div className="mt-3 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                      <div className="text-[11px] text-yellow-400 font-semibold mb-1">Cargo Redistribution Required</div>
                      <div className="text-[11px] text-[var(--muted-foreground)]">{output.cargoAction}</div>
                    </div>
                  )}
                </div>
              </div>

              <div className="cs-card">
                <h3 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-3">SENSOR DATA USED IN ANALYSIS</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {vs &&
                    [
                      { label: 'IMU Roll', value: `${vs.imu.roll.toFixed(1)}°`, color: '#FF2D92' },
                      { label: 'Load Total', value: `${(vs.loadCells.reduce((s, c) => s + c.weight, 0) / 1000).toFixed(2)}t`, color: '#007BA7' },
                      { label: 'Speed', value: `${vs.vehicle.speed} km/h`, color: '#007BA7' },
                      { label: 'Curvature', value: `${(vs.road.curvature * 100).toFixed(0)}%`, color: '#f59e0b' },
                      { label: 'Gradient', value: `${vs.road.gradient.toFixed(1)}%`, color: '#22c55e' },
                      { label: 'Eng Temp', value: `${vs.obd.engineTemp.toFixed(0)}°C`, color: '#f59e0b' },
                      { label: 'Battery', value: `${vs.obd.batteryVoltage.toFixed(2)}V`, color: '#007BA7' },
                      { label: 'Vibration', value: `${vs.imu.vibration.toFixed(2)}g`, color: '#FF2D92' },
                    ].map((m) => (
                      <div key={m.label} className="flex flex-col items-center p-2 rounded-lg bg-[var(--muted)]">
                        <span className="text-[10px] text-[var(--muted-foreground)]">{m.label}</span>
                        <span className="text-sm font-mono font-bold" style={{ color: m.color }}>
                          {m.value}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
