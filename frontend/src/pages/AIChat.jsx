import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import Header from '../components/layout/Header';
import { useSimStore } from '../stores/appStore';
import { apiClient } from '../services/apiClient';
import { formatTime } from '../utils/formatters';
import { Bot, Send, User, Trash2, Lightbulb } from 'lucide-react';

function localGenerateResponse(question, vs) {
  const q = question.toLowerCase();
  if (!vs) return 'No vehicle data available. Please ensure the simulation is running.';

  const { vehicle, risk, imu, loadCells, obd, road, gps } = vs;
  const totalLoad = loadCells?.reduce((s, c) => s + c.weight, 0) || 0;

  if (q.includes('risk') || q.includes('danger') || q.includes('safe')) {
    return (
      `**Current Risk Assessment for ${vehicle.plateNumber}:**\n\n` +
      `Overall risk: **${risk.overall}%** (${risk.level.toUpperCase()})\n\n` +
      `• Rollover risk: ${risk.rollover}%\n` +
      `• Overload risk: ${risk.overload}%\n` +
      `• Speed compliance: ${risk.speedCompliance}%\n\n` +
      (risk.factors.length > 0 ? `**Primary factors:**\n${risk.factors.map((f) => `• ${f}`).join('\n')}\n\n` : '') +
      `**Recommended action:** ${
        risk.level === 'critical'
          ? `Reduce speed to ${risk.recommendedSpeed} km/h immediately.`
          : risk.level === 'warning'
            ? `Maintain ${risk.recommendedSpeed} km/h and monitor load.`
            : 'Continue safely at current speed.'
      }`
    );
  }

  if (q.includes('load') || q.includes('weight') || q.includes('cargo')) {
    const cells = loadCells || [];
    return (
      `**Load Distribution for ${vehicle.plateNumber}:**\n\n` +
      `Total load: **${(totalLoad / 1000).toFixed(2)}t**\n\n` +
      cells.map((c) => `• ${c.label}: ${c.weight.toLocaleString()} kg (${c.percentage.toFixed(1)}%) — ${c.status.toUpperCase()}`).join('\n')
    );
  }

  return (
    `I'm the CargoSense AI Assistant powered by Qwen 2.5-3B via Groq & LangGraph.\n\n` +
    `For vehicle **${vehicle.plateNumber}**, here's a quick status:\n\n` +
    `• Speed: ${vehicle.speed} km/h | Risk: ${risk.overall}% (${risk.level})\n` +
    `• Total load: ${(totalLoad / 1000).toFixed(2)}t | Fuel: ${Math.round(vehicle.fuel)}%\n` +
    `• Engine: ${obd.engineTemp.toFixed(0)}°C | Battery: ${obd.batteryVoltage.toFixed(2)}V | GPS: ${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)} | Roll: ${imu.roll.toFixed(1)}° | Limit: ${road.speedLimit} km/h`
  );
}

const SUGGESTIONS = [
  'What is causing high risk?',
  'When should maintenance be done?',
  'Why did speed recommendation change?',
  'Is the cargo load balanced?',
  "What's my current fuel status?",
  'Show me GPS coordinates',
];

export default function AIChat() {
  const { vehicles, selectedVehicleId } = useSimStore();
  const vs = vehicles[selectedVehicleId] || Object.values(vehicles)[0];
  const [messages, setMessages] = useState([
    {
      id: '0',
      role: 'assistant',
      content:
        "Hello! I'm the CargoSense AI assistant. I can analyze your vehicle's real-time sensor data and answer questions about risk, load, maintenance, navigation, and more. What would you like to know?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef(null);

  const send = async (text) => {
    const q = text || input.trim();
    if (!q) return;
    const userMsg = { id: Date.now().toString(), role: 'user', content: q, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const [res] = await Promise.all([
        apiClient.sendAiChat(q, vs?.vehicle?.id),
        new Promise((r) => setTimeout(r, 450)),
      ]);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: res.reply,
          timestamp: res.timestamp || new Date(),
        },
      ]);
    } catch {
      await new Promise((r) => setTimeout(r, 500));
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: localGenerateResponse(q, vs),
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const renderContent = (content) => {
    return content.split('\n').map((line, i) => {
      if (line.startsWith('**') && line.endsWith('**')) {
        return (
          <div key={i} className="font-bold text-[var(--foreground)] mt-2 mb-1">
            {line.replace(/\*\*/g, '')}
          </div>
        );
      }
      if (line.includes('**')) {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <div key={i} className="text-[12px] text-[var(--foreground)] leading-relaxed">
            {parts.map((p, j) => (p.startsWith('**') ? <strong key={j}>{p.replace(/\*\*/g, '')}</strong> : p))}
          </div>
        );
      }
      if (line.startsWith('•')) {
        return (
          <div key={i} className="text-[12px] text-[var(--foreground)] leading-relaxed pl-2">
            {line}
          </div>
        );
      }
      if (line === '') return <div key={i} className="h-1" />;
      return (
        <div key={i} className="text-[12px] text-[var(--foreground)] leading-relaxed">
          {line}
        </div>
      );
    });
  };

  return (
    <div className="flex flex-col h-full">
      <Header title="AI Chat" subtitle="LangGraph + Qwen 2.5-3B · Ask anything about your fleet" />
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  msg.role === 'assistant' ? 'bg-[var(--primary)]' : 'bg-[var(--secondary)]'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <Bot size={16} className="text-[var(--primary-foreground)]" />
                ) : (
                  <User size={16} className="text-[var(--foreground)]" />
                )}
              </div>
              <div
                className={`max-w-[80%] rounded-2xl p-4 ${
                  msg.role === 'assistant'
                    ? 'bg-[var(--card)] border border-[var(--border)] rounded-tl-sm'
                    : 'bg-[var(--primary)] rounded-tr-sm'
                }`}
              >
                <div className={msg.role === 'user' ? 'text-[var(--primary-foreground)] text-[13px] font-medium' : ''}>
                  {msg.role === 'assistant' ? renderContent(msg.content) : msg.content}
                </div>
                <div className={`text-[9px] mt-2 ${msg.role === 'user' ? 'text-[var(--primary-foreground)]/75' : 'text-[var(--muted-foreground)]'}`}>
                  {formatTime(msg.timestamp)}
                </div>
              </div>
            </motion.div>
          ))}
          {isTyping && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-[var(--primary)] flex items-center justify-center shrink-0">
                <Bot size={16} className="text-[var(--primary-foreground)]" />
              </div>
              <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl rounded-tl-sm p-4">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      animate={{ scaleY: [1, 2, 1] }}
                      transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.2 }}
                      className="w-1.5 h-1.5 bg-[var(--primary)] rounded-full"
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="px-5 pb-2">
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--muted)] text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)] transition-all"
              >
                <Lightbulb size={10} className="text-[var(--primary)]" />
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 border-t border-[var(--border)]">
          <div className="flex gap-3">
            <button
              onClick={() => setMessages([messages[0]])}
              className="w-9 h-9 rounded-xl bg-[var(--muted)] flex items-center justify-center text-[var(--muted-foreground)] hover:text-red-400 hover:bg-red-400/10 transition-colors"
            >
              <Trash2 size={15} />
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
              placeholder="Ask about your fleet, risk, load, maintenance..."
              className="flex-1 h-9 px-4 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] transition-colors"
            />
            <button
              onClick={() => send()}
              disabled={!input.trim() || isTyping}
              className="w-9 h-9 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              <Send size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
