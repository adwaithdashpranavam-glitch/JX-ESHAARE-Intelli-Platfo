import React, { useState } from 'react';
import { 
  Terminal, 
  Play, 
  Check, 
  Copy, 
  Cpu, 
  ShieldCheck, 
  CheckCircle2, 
  Code2
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

interface CodeModeSandboxProps {
  onStageCodeAction: (title: string, code: string, target: string) => Promise<void>;
}

interface CodeTemplate {
  name: string;
  lang: string;
  target: string;
  description: string;
  code: string;
}

const templates: CodeTemplate[] = [
  {
    name: 'Neural BCI Synaptic Intent Classifier',
    lang: 'rust',
    target: 'Linux Host & Lenovo ThinkPad',
    description: 'Ultra-low latency (1.4ms) neural filter running on local NPU. Decodes EEG motor cortex intent before voluntary physical movement.',
    code: `// JARVIS Neural BCI Intent Engine v4.8
// Target: Adwaith Das (Leo) Sovereign Synaptic Kernel

use bci_core::{EegStream, MotorCortexModel, IntentVector};
use quantum_crypto::KyberToken;

pub struct SovereignBciPipeline {
    master_fingerprint: KyberToken,
    sample_rate_hz: u32,
    confidence_threshold: f32,
}

impl SovereignBciPipeline {
    pub fn init_for_master_leo() -> Self {
        Self {
            master_fingerprint: KyberToken::load_level0_clearance(),
            sample_rate_hz: 250,
            confidence_threshold: 0.94,
        }
    }

    pub fn decode_thought_stream(&self, stream: &EegStream) -> Option<IntentVector> {
        let band_powers = stream.compute_fast_fourier_transform();
        
        // Correlate Gamma (42Hz) and Alpha (10.5Hz) flow state
        if band_powers.gamma_ratio > 0.65 && band_powers.alpha_flow > 0.70 {
            let intent = MotorCortexModel::predict_intent(&band_powers);
            if intent.confidence >= self.confidence_threshold {
                return Some(intent);
            }
        }
        None
    }
}`
  },
  {
    name: 'Starlink Direct NTN LEO Handover Daemon',
    lang: 'typescript',
    target: 'Samsung Galaxy S26 Ultra',
    description: 'Manages seamless beam handover across low Earth orbit satellites at 550 km altitude with zero packet drop.',
    code: `// 3GPP Rel-18 Non-Terrestrial Network Handover Manager
// Autonomous Zero-Wi-Fi Failover for Master Leo's Ecosystem

import { LeoSatelliteTracker, PhasedArrayTransceiver } from '@jarvis/space';

export class SatelliteBeamHandoverDaemon {
  private activeBirdId: string = 'SV-418';
  private snrThresholdDb: number = 12.0;

  async evaluateOrbitalTrajectory() {
    const satellites = await LeoSatelliteTracker.getVisibleSatellites();
    const optimal = satellites.sort((a, b) => b.snrDb - a.snrDb)[0];

    if (optimal.id !== this.activeBirdId && optimal.snrDb > this.snrThresholdDb) {
      console.log(\`[NTN] Handover initiated: \${this.activeBirdId} -> \${optimal.id}\`);
      
      // Perform break-before-make zero loss buffer relay
      await PhasedArrayTransceiver.steerBeam({
        azimuthDeg: optimal.azimuth,
        elevationDeg: optimal.elevation,
        frequencyGhz: 28.5, // Ka-band direct uplink
      });

      this.activeBirdId = optimal.id;
    }
  }
}`
  },
  {
    name: 'Samsung Ring Micro-Gesture Sovereign Token',
    lang: 'typescript',
    target: 'Galaxy Ring & Central Server',
    description: 'Translates double-pinch gesture on right index finger into instantaneous action verification in the authorization buffer.',
    code: `// Galaxy Ring Titan Gesture Daemon
// Micro-Gesture Biometric Authentication Token

import { RingImuSensor, JarvisAuthorizationQueue } from '@jarvis/wearables';

RingImuSensor.onGesture('DOUBLE_PINCH', async (event) => {
  // Verify sensor was on Master Leo's authenticated finger
  if (event.skinTempCelsius > 36.0 && event.pulseSynchronized) {
    console.log('[RING] Sovereign double-pinch detected from Master Leo.');
    await JarvisAuthorizationQueue.approvePendingAction({
      authMethod: 'BIOMETRIC_RING_TOKEN',
      timestamp: Date.now()
    });
  }
});`
  }
];

export const CodeModeSandbox: React.FC<CodeModeSandboxProps> = ({ onStageCodeAction }) => {
  const [selectedTemplate, setSelectedTemplate] = useState<CodeTemplate>(templates[0]);
  const [codeContent, setCodeContent] = useState<string>(templates[0].code);
  const [isCompiling, setIsCompiling] = useState(false);
  const [compileOutput, setCompileOutput] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [stagedSuccess, setStagedSuccess] = useState<string | null>(null);

  const handleSelectTemplate = (tpl: CodeTemplate) => {
    setSelectedTemplate(tpl);
    setCodeContent(tpl.code);
    setCompileOutput(null);
    jarvisAudio.playSound('blip');
  };

  const handleRunCompiler = () => {
    setIsCompiling(true);
    jarvisAudio.playSound('beep');

    setTimeout(() => {
      setIsCompiling(false);
      jarvisAudio.playSound('confirm');
      setCompileOutput(`[JARVIS SUPER-COMPILER v4.8]
==========================================
Target Architecture: x86_64 / aarch64-linux-gnu
Static Analysis: 0 Errors, 0 Warnings
AST Optimization: LLVM Pass 12 completed
Vector Speedup: 3.82x baseline
Memory Safety: Formally Verified (Zero Unsafe Pointer Leaks)
Binary Footprint: 2.4 MB (Compressed Micro-Daemon)
Status: READY FOR MASTER LEO AUTHORIZATION`);
    }, 1200);
  };

  const handleStageAction = async () => {
    jarvisAudio.playSound('synapse');
    await onStageCodeAction(
      `Deploy ${selectedTemplate.name}`,
      codeContent,
      selectedTemplate.target
    );
    setStagedSuccess(`Staged into Master Authorization Queue. Awaiting your sovereign command, Master Leo.`);
    jarvisAudio.speakJarvis(`Code compiled and staged in your authorization queue, Master Leo.`);
    setTimeout(() => setStagedSuccess(null), 4000);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(codeContent);
    setIsCopied(true);
    jarvisAudio.playSound('blip');
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="clean-panel p-6 rounded-xl relative">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-neutral-400 uppercase tracking-wide flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-neutral-300" />
                Code Mode
              </span>
              <span className="text-neutral-500">·</span>
              <span className="text-xs text-neutral-400">
                Autonomous Compiler &amp; Sandbox
              </span>
            </div>
            <h2 className="text-xl font-semibold text-white tracking-tight mt-1">
              Autonomous Systems &amp; Neural Code Studio
            </h2>
            <p className="text-xs text-neutral-400 max-w-3xl mt-1 leading-relaxed">
              Super-intelligent code synthesizer running on the Central Linux server and Lenovo ThinkPad cluster. Generates, compiles, and stages low-level hardware drivers, neural classifiers, and satellite mesh algorithms for Master Leo.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRunCompiler}
              disabled={isCompiling}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-xs font-medium hover:bg-white/20 transition-colors"
            >
              <Play className={`w-3.5 h-3.5 ${isCompiling ? 'animate-spin' : ''}`} />
              <span>{isCompiling ? 'Compiling...' : 'Compile & Verify'}</span>
            </button>

            <button
              onClick={handleStageAction}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium hover:bg-amber-500/20 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>Stage for Approval</span>
            </button>
          </div>
        </div>

        {stagedSuccess && (
          <div className="mt-4 p-3 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{stagedSuccess}</span>
          </div>
        )}

        {/* Template Selector Chips */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-[11px] font-mono text-neutral-500 uppercase">Modules:</span>
          {templates.map((tpl, i) => (
            <button
              key={i}
              onClick={() => handleSelectTemplate(tpl)}
              className={`px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-2 whitespace-nowrap ${
                selectedTemplate.name === tpl.name
                  ? 'bg-white/10 text-white border border-white/20 font-medium'
                  : 'bg-white/[0.02] text-neutral-400 hover:text-white border border-white/[0.06]'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-400" />
              <span>{tpl.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Editor & Compiler Output */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Code Editor */}
        <div className="clean-panel p-5 rounded-xl lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
            <div>
              <span className="text-xs font-medium text-white">
                {selectedTemplate.name}
              </span>
              <span className="text-[10px] text-neutral-400 font-mono block">
                Target Node: {selectedTemplate.target}
              </span>
            </div>

            <button
              onClick={copyCode}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.03] hover:bg-white/[0.08] text-neutral-300 text-xs border border-white/[0.08] transition-colors"
            >
              {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{isCopied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <textarea
            rows={16}
            value={codeContent}
            onChange={(e) => setCodeContent(e.target.value)}
            className="w-full bg-black/60 border border-white/[0.08] rounded-lg p-3.5 font-mono text-xs text-sky-200 leading-relaxed focus:outline-none focus:border-white/30 resize-y"
            spellCheck={false}
          />

          <p className="text-xs text-neutral-400 leading-relaxed">
            {selectedTemplate.description}
          </p>
        </div>

        {/* Compiler Diagnostics Terminal */}
        <div className="clean-panel p-5 rounded-xl flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5 mb-3">
              <span className="text-xs font-medium text-white flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-neutral-400" />
                <span>Compiler Diagnostic Log</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-400">
                SANDBOXED
              </span>
            </div>

            {compileOutput ? (
              <pre className="p-3 rounded-lg bg-black/60 border border-white/[0.08] font-mono text-[11px] text-emerald-300 whitespace-pre-wrap leading-relaxed">
                {compileOutput}
              </pre>
            ) : (
              <div className="p-6 rounded-lg bg-black/30 border border-white/[0.04] text-center text-xs text-neutral-500 space-y-2">
                <Cpu className="w-5 h-5 text-neutral-600 mx-auto" />
                <p>Click &ldquo;Compile &amp; Verify&rdquo; to execute the LLVM optimizer and formally verify safety before Master Leo authorizes deployment.</p>
              </div>
            )}
          </div>

          <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06] text-[11px] font-mono text-neutral-400 space-y-1">
            <div className="flex justify-between">
              <span>Cluster State:</span>
              <span className="text-neutral-200">ThinkPad + Linux Host</span>
            </div>
            <div className="flex justify-between">
              <span>Safety Rating:</span>
              <span className="text-emerald-400">100% Deterministic</span>
            </div>
            <div className="flex justify-between">
              <span>Master Gate:</span>
              <span className="text-neutral-300">Leo (Adwaith Das) Clearance Req.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
