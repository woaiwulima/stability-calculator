/* ============================================
   Allan Deviation Stability Calculator
   Module 1: Predictor + Log-Log Plot
   Module 2: Reverse Calculator
   Module 3: Machine Comparison
   ============================================ */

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

// ========== Module 1: Predictions ==========
function addTimeEntry() {
  const container = document.getElementById('timeEntries');
  const idx = container.children.length;
  
  const div = document.createElement('div');
  div.className = 'prediction-entry';
  div.innerHTML = `
    <input type="number" class="num-input" value="1" min="0.1" step="0.1">
    <select>
      <option value="3600">Hour</option>
      <option value="86400">Day</option>
      <option value="604800">Week</option>
      <option value="2592000">Month</option>
    </select>
    <span class="pred-result" id="pred-${idx}">—</span>
    <span class="pred-eff" id="effTau-${idx}">—</span>
  `;
  container.appendChild(div);
  bindEntryEvents(div);
  updatePredictions();
}

function bindEntryEvents(entry) {
  entry.querySelector('input').addEventListener('input', updatePredictions);
  entry.querySelector('select').addEventListener('change', updatePredictions);
}

function updatePredictions() {
  const sigma1s = parseFloat(document.getElementById('sigma1s').value);
  const d = parseFloat(document.getElementById('dutyCycle').value) / 100;
  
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
    
    const predEl = document.getElementById(`pred-${i}`);
    const effEl = document.getElementById(`effTau-${i}`);
    if (predEl) predEl.textContent = formatSci(sigmaY);
    if (effEl) effEl.textContent = 'τ_eff=' + formatTime(effTau);
  });
  
  updatePlot();
}

function clearPredictions() {
  document.querySelectorAll('.pred-result').forEach(el => el.textContent = '—');
  document.querySelectorAll('.pred-eff').forEach(el => el.textContent = '—');
  document.getElementById('ref1s').textContent = '—';
}

// ========== Module 2: Reverse ==========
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
  
  const T = multiplier * unitSeconds;
  const effTau = T * d;
  const sigma1s = target * Math.sqrt(effTau);
  
  const unitLabel = document.getElementById('targetDuration').options[
    document.getElementById('targetDuration').selectedIndex
  ].text.toLowerCase().replace('(s)', '').trim();
  
  document.getElementById('requiredSigma').textContent = formatSci(sigma1s);
  document.getElementById('revFormula').textContent =
    `σ₁s = ${formatSci(target)} × √(${multiplier} ${unitLabel} × ${(d*100).toFixed(0)}%) = ${formatSci(sigma1s)}`;
  document.getElementById('revEffTime').textContent = formatTime(effTau);
}

// ========== Module 3: Comparison ==========
let machineCount = 0;
let machineData = []; // [{sigma1s, dutyCycle, name, color}]

function addMachine() {
  const sigma1sB = parseFloat(document.getElementById('compareSigma1s').value);
  const dutyCycleB = parseFloat(document.getElementById('compareDutyCycle').value) / 100;
  const nameB = document.getElementById('compareName').value || `Machine ${machineCount + 1}`;
  
  if (isNaN(sigma1sB) || sigma1sB <= 0 || isNaN(dutyCycleB) || dutyCycleB <= 0) return;
  
  machineCount++;
  const colors = ['#f59e0b', '#3b82f6', '#ec4899', '#14b8a6'];
  const color = colors[(machineCount - 1) % colors.length];
  
  machineData.push({ sigma1s: sigma1sB, dutyCycle: dutyCycleB, name: nameB, color });
  
  // Calculate time to 1e-18
  const tauNeeded = Math.pow(sigma1sB / 1e-18, 2) / dutyCycleB;
  
  const card = document.createElement('div');
  card.className = 'machine-card';
  card.dataset.idx = machineCount - 1;
  card.innerHTML = `
    <div class="machine-header">
      <span><span class="machine-color" style="background:${color}"></span>${nameB}</span>
      <button style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:0.7rem">✕</button>
    </div>
    <div style="font-size:0.75rem;color:#94a3b8">σ₁s = ${formatSci(sigma1sB)}, d = ${(dutyCycleB*100).toFixed(0)}%</div>
    <div class="time-to-target" style="margin-top:8px;padding:8px">
      <div class="time-to-target-title">达到 10⁻¹⁸ 需要</div>
      <div class="time-to-target-value">${formatTime(tauNeeded)}</div>
    </div>
  `;
  
  card.querySelector('button').addEventListener('click', () => {
    const idx = parseInt(card.dataset.idx);
    machineData.splice(idx, 1);
    machineCount = Math.max(0, machineCount - 1);
    card.remove();
    reindexCards();
    updatePlot();
  });
  
  document.getElementById('machineResults').appendChild(card);
  updatePlot();
}

function reindexCards() {
  document.querySelectorAll('.machine-card').forEach((card, i) => {
    card.dataset.idx = i;
  });
}

function clearMachines() {
  document.getElementById('machineResults').innerHTML = '';
  machineData = [];
  machineCount = 0;
  updatePlot();
}

// ========== Plot ==========
function getYAxisMin() {
  return parseFloat(document.getElementById('yAxisMin').value) || 1e-18;
}

function getYAxisMax() {
  return parseFloat(document.getElementById('yAxisMax').value) || 1e-12;
}

function updatePlot() {
  const sigma1s = parseFloat(document.getElementById('sigma1s').value);
  const d = parseFloat(document.getElementById('dutyCycle').value) / 100;
  const yMin = getYAxisMin();
  const yMax = getYAxisMax();
  
  if (isNaN(sigma1s) || sigma1s <= 0 || isNaN(d) || d <= 0) return;
  
  const xMin = 1;
  const xMax = 1e8;
  
  const svg = document.getElementById('plotSvg');
  const width = svg.clientWidth || 340;
  const height = 220;
  const padding = { top: 20, right: 15, bottom: 40, left: 55 };
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;
  
  const xScale = (logX) => padding.left + (logX - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin)) * plotW;
  const yScale = (logY) => padding.top + (Math.log10(yMax) - logY) / (Math.log10(yMax) - Math.log10(yMin)) * plotH;
  
  // Build SVG
  let svgContent = '';
  
  // Grid
  for (let logX = 0; logX <= 8; logX++) {
    svgContent += `<line x1="${xScale(logX)}" y1="${padding.top}" x2="${xScale(logX)}" y2="${height - padding.bottom}" stroke="#334155" stroke-width="0.5"/>`;
  }
  for (let logY = Math.floor(Math.log10(yMin)); logY <= Math.log10(yMax); logY += 2) {
    svgContent += `<line x1="${padding.left}" y1="${yScale(logY)}" x2="${width - padding.right}" y2="${yScale(logY)}" stroke="#334155" stroke-width="0.5"/>`;
  }
  
  // Axes
  svgContent += `
    <line x1="${padding.left}" y1="${height - padding.bottom}" x2="${width - padding.right}" y2="${height - padding.bottom}" stroke="#94a3b8" stroke-width="1"/>
    <line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${height - padding.bottom}" stroke="#94a3b8" stroke-width="1"/>
  `;
  
  // X-axis labels (scientific notation for >= 1e3)
  const xTicks = [
    { val: 1, label: '1' },
    { val: 10, label: '10' },
    { val: 100, label: '100' },
    { val: 1000, label: '1e3' },
    { val: 10000, label: '1e4' },
    { val: 100000, label: '1e5' },
    { val: 1e6, label: '1e6' },
    { val: 1e7, label: '1e7' },
    { val: 1e8, label: '1e8' }
  ];
  xTicks.forEach(tick => {
    if (tick.val >= xMin && tick.val <= xMax) {
      svgContent += `<text x="${xScale(Math.log10(tick.val))}" y="${height - padding.bottom + 15}" text-anchor="middle" class="tick-label">${tick.label}</text>`;
    }
  });
  
  // Y-axis labels
  const yTicks = [];
  let yTickVal = yMin;
  while (yTickVal <= yMax) {
    yTicks.push(yTickVal);
    yTickVal *= 100;
  }
  yTicks.forEach(tick => {
    if (tick >= yMin && tick <= yMax) {
      const label = tick.toExponential(0).replace('e+', 'e');
      svgContent += `<text x="${padding.left - 5}" y="${yScale(Math.log10(tick)) + 4}" text-anchor="end" class="tick-label">${label}</text>`;
    }
  });
  
  // Axis labels
  svgContent += `
    <text x="${width / 2}" y="${height - 3}" text-anchor="middle" class="axis-label">τ (s)</text>
    <text x="10" y="${height / 2}" text-anchor="middle" transform="rotate(-90, 10, ${height / 2})" class="axis-label">σ_y</text>
  `;
  
  // Target line at 1e-18
  const targetLogY = -18;
  if (targetLogY >= Math.log10(yMin) && targetLogY <= Math.log10(yMax)) {
    svgContent += `<line x1="${padding.left}" y1="${yScale(targetLogY)}" x2="${width - padding.right}" y2="${yScale(targetLogY)}" stroke="#8b5cf6" stroke-width="1" stroke-dasharray="4,2"/>`;
  }
  
  // Data path generator
  const generatePath = (s1s, dc) => {
    let path = '';
    let started = false;
    
    for (let logX = 0; logX <= 8; logX += 0.1) {
      const tau = Math.pow(10, logX);
      const effTau = tau * dc;
      const sigma = s1s / Math.sqrt(effTau);
      const logSigma = Math.log10(sigma);
      
      if (logSigma >= Math.log10(yMin) && logSigma <= Math.log10(yMax) && tau >= xMin && tau <= xMax) {
        const px = xScale(logX);
        const py = yScale(logSigma);
        path += (started ? ' L ' : 'M ') + px + ' ' + py;
        started = true;
      }
    }
    return path;
  };
  
  // Main line (Module 1)
  svgContent += `<path d="${generatePath(sigma1s, d)}" fill="none" stroke="#10b981" stroke-width="2"/>`;
  
  // Comparison lines (Module 3)
  machineData.forEach(m => {
    svgContent += `<path d="${generatePath(m.sigma1s, m.dutyCycle)}" fill="none" stroke="${m.color}" stroke-width="2" stroke-dasharray="5,3"/>`;
  });
  
  svg.innerHTML = svgContent;
}

// ========== Init ==========
document.addEventListener('DOMContentLoaded', () => {
  // Bind existing time entry events
  document.querySelectorAll('.prediction-entry').forEach(entry => {
    bindEntryEvents(entry);
  });
  
  // Module 1 auto-update
  document.getElementById('sigma1s').addEventListener('input', updatePredictions);
  document.getElementById('dutyCycle').addEventListener('input', updatePredictions);
  document.getElementById('yAxisMin').addEventListener('input', updatePlot);
  document.getElementById('yAxisMax').addEventListener('input', updatePlot);
  
  // Module 2 auto-update
  document.getElementById('targetStability').addEventListener('input', updateReverse);
  document.getElementById('targetMultiplier').addEventListener('input', updateReverse);
  document.getElementById('targetDuration').addEventListener('change', updateReverse);
  document.getElementById('revDutyCycle').addEventListener('input', updateReverse);
  
  // Initial render
  updatePredictions();
});