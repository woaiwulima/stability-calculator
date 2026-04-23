/* ============================================
   Allan Deviation Stability Calculator
   Module 1: Predictor (Known σ₁s → predict future)
   Module 2: Reverse Calculator (Target → required σ₁s)
   Module 3: Log-Log Plot + Machine Comparison
   ============================================ */

// ========== State ==========
let timeEntries = []; // {multiplier, unitSeconds, resultEl, effEl}
let machineCount = 0;
let comparisonSigma1s = null;
let comparisonDutyCycle = null;

// ========== Helpers ==========
function formatSci(num) {
  if (num === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(num)));
  if (exp >= -4 && exp <= 2) {
    return num.toPrecision(3);
  } else {
    return num.toExponential(2);
  }
}

function formatTime(seconds) {
  if (seconds >= 86400 * 30) {
    return (seconds / 86400 / 30).toFixed(1) + ' mo';
  } else if (seconds >= 86400 * 7) {
    return (seconds / 86400 / 7).toFixed(1) + ' w';
  } else if (seconds >= 86400) {
    return (seconds / 86400).toFixed(1) + ' d';
  } else if (seconds >= 3600) {
    return (seconds / 3600).toFixed(1) + ' h';
  } else {
    return seconds.toFixed(0) + ' s';
  }
}

function formatTauLabel(seconds) {
  if (seconds >= 1000) {
    return seconds.toExponential(0).replace('e+', 'e');
  }
  return seconds.toLocaleString();
}

function getSigma1s() {
  return parseFloat(document.getElementById('sigma1s').value);
}

function getDutyCycle() {
  return parseFloat(document.getElementById('dutyCycle').value) / 100;
}

function getYAxisMin() {
  return parseFloat(document.getElementById('yAxisMin').value) || 1e-18;
}

function getYAxisMax() {
  return parseFloat(document.getElementById('yAxisMax').value) || 1e-12;
}

// ========== Module 1: Dynamic Time Entries ==========
function addTimeEntry() {
  const container = document.getElementById('timeEntries');
  const idx = container.children.length;
  
  const div = document.createElement('div');
  div.className = 'prediction-entry';
  div.innerHTML = `
    <input type="number" class="num-input" value="1" min="0.1" step="0.1" onchange="updatePredictions()">
    <select onchange="updatePredictions()">
      <option value="3600">Hour</option>
      <option value="86400">Day</option>
      <option value="604800">Week</option>
      <option value="2592000">Month</option>
    </select>
    <span class="pred-result" id="pred-${idx}">—</span>
    <span class="pred-eff" id="effTau-${idx}">—</span>
  `;
  container.appendChild(div);
  updatePredictions();
}

function updatePredictions() {
  const sigma1s = getSigma1s();
  const d = getDutyCycle();
  
  if (isNaN(sigma1s) || sigma1s <= 0 || isNaN(d) || d <= 0 || d > 1) {
    clearPredictions();
    return;
  }
  
  document.getElementById('ref1s').textContent = formatSci(sigma1s);
  
  const entries = document.querySelectorAll('.prediction-entry');
  entries.forEach((entry, i) => {
    const multiplier = parseFloat(entry.querySelector('.num-input').value) || 1;
    const unitSeconds = parseFloat(entry.querySelector('select').value);
    const tauWall = multiplier * unitSeconds;
    const effTau = tauWall * d;
    const sigmaY = sigma1s / Math.sqrt(effTau);
    
    document.getElementById(`pred-${i}`).textContent = formatSci(sigmaY);
    document.getElementById(`effTau-${i}`).textContent = 'τ_eff=' + formatTime(effTau);
  });
  
  updatePlot();
}

function clearPredictions() {
  document.querySelectorAll('.pred-result').forEach(el => el.textContent = '—');
  document.querySelectorAll('.pred-eff').forEach(el => el.textContent = '—');
  document.getElementById('ref1s').textContent = '—';
}

// ========== Module 2: Reverse Calculator ==========
function updateReverse() {
  const target = parseFloat(document.getElementById('targetStability').value);
  const multiplier = parseFloat(document.getElementById('targetMultiplier').value) || 1;
  const unitSeconds = parseFloat(document.getElementById('targetDuration').value);
  const d = parseFloat(document.getElementById('revDutyCycle').value) / 100;
  
  if (isNaN(target) || target <= 0 || isNaN(d) || d <= 0 || d > 1 || isNaN(multiplier) || multiplier <= 0) {
    document.getElementById('requiredSigma').textContent = '—';
    document.getElementById('revFormula').textContent = '—';
    document.getElementById('revEffTime').textContent = '—';
    return;
  }
  
  const T = multiplier * unitSeconds; // wall-clock time
  const effTau = T * d;
  
  // σ₁s = σ_target × √(T × d)
  const sigma1s = target * Math.sqrt(effTau);
  
  const unitLabel = document.getElementById('targetDuration').options[document.getElementById('targetDuration').selectedIndex].text.toLowerCase().replace('(s)', '').trim();
  
  document.getElementById('requiredSigma').textContent = formatSci(sigma1s);
  document.getElementById('revFormula').textContent = 
    `σ₁s = ${formatSci(target)} × √(${multiplier} ${unitLabel} × ${(d*100).toFixed(0)}%) = ${formatSci(sigma1s)}`;
  document.getElementById('revEffTime').textContent = formatTime(effTau);
}

// ========== Module 3: Machine Comparison ==========
function addMachine() {
  const sigma1sB = parseFloat(document.getElementById('compareSigma1s').value);
  const dutyCycleB = parseFloat(document.getElementById('compareDutyCycle').value) / 100;
  const nameB = document.getElementById('compareName').value || `Machine ${machineCount + 1}`;
  
  if (isNaN(sigma1sB) || sigma1sB <= 0 || isNaN(dutyCycleB) || dutyCycleB <= 0) {
    return;
  }
  
  machineCount++;
  comparisonSigma1s = sigma1sB;
  comparisonDutyCycle = dutyCycleB;
  
  // Calculate time to reach 1e-18
  const target = 1e-18;
  const tauNeeded = Math.pow(sigma1sB / target, 2) / dutyCycleB;
  
  const machineDiv = document.getElementById('machineResults');
  const colors = ['#f59e0b', '#3b82f6', '#ec4899', '#14b8a6'];
  const color = colors[(machineCount - 1) % colors.length];
  
  const card = document.createElement('div');
  card.className = 'machine-card';
  card.innerHTML = `
    <div class="machine-header">
      <span><span class="machine-color" style="background:${color}"></span>${nameB}</span>
      <button onclick="this.parentElement.parentElement.remove(); machineCount = Math.max(0, machineCount-1); updatePlot()" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:0.7rem">✕</button>
    </div>
    <div style="font-size:0.75rem;color:#94a3b8">σ₁s = ${formatSci(sigma1sB)}, d = ${(dutyCycleB*100).toFixed(0)}%</div>
    <div class="time-to-target" style="margin-top:8px;padding:8px">
      <div class="time-to-target-title">达到 10⁻¹⁸ 需要</div>
      <div class="time-to-target-value">${formatTime(tauNeeded)}</div>
    </div>
  `;
  
  machineDiv.appendChild(card);
  updatePlot();
}

function clearMachines() {
  document.getElementById('machineResults').innerHTML = '';
  machineCount = 0;
  comparisonSigma1s = null;
  comparisonDutyCycle = null;
  updatePlot();
}

// ========== Plot ==========
function updatePlot() {
  const sigma1s = getSigma1s();
  const d = getDutyCycle();
  
  if (isNaN(sigma1s) || sigma1s <= 0 || isNaN(d) || d <= 0) {
    return;
  }
  
  const yMin = getYAxisMin();
  const yMax = getYAxisMax();
  const xMin = 1;
  const xMax = 1e8;
  
  drawPlot(sigma1s, d, comparisonSigma1s, comparisonDutyCycle, xMin, xMax, yMin, yMax);
}

function drawPlot(sigma1s, dutyCycle, sigma1sB, dutyCycleB, xMin, xMax, yMin, yMax) {
  const svg = document.getElementById('plotSvg');
  
  const width = svg.clientWidth || 340;
  const height = 220;
  const padding = { top: 20, right: 15, bottom: 40, left: 55 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  
  const xScale = (logX) => padding.left + (logX - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin)) * plotWidth;
  const yScale = (logY) => padding.top + (Math.log10(yMax) - logY) / (Math.log10(yMax) - Math.log10(yMin)) * plotHeight;
  
  // Grid
  let gridSvg = '';
  
  // X grid (tau) - every decade
  for (let logX = 0; logX <= 8; logX++) {
    const x = xScale(logX);
    gridSvg += `<line x1="${x}" y1="${padding.top}" x2="${x}" y2="${height - padding.bottom}" stroke="#334155" stroke-width="0.5"/>`;
  }
  
  // Y grid - every 2 decades
  for (let logY = Math.log10(yMin); logY <= Math.log10(yMax); logY += 2) {
    const y = yScale(logY);
    gridSvg += `<line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" stroke="#334155" stroke-width="0.5"/>`;
  }
  
  // Axes
  const axesSvg = `
    <line x1="${padding.left}" y1="${height - padding.bottom}" x2="${width - padding.right}" y2="${height - padding.bottom}" stroke="#94a3b8" stroke-width="1"/>
    <line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${height - padding.bottom}" stroke="#94a3b8" stroke-width="1"/>
  `;
  
  // X-axis labels
  let xLabels = '';
  // Scientific notation for x > 1000
  const xTicks = [
    { val: 1, label: '1' },
    { val: 10, label: '10' },
    { val: 100, label: '100' },
    { val: 1000, label: '1e3' },
    { val: 10000, label: '1e4' },
    { val: 100000, label: '1e5' },
    { val: 1000000, label: '1e6' },
    { val: 10000000, label: '1e7' },
    { val: 100000000, label: '1e8' }
  ];
  
  xTicks.forEach(tick => {
    if (tick.val >= xMin && tick.val <= xMax) {
      const x = xScale(Math.log10(tick.val));
      xLabels += `<text x="${x}" y="${height - padding.bottom + 15}" text-anchor="middle" class="tick-label">${tick.label}</text>`;
    }
  });
  
  // Y-axis labels (every 2 decades, showing actual values)
  let yLabels = '';
  const yTicks = [yMin, yMin * 100, yMin * 10000, 1e-16, 1e-14, 1e-12, yMax];
  yTicks.forEach(tick => {
    if (tick >= yMin && tick <= yMax) {
      const y = yScale(Math.log10(tick));
      const label = tick >= 1e-15 ? tick.toExponential(0) : tick.toExponential(0);
      yLabels += `<text x="${padding.left - 5}" y="${y + 4}" text-anchor="end" class="tick-label">${label}</text>`;
    }
  });
  
  const axisLabels = `
    <text x="${width / 2}" y="${height - 3}" text-anchor="middle" class="axis-label">τ (s)</text>
    <text x="10" y="${height / 2}" text-anchor="middle" transform="rotate(-90, 10, ${height / 2})" class="axis-label">σ_y</text>
  `;
  
  // 10^-18 target line
  const targetLogY = -18;
  let targetLine = '';
  if (targetLogY >= Math.log10(yMin) && targetLogY <= Math.log10(yMax)) {
    const targetY = yScale(targetLogY);
    targetLine = `<line x1="${padding.left}" y1="${targetY}" x2="${width - padding.right}" y2="${targetY}" stroke="#8b5cf6" stroke-width="1" stroke-dasharray="4,2"/>`;
  }
  
  // Data path generator
  const generatePath = (s1s, dc) => {
    let path = '';
    const points = [];
    
    for (let logX = 0; logX <= 8; logX += 0.1) {
      const tau = Math.pow(10, logX);
      const effTau = tau * dc;
      const sigma = s1s / Math.sqrt(effTau);
      const logSigma = Math.log10(sigma);
      
      if (logSigma >= Math.log10(yMin) && logSigma <= Math.log10(yMax) && tau >= xMin && tau <= xMax) {
        points.push({ x: xScale(logX), y: yScale(logSigma) });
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
  
  let dataPaths = `<path d="${generatePath(sigma1s, dutyCycle)}" fill="none" stroke="#10b981" stroke-width="2"/>`;
  
  if (sigma1sB && dutyCycleB) {
    dataPaths += `<path d="${generatePath(sigma1sB, dutyCycleB)}" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="5,3"/>`;
  }
  
  svg.innerHTML = `
    ${gridSvg}
    ${axesSvg}
    ${targetLine}
    ${dataPaths}
    ${xLabels}
    ${yLabels}
    ${axisLabels}
  `;
}

// ========== Init ==========
document.addEventListener('DOMContentLoaded', () => {
  // Module 1 auto-calculate
  document.getElementById('sigma1s').addEventListener('input', updatePredictions);
  document.getElementById('dutyCycle').addEventListener('input', updatePredictions);
  
  // Module 2 auto-calculate
  document.getElementById('targetStability').addEventListener('input', updateReverse);
  document.getElementById('targetMultiplier').addEventListener('input', updateReverse);
  document.getElementById('targetDuration').addEventListener('change', updateReverse);
  document.getElementById('revDutyCycle').addEventListener('input', updateReverse);
  
  // Initial predictions
  updatePredictions();
  
  // Initial plot
  drawPlot(1e-15, 0.8, null, null, 1, 1e8, 1e-18, 1e-12);
});