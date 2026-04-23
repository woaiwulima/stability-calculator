/* ============================================
   Allan Deviation Stability Calculator
   ============================================ */

function formatSci(num) {
  if (num === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(num)));
  if (exp >= -4 && exp <= 2) return num.toPrecision(3);
  return num.toExponential(2);
}

function formatTime(seconds) {
  if (seconds >= 86400 * 30) return (seconds / 86400 / 30).toFixed(1) + ' mo';
  if (seconds >= 86400 * 7) return (seconds / 86400 / 7).toFixed(1) + ' w';
  if (seconds >= 86400) return (seconds / 86400).toFixed(1) + ' d';
  if (seconds >= 3600) return (seconds / 3600).toFixed(1) + ' h';
  return seconds.toFixed(0) + ' s';
}

function getSigma1s() { return parseFloat(document.getElementById('sigma1s').value); }
function getDutyCycle() { return parseFloat(document.getElementById('dutyCycle').value) / 100; }
function getYMin() { return parseFloat(document.getElementById('yAxisMin').value) || 1e-18; }
function getYMax() { return parseFloat(document.getElementById('yAxisMax').value) || 1e-12; }

// ========== Module 1 ==========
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
  div.querySelector('input').addEventListener('input', updatePredictions);
  div.querySelector('select').addEventListener('change', updatePredictions);
  updatePredictions();
}

function updatePredictions() {
  const sigma1s = getSigma1s();
  const d = getDutyCycle();

  if (isNaN(sigma1s) || sigma1s <= 0 || isNaN(d) || d <= 0 || d > 1) {
    document.querySelectorAll('.pred-result').forEach(el => el.textContent = '—');
    document.querySelectorAll('.pred-eff').forEach(el => el.textContent = '—');
    document.getElementById('ref1s').textContent = '—';
    return;
  }

  document.getElementById('ref1s').textContent = formatSci(sigma1s);

  const entries = document.querySelectorAll('.prediction-entry');
  entries.forEach((entry, i) => {
    const mult = parseFloat(entry.querySelector('.num-input').value) || 1;
    const unitS = parseFloat(entry.querySelector('select').value);
    const tauWall = mult * unitS;
    const effTau = tauWall * d;
    const sigmaY = sigma1s / Math.sqrt(effTau);

    const pe = document.getElementById(`pred-${i}`);
    const ee = document.getElementById(`effTau-${i}`);
    if (pe) pe.textContent = formatSci(sigmaY);
    if (ee) ee.textContent = 'τ_eff=' + formatTime(effTau);
  });

  updatePlot();
}

// ========== Module 2 ==========
function updateReverse() {
  const target = parseFloat(document.getElementById('targetStability').value);
  const mult = parseFloat(document.getElementById('targetMultiplier').value) || 1;
  const unitS = parseFloat(document.getElementById('targetDuration').value);
  const d = parseFloat(document.getElementById('revDutyCycle').value) / 100;

  if (isNaN(target) || target <= 0 || isNaN(d) || d <= 0 || d > 1 || isNaN(mult) || mult <= 0) {
    document.getElementById('requiredSigma').textContent = '—';
    document.getElementById('revFormula').textContent = '—';
    document.getElementById('revEffTime').textContent = '—';
    return;
  }

  const T = mult * unitS;
  const effTau = T * d;
  const sigma1s = target * Math.sqrt(effTau);
  const sel = document.getElementById('targetDuration');
  const unitLabel = sel.options[sel.selectedIndex].text.toLowerCase().replace('(s)', '').trim();

  document.getElementById('requiredSigma').textContent = formatSci(sigma1s);
  document.getElementById('revFormula').textContent =
    `σ₁s = ${formatSci(target)} × √(${mult} ${unitLabel} × ${(d*100).toFixed(0)}%) = ${formatSci(sigma1s)}`;
  document.getElementById('revEffTime').textContent = formatTime(effTau);
}

// ========== Module 3 ==========
let machineData = [];

function addMachine() {
  const s = parseFloat(document.getElementById('compareSigma1s').value);
  const dc = parseFloat(document.getElementById('compareDutyCycle').value) / 100;
  const name = document.getElementById('compareName').value || `Machine ${machineData.length + 1}`;
  if (isNaN(s) || s <= 0 || isNaN(dc) || dc <= 0) return;

  const colors = ['#f59e0b', '#3b82f6', '#ec4899', '#14b8a6'];
  const color = colors[machineData.length % colors.length];
  machineData.push({ sigma1s: s, dutyCycle: dc, name, color });

  const tauNeeded = Math.pow(s / 1e-18, 2) / dc;
  const card = document.createElement('div');
  card.className = 'machine-card';

  const delBtn = document.createElement('button');
  delBtn.style.cssText = 'background:none;border:none;color:#94a3b8;cursor:pointer;font-size:0.7rem';
  delBtn.textContent = '✕';
  delBtn.addEventListener('click', () => {
    const idx = machineData.indexOf(card._data);
    if (idx > -1) machineData.splice(idx, 1);
    card.remove();
    updatePlot();
  });

  const header = document.createElement('div');
  header.className = 'machine-header';
  const nameSpan = document.createElement('span');
  const colorDot = document.createElement('span');
  colorDot.style.cssText = 'width:12px;height:12px;border-radius:50%;display:inline-block;margin-right:6px;background:' + color;
  nameSpan.appendChild(colorDot);
  nameSpan.appendChild(document.createTextNode(name));
  header.appendChild(nameSpan);
  header.appendChild(delBtn);

  card.innerHTML = `
    <div style="font-size:0.75rem;color:#94a3b8">σ₁s = ${formatSci(s)}, d = ${(dc*100).toFixed(0)}%</div>
    <div class="time-to-target" style="margin-top:8px;padding:8px">
      <div class="time-to-target-title">达到 10⁻¹⁸ 需要</div>
      <div class="time-to-target-value">${formatTime(tauNeeded)}</div>
    </div>
  `;
  card.insertBefore(header, card.firstChild);
  card._data = machineData[machineData.length - 1];
  document.getElementById('machineResults').appendChild(card);
  updatePlot();
}

function clearMachines() {
  document.getElementById('machineResults').innerHTML = '';
  machineData = [];
  updatePlot();
}

// ========== Plot ==========
function updatePlot() {
  const sigma1s = getSigma1s();
  const d = getDutyCycle();
  const yMin = getYMin();
  const yMax = getYMax();

  if (isNaN(sigma1s) || sigma1s <= 0 || isNaN(d) || d <= 0) return;

  const xMin = 1, xMax = 1e8;
  const svg = document.getElementById('plotSvg');
  const W = svg.clientWidth || 340;
  const H = 220;
  const pad = { t: 20, r: 15, b: 40, l: 55 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;

  const xS = logX => pad.l + (logX - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin)) * plotW;
  const yS = logY => pad.t + (Math.log10(yMax) - logY) / (Math.log10(yMax) - Math.log10(yMin)) * plotH;

  let svgStr = '';

  // Grid - X every decade, Y every decade
  for (let lx = 0; lx <= 8; lx++) svgStr += `<line x1="${xS(lx)}" y1="${pad.t}" x2="${xS(lx)}" y2="${H - pad.b}" stroke="#334155" stroke-width="0.5"/>`;
  for (let ly = Math.floor(Math.log10(yMin)); ly <= Math.log10(yMax); ly++) svgStr += `<line x1="${pad.l}" y1="${yS(ly)}" x2="${W - pad.r}" y2="${yS(ly)}" stroke="#334155" stroke-width="0.5"/>`;

  // Axes
  svgStr += `<line x1="${pad.l}" y1="${H - pad.b}" x2="${W - pad.r}" y2="${H - pad.b}" stroke="#94a3b8" stroke-width="1"/>`;
  svgStr += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H - pad.b}" stroke="#94a3b8" stroke-width="1"/>`;

  // X-axis ticks (scientific notation >= 1e3)
  const xTicks = [
    { v: 1, l: '1' }, { v: 10, l: '10' }, { v: 100, l: '100' },
    { v: 1000, l: '1e3' }, { v: 1e4, l: '1e4' }, { v: 1e5, l: '1e5' },
    { v: 1e6, l: '1e6' }, { v: 1e7, l: '1e7' }, { v: 1e8, l: '1e8' }
  ];
  xTicks.forEach(t => {
    if (t.v >= xMin && t.v <= xMax)
      svgStr += `<text x="${xS(Math.log10(t.v))}" y="${H - pad.b + 15}" text-anchor="middle" class="tick-label">${t.l}</text>`;
  });

  // Y-axis ticks (every decade, label like 10^-18)
  for (let ly = Math.floor(Math.log10(yMin)); ly <= Math.log10(yMax); ly++) {
    svgStr += `<text x="${pad.l - 5}" y="${yS(ly) + 4}" text-anchor="end" class="tick-label">10<sup>${ly}</sup></text>`;
  }

  // Axis labels
  svgStr += `<text x="${W/2}" y="${H-3}" text-anchor="middle" class="axis-label">τ (s)</text>`;
  svgStr += `<text x="10" y="${H/2}" text-anchor="middle" transform="rotate(-90,10,${H/2})" class="axis-label">σ_y</text>`;

  // 10^-18 target line
  const tgt = -18;
  if (tgt >= Math.log10(yMin) && tgt <= Math.log10(yMax)) {
    svgStr += `<line x1="${pad.l}" y1="${yS(tgt)}" x2="${W - pad.r}" y2="${yS(tgt)}" stroke="#8b5cf6" stroke-width="1" stroke-dasharray="4,2"/>`;
  }

  // Main curve
  const mainPath = genPath(sigma1s, d, xMin, xMax, yMin, yMax, xS, yS);
  if (mainPath) svgStr += `<path d="${mainPath}" fill="none" stroke="#10b981" stroke-width="2"/>`;

  // Prediction markers
  const entries = document.querySelectorAll('.prediction-entry');
  entries.forEach((entry, i) => {
    const mult = parseFloat(entry.querySelector('.num-input').value) || 1;
    const unitS = parseFloat(entry.querySelector('select').value);
    const tauWall = mult * unitS;
    const effTau = tauWall * d;
    const sigmaY = sigma1s / Math.sqrt(effTau);

    if (tauWall >= xMin && tauWall <= xMax && sigmaY >= yMin && sigmaY <= yMax) {
      const px = xS(Math.log10(tauWall));
      const py = yS(Math.log10(sigmaY));

      // Vertical dashed line from point to x-axis
      svgStr += `<line x1="${px}" y1="${py}" x2="${px}" y2="${H - pad.b}" stroke="#10b981" stroke-width="1" stroke-dasharray="3,2" opacity="0.5"/>`;

      // Point
      svgStr += `<circle cx="${px}" cy="${py}" r="5" fill="#10b981" stroke="#0f172a" stroke-width="1.5"/>`;

      // Label above point
      const unitLabel = entry.querySelector('select').options[entry.querySelector('select').selectedIndex].text;
      const label = `${mult} ${unitLabel.replace('(s)','').trim()}`;
      svgStr += `<text x="${px}" y="${py - 10}" text-anchor="middle" font-size="9" fill="#10b981" font-weight="600">${label}</text>`;
    }
  });

  // Comparison curves
  machineData.forEach(m => {
    const p = genPath(m.sigma1s, m.dutyCycle, xMin, xMax, yMin, yMax, xS, yS);
    if (p) svgStr += `<path d="${p}" fill="none" stroke="${m.color}" stroke-width="2" stroke-dasharray="5,3"/>`;
  });

  svg.innerHTML = svgStr;
}

function genPath(s1s, dc, xMin, xMax, yMin, yMax, xS, yS) {
  let path = '', started = false;
  for (let lx = 0; lx <= 8; lx += 0.08) {
    const tau = Math.pow(10, lx);
    const sigma = s1s / Math.sqrt(tau * dc);
    const ly = Math.log10(sigma);
    if (ly >= Math.log10(yMin) && ly <= Math.log10(yMax) && tau >= xMin && tau <= xMax) {
      const px = xS(lx), py = yS(ly);
      path += (started ? ' L ' : 'M ') + px + ' ' + py;
      started = true;
    }
  }
  return path;
}

// ========== Init ==========
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.prediction-entry').forEach(entry => {
    entry.querySelector('input').addEventListener('input', updatePredictions);
    entry.querySelector('select').addEventListener('change', updatePredictions);
  });

  document.getElementById('sigma1s').addEventListener('input', updatePredictions);
  document.getElementById('dutyCycle').addEventListener('input', updatePredictions);
  document.getElementById('yAxisMin').addEventListener('input', updatePlot);
  document.getElementById('yAxisMax').addEventListener('input', updatePlot);

  document.getElementById('targetStability').addEventListener('input', updateReverse);
  document.getElementById('targetMultiplier').addEventListener('input', updateReverse);
  document.getElementById('targetDuration').addEventListener('change', updateReverse);
  document.getElementById('revDutyCycle').addEventListener('input', updateReverse);

  updatePredictions();
});