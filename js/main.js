/* ============================================
   Allan Deviation Stability Calculator
   Module 1: Predictor (Known σ₁s → predict future)
   Module 2: Reverse Calculator (Target → required σ₁s)
   Module 3: Log-Log Plot + Machine Comparison
   ============================================ */

// ========== Constants ==========
const TIME_POINTS = [
  { label: '1 Hour', seconds: 3600, display: '3,600 s' },
  { label: '1 Day', seconds: 86400, display: '86,400 s' },
  { label: '1 Week', seconds: 604800, display: '604,800 s' }
];

// ========== Module 1: Predictor ==========
function calculateStability() {
  const sigma1s = parseFloat(document.getElementById('sigma1s').value);
  const dutyCycle = parseFloat(document.getElementById('dutyCycle').value) / 100;
  
  if (isNaN(sigma1s) || sigma1s <= 0 || isNaN(dutyCycle) || dutyCycle <= 0 || dutyCycle > 1) {
    clearPredictionResults();
    return;
  }
  
  // Update effective integration time display
  const effTimeInfo = document.getElementById('effTimeInfo');
  effTimeInfo.innerHTML = `有效积分时间公式: τ_eff = τ_wall × d = τ_wall × ${(dutyCycle * 100).toFixed(0)}%`;
  
  // Calculate for each time point
  TIME_POINTS.forEach(point => {
    const sigmaY = sigma1s / Math.sqrt(point.seconds * dutyCycle);
    const effTau = point.seconds * dutyCycle;
    
    document.getElementById(`pred-${point.label.replace(' ', '-')}`).textContent = formatSci(sigmaY);
    document.getElementById(`effTau-${point.label.replace(' ', '-')}`).textContent = formatTime(effTau);
  });
  
  // Update 1s reference
  document.getElementById('ref1s').textContent = formatSci(sigma1s);
  
  // Draw plot
  drawPlot(sigma1s, dutyCycle, null, null);
}

function formatSci(num) {
  if (num === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(num)));
  if (exp >= -4 && exp <= -1) {
    return num.toExponential(2);
  } else if (exp >= 0) {
    return num.toFixed(2);
  } else {
    return num.toExponential(2);
  }
}

function formatTime(seconds) {
  if (seconds >= 86400 * 7) {
    return (seconds / 86400 / 7).toFixed(1) + ' w';
  } else if (seconds >= 86400) {
    return (seconds / 86400).toFixed(1) + ' d';
  } else if (seconds >= 3600) {
    return (seconds / 3600).toFixed(1) + ' h';
  } else {
    return seconds.toFixed(0) + ' s';
  }
}

function clearPredictionResults() {
  TIME_POINTS.forEach(point => {
    document.getElementById(`pred-${point.label.replace(' ', '-')}`).textContent = '—';
  });
}

// ========== Module 2: Reverse Calculator ==========
function calculateReverse() {
  const target = parseFloat(document.getElementById('targetStability').value);
  const duration = document.getElementById('targetDuration').value;
  const dutyCycle = parseFloat(document.getElementById('revDutyCycle').value) / 100;
  
  if (isNaN(target) || target <= 0 || isNaN(dutyCycle) || dutyCycle <= 0 || dutyCycle > 1) {
    document.getElementById('requiredSigma').textContent = '—';
    document.getElementById('revEffTime').textContent = '—';
    return;
  }
  
  // Parse duration to seconds
  let T;
  switch (duration) {
    case '1h': T = 3600; break;
    case '1d': T = 86400; break;
    case '1w': T = 604800; break;
    case '1m': T = 2592000; break;
    default: T = 604800;
  }
  
  // Formula: σ₁s = σ_target × √(T × d)
  const sigma1s = target * Math.sqrt(T * dutyCycle);
  const effTau = T * dutyCycle;
  
  document.getElementById('requiredSigma').textContent = formatSci(sigma1s);
  document.getElementById('revEffTime').textContent = formatTime(effTau);
  document.getElementById('revFormula').textContent = 
    `σ₁s = ${formatSci(target)} × √(${formatTime(T)} × ${(dutyCycle * 100).toFixed(0)}%) = ${formatSci(sigma1s)}`;
}

// ========== Module 3: Log-Log Plot ==========
function drawPlot(sigma1s, dutyCycle, sigma1sB, dutyCycleB) {
  const svg = document.getElementById('plotSvg');
  
  // SVG dimensions
  const width = svg.clientWidth || 340;
  const height = 220;
  const padding = { top: 20, right: 20, bottom: 40, left: 50 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  
  // Data range (log scale)
  const tauMin = 1;
  const tauMax = 1e7; // ~100 days
  const sigmaMin = 1e-19;
  const sigmaMax = 1e-4;
  
  // Coordinate transform functions
  const xScale = (logTau) => padding.left + (logTau - Math.log10(tauMin)) / (Math.log10(tauMax) - Math.log10(tauMin)) * plotWidth;
  const yScale = (logSigma) => padding.top + (Math.log10(sigmaMax) - logSigma) / (Math.log10(sigmaMax) - Math.log10(sigmaMin)) * plotHeight;
  
  // Generate path data
  const generatePath = (sigma1s, dutyCycle, color, dashed) => {
    let path = '';
    const points = [];
    
    for (let logTau = 0; logTau <= 7; logTau += 0.1) {
      const tau = Math.pow(10, logTau);
      const sigma = sigma1s / Math.sqrt(tau * dutyCycle);
      const logSigma = Math.log10(sigma);
      
      if (logSigma >= Math.log10(sigmaMin) && logSigma <= Math.log10(sigmaMax)) {
        const x = xScale(logTau);
        const y = yScale(logSigma);
        points.push({ x, y });
      }
    }
    
    if (points.length > 0) {
      path = `M ${points[0].x} ${points[0].y}`;
      for (let i = 1; i < points.length; i++) {
        path += ` L ${points[i].x} ${points[i].y}`;
      }
    }
    
    return path;
  };
  
  // Generate grid lines
  let gridSvg = '';
  
  // Vertical grid lines (tau)
  [1, 10, 100, 1000, 10000, 100000, 1000000].forEach(tau => {
    const x = xScale(Math.log10(tau));
    gridSvg += `<line x1="${x}" y1="${padding.top}" x2="${x}" y2="${height - padding.bottom}" stroke="#334155" stroke-width="0.5"/>`;
  });
  
  // Horizontal grid lines (sigma)
  [1e-18, 1e-16, 1e-14, 1e-12, 1e-10, 1e-8, 1e-6, 1e-4].forEach(sigma => {
    const y = yScale(Math.log10(sigma));
    gridSvg += `<line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" stroke="#334155" stroke-width="0.5"/>`;
  });
  
  // Axes
  const axesSvg = `
    <line x1="${padding.left}" y1="${height - padding.bottom}" x2="${width - padding.right}" y2="${height - padding.bottom}" stroke="#94a3b8" stroke-width="1"/>
    <line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${height - padding.bottom}" stroke="#94a3b8" stroke-width="1"/>
  `;
  
  // Axis labels
  const labelSvg = `
    <text x="${width / 2}" y="${height - 5}" text-anchor="middle" class="axis-label">τ (s)</text>
    <text x="12" y="${height / 2}" text-anchor="middle" transform="rotate(-90, 12, ${height / 2})" class="axis-label">σ_y(τ)</text>
  `;
  
  // Tick labels
  let tickSvg = '';
  // X-axis ticks
  [1, 100, 10000, 1000000].forEach(tau => {
    const x = xScale(Math.log10(tau));
    tickSvg += `<text x="${x}" y="${height - padding.bottom + 15}" text-anchor="middle" class="tick-label">${tau >= 1000 ? tau/1000 + 'k' : tau}</text>`;
  });
  // Y-axis ticks
  [1e-18, 1e-14, 1e-10, 1e-6].forEach(sigma => {
    const y = yScale(Math.log10(sigma));
    tickSvg += `<text x="${padding.left - 8}" y="${y + 4}" text-anchor="end" class="tick-label">${sigma.toExponential(0)}</text>`;
  });
  
  // Target line (10^-18)
  const targetY = yScale(-18);
  const targetLine = `<line x1="${padding.left}" y1="${targetY}" x2="${width - padding.right}" y2="${targetY}" stroke="#8b5cf6" stroke-width="1" stroke-dasharray="4,2"/>`;
  const targetLabel = `<text x="${width - padding.right + 5}" y="${targetY + 4}" class="tick-label" fill="#8b5cf6">10⁻¹⁸</text>`;
  
  // Data lines
  const path1 = generatePath(sigma1s, dutyCycle, '#10b981', false);
  let dataPaths = `<path d="${path1}" fill="none" stroke="#10b981" stroke-width="2"/>`;
  
  if (sigma1sB && dutyCycleB) {
    const path2 = generatePath(sigma1sB, dutyCycleB, '#f59e0b', false);
    dataPaths += `<path d="${path2}" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="5,3"/>`;
  }
  
  svg.innerHTML = `
    ${gridSvg}
    ${axesSvg}
    ${targetLine}
    ${dataPaths}
    ${tickSvg}
    ${labelSvg}
    ${targetLabel}
  `;
}

// ========== Machine Comparison ==========
let machines = [];

function addMachine() {
  const sigma1sB = parseFloat(document.getElementById('compareSigma1s').value);
  const dutyCycleB = parseFloat(document.getElementById('compareDutyCycle').value) / 100;
  const nameB = document.getElementById('compareName').value || 'Machine B';
  
  if (isNaN(sigma1sB) || sigma1sB <= 0 || isNaN(dutyCycleB) || dutyCycleB <= 0) {
    return;
  }
  
  const target = 1e-18;
  
  // Calculate time to reach 10^-18
  // σ_y = σ₁s / √(τ × d) = 10⁻¹⁸
  // τ = (σ₁s / 10⁻¹⁸)² / d
  const tauNeeded = Math.pow(sigma1sB / target, 2) / dutyCycleB;
  
  const machineDiv = document.getElementById('machineResults');
  
  const card = document.createElement('div');
  card.className = 'machine-card';
  card.innerHTML = `
    <div class="machine-header">
      <span><span class="machine-color" style="background:#f59e0b"></span>${nameB}</span>
      <span style="color:#94a3b8;font-size:0.75rem">d=${(dutyCycleB*100).toFixed(0)}%</span>
    </div>
    <div style="font-size:0.75rem;color:#94a3b8">σ₁s = ${formatSci(sigma1sB)}</div>
    <div class="time-to-target" style="margin-top:8px;padding:8px">
      <div class="time-to-target-title">达到 10⁻¹⁸ 需要</div>
      <div class="time-to-target-value">${formatTime(tauNeeded)}</div>
    </div>
  `;
  
  machineDiv.appendChild(card);
  
  // Update main plot with comparison
  const sigma1sA = parseFloat(document.getElementById('sigma1s').value) || 1e-15;
  const dutyCycleA = parseFloat(document.getElementById('dutyCycle').value) / 100 || 0.8;
  
  if (sigma1sA > 0 && dutyCycleA > 0) {
    drawPlot(sigma1sA, dutyCycleA, sigma1sB, dutyCycleB);
  }
}

function clearMachines() {
  document.getElementById('machineResults').innerHTML = '';
  const sigma1s = parseFloat(document.getElementById('sigma1s').value) || 1e-15;
  const dutyCycle = parseFloat(document.getElementById('dutyCycle').value) / 100 || 0.8;
  if (sigma1s > 0 && dutyCycle > 0) {
    drawPlot(sigma1s, dutyCycle, null, null);
  }
}

// ========== Init ==========
document.addEventListener('DOMContentLoaded', () => {
  // Auto-calculate on input change
  document.getElementById('sigma1s').addEventListener('input', calculateStability);
  document.getElementById('dutyCycle').addEventListener('input', calculateStability);
  
  document.getElementById('targetStability').addEventListener('input', calculateReverse);
  document.getElementById('targetDuration').addEventListener('change', calculateReverse);
  document.getElementById('revDutyCycle').addEventListener('input', calculateReverse);
  
  document.getElementById('compareSigma1s').addEventListener('input', () => {});
  document.getElementById('compareDutyCycle').addEventListener('input', () => {});
  
  // Initial draw
  drawPlot(1e-15, 0.8, null, null);
});