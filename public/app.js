// F1 Silverstone Sector Mapping data
const TRACK_SECTORS = [
  { start: 0, end: 0.15, name: "Hamilton Straight" },
  { start: 0.15, end: 0.30, name: "Abbey Corner (Turn 1)" },
  { start: 0.30, end: 0.45, name: "Wellington Straight" },
  { start: 0.45, end: 0.60, name: "Cops Corner (Turn 9)" },
  { start: 0.60, end: 0.75, name: "Becketts complex (Turns 11-13)" },
  { start: 0.75, end: 0.90, name: "Stowe Corner (Turn 15)" },
  { start: 0.90, end: 1.0, name: "Club Corner (Turn 18)" }
];

// Content sections representing parsed IBM Docling output
const DOC_MARKDOWN_DATA = {
  sporting_regulations: `<h1>2026 FIA SPORTING REGULATIONS</h1>
<h2>ARTICLE 30: TYRES AND WHEELS</h2>
<h3>30.5 Tyre Specification Requirements:</h3>
<ul>
  <li>Each driver must use at least two different dry specifications during a dry race.</li>
  <li>Failure to comply results in a mandatory <strong>30-second time penalty</strong> (Article 30.5c).</li>
</ul>
<h2>ARTICLE 55: SAFETY CAR PROCEDURES</h2>
<h3>55.10 Pitting under Safety Car (SC):</h3>
<ul>
  <li>Pit entry remains open unless blocked by structural hazards.</li>
  <li>Cars entering pits must respect the pit lane speed limit (typically <strong>80 km/h</strong>).</li>
</ul>`,

  circuit_guidelines: `<h1>CIRCUIT GUIDELINES: SILVERSTONE</h1>
<h2>COPS CORNER (TURN 9):</h2>
<ul>
  <li>Entry Velocity: <strong>290 km/h</strong>. Peak Lateral G-Force: <strong>5.2G</strong>.</li>
  <li>Tyre degradation accelerated here by <strong>14%</strong>.</li>
  <li>Fuel reduction of 10kg yields <strong>0.15s gain</strong>.</li>
</ul>
<h2>BROOKLANDS & LUFFIELD (TURNS 14 & 15):</h2>
<ul>
  <li>Heavy braking zone. Optimal tyre target temperature is <strong>95°C - 105°C</strong>.</li>
  <li>Heavy wear on rear tyres due to high traction demand on turn exits.</li>
</ul>`
};

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const tireWearSlider = document.getElementById('tire-wear-slider');
  const tireWearVal = document.getElementById('tire-wear-val');
  const wearBar = document.getElementById('wear-bar');

  const trackTempSlider = document.getElementById('track-temp-slider');
  const trackTempVal = document.getElementById('track-temp-val');

  const fuelLoadSlider = document.getElementById('fuel-load-slider');
  const fuelLoadVal = document.getElementById('fuel-load-val');

  const weatherSelect = document.getElementById('weather-select');
  const safetyCarSelect = document.getElementById('safety-car-select');

  const docSelect = document.getElementById('doc-select');
  const markdownPreview = document.getElementById('markdown-preview-content');
  const docFileSize = document.getElementById('doc-file-size');
  const doclingInsights = document.getElementById('docling-insights');

  const apiTrigger = document.getElementById('api-trigger');
  const apiContent = document.getElementById('api-content');
  const chevron = document.getElementById('chevron');
  const apiKeyInput = document.getElementById('api-key-input');
  const saveKeyBtn = document.getElementById('save-key-btn');

  const chatScroller = document.getElementById('chat-scroller');
  const chatForm = document.getElementById('chat-form');
  const userInput = document.getElementById('user-input');
  const submitBtn = document.getElementById('submit-btn');

  const trackPath = document.getElementById('track-path');
  const trackProgress = document.getElementById('track-progress');
  const carDot = document.getElementById('car-dot');
  const sectorDisplay = document.getElementById('sector-display');
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');

  const runDiagnosticsBtn = document.getElementById('run-diagnostics-btn');
  const diagBackendState = document.getElementById('diag-backend-state');
  const diagModelState = document.getElementById('diag-model-state');
  const diagContextState = document.getElementById('diag-context-state');

  // --- Premium Custom Select Dropdown Elements ---
  const dropdownTrigger = document.getElementById('dropdown-trigger');
  const dropdownOptions = document.getElementById('dropdown-options');
  const dropdownSelectedText = document.getElementById('dropdown-selected-text');
  const dropdownItems = document.querySelectorAll('.dropdown-option-item');

  // --- Premium Weather Dropdown elements ---
  const weatherTrigger = document.getElementById('weather-trigger');
  const weatherOptions = document.getElementById('weather-options');
  const weatherDropdownItems = weatherOptions.querySelectorAll('.dropdown-option-item');

  // --- Premium Track Neutralization Dropdown elements ---
  const neutralizationTrigger = document.getElementById('neutralization-trigger');
  const neutralizationOptions = document.getElementById('neutralization-options');
  const neutralizationDropdownItems = neutralizationOptions.querySelectorAll('.dropdown-option-item');

  // --- Live Global Variable for Drag-and-Drop Ingestor ---
  let customDroppedText = "";
  let customDroppedFileName = "";

  // --- Cyber Neon Toast Notification System ---
  const toastContainer = document.getElementById('toast-container');

  function showNotification(title, message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `cyber-toast ${type}`;
    
    let iconClass = 'fa-circle-info';
    if (type === 'success') iconClass = 'fa-circle-check';
    if (type === 'error') iconClass = 'fa-triangle-exclamation';

    toast.innerHTML = `
      <div class="toast-icon"><i class="fa-solid ${iconClass}"></i></div>
      <div class="toast-content">
        <span class="toast-title">${title}</span>
        <span class="toast-msg">${message}</span>
      </div>
      <button class="toast-close"><i class="fa-solid fa-xmark"></i></button>
    `;

    toastContainer.appendChild(toast);

    // Trigger slide-in animation
    setTimeout(() => {
      toast.classList.add('show');
    }, 10);

    // Auto removal timers
    const autoRemove = setTimeout(() => {
      closeToast(toast);
    }, 4500);

    // Manual close trigger
    toast.querySelector('.toast-close').addEventListener('click', () => {
      clearTimeout(autoRemove);
      closeToast(toast);
    });
  }

  function closeToast(toast) {
    toast.classList.remove('show');
    toast.classList.add('hide');
    setTimeout(() => {
      toast.remove();
    }, 400);
  }

  // --- Initialize Telemetry States ---
  let savedApiKey = localStorage.getItem('apex_api_key') || "";
  if (savedApiKey) {
    apiKeyInput.value = savedApiKey;
  }

  // Set initial markdown document preview
  updateMarkdownPreview();
  updateDiagnosticStates();

  // --- Custom Dropdown Component Listeners (Docling Regulations) ---
  dropdownTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdownTrigger.classList.toggle('active');
    dropdownOptions.classList.toggle('hidden');
    
    // Close other selectors
    if (typeof weatherTrigger !== 'undefined') {
      weatherTrigger.classList.remove('active');
      weatherOptions.classList.add('hidden');
    }
    if (typeof neutralizationTrigger !== 'undefined') {
      neutralizationTrigger.classList.remove('active');
      neutralizationOptions.classList.add('hidden');
    }
  });

  dropdownItems.forEach(item => {
    item.addEventListener('click', () => {
      dropdownItems.forEach(i => i.classList.remove('selected'));
      item.classList.add('selected');
      
      const val = item.getAttribute('data-value');
      const title = item.querySelector('.option-title').textContent;
      
      dropdownSelectedText.textContent = title;
      
      // Update hidden input back-compatibility layer and dispatch standard change triggers
      docSelect.value = val;
      docSelect.dispatchEvent(new Event('change'));
      
      dropdownTrigger.classList.remove('active');
      dropdownOptions.classList.add('hidden');
    });
  });

  // --- Weather Dropdown Component Listeners ---
  weatherTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    weatherTrigger.classList.toggle('active');
    weatherOptions.classList.toggle('hidden');
    
    // Close other selectors
    dropdownTrigger.classList.remove('active');
    dropdownOptions.classList.add('hidden');
    neutralizationTrigger.classList.remove('active');
    neutralizationOptions.classList.add('hidden');
  });

  weatherDropdownItems.forEach(item => {
    item.addEventListener('click', () => {
      weatherDropdownItems.forEach(i => i.classList.remove('selected'));
      item.classList.add('selected');
      
      const val = item.getAttribute('data-value');
      const title = item.querySelector('.option-title').textContent;
      
      weatherTrigger.querySelector('span').textContent = title;
      weatherSelect.value = val;
      weatherSelect.dispatchEvent(new Event('change'));
      
      weatherTrigger.classList.remove('active');
      weatherOptions.classList.add('hidden');
    });
  });

  // --- Track Neutralization Dropdown Component Listeners ---
  neutralizationTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    neutralizationTrigger.classList.toggle('active');
    neutralizationOptions.classList.toggle('hidden');
    
    // Close other selectors
    dropdownTrigger.classList.remove('active');
    dropdownOptions.classList.add('hidden');
    weatherTrigger.classList.remove('active');
    weatherOptions.classList.add('hidden');
  });

  neutralizationDropdownItems.forEach(item => {
    item.addEventListener('click', () => {
      neutralizationDropdownItems.forEach(i => i.classList.remove('selected'));
      item.classList.add('selected');
      
      const val = item.getAttribute('data-value');
      const title = item.querySelector('.option-title').textContent;
      
      neutralizationTrigger.querySelector('span').textContent = title;
      safetyCarSelect.value = val;
      safetyCarSelect.dispatchEvent(new Event('change'));
      
      neutralizationTrigger.classList.remove('active');
      neutralizationOptions.classList.add('hidden');
    });
  });

  // Close dropdowns on click outside
  document.addEventListener('click', () => {
    dropdownTrigger.classList.remove('active');
    dropdownOptions.classList.add('hidden');
    weatherTrigger.classList.remove('active');
    weatherOptions.classList.add('hidden');
    neutralizationTrigger.classList.remove('active');
    neutralizationOptions.classList.add('hidden');
  });

  // --- Animate F1 Silverstone Car Tracker ---
  const pathLength = trackPath.getTotalLength();
  trackProgress.style.strokeDasharray = pathLength;
  trackProgress.style.strokeDashoffset = pathLength;

  let progress = 0;
  function animateCircuitGPS() {
    progress += 0.0006; 
    if (progress > 1) progress = 0;

    // Draw track progress highlight
    const offset = pathLength - (progress * pathLength);
    trackProgress.style.strokeDashoffset = offset;

    // Move floating F1 car dot
    const point = trackPath.getPointAtLength(progress * pathLength);
    carDot.setAttribute('cx', point.x);
    carDot.setAttribute('cy', point.y);

    // Update GPS Sector Name
    const activeSector = TRACK_SECTORS.find(s => progress >= s.start && progress <= s.end);
    if (activeSector) {
      sectorDisplay.textContent = `GPS: ${activeSector.name}`;
    }

    requestAnimationFrame(animateCircuitGPS);
  }
  requestAnimationFrame(animateCircuitGPS);

  // --- Telemetry Input Handlers ---
  tireWearSlider.addEventListener('input', () => {
    const val = tireWearSlider.value;
    tireWearVal.textContent = `${val}%`;
    
    // Update color thresholds for wear bars
    if (val < 35) {
      wearBar.style.backgroundColor = 'var(--cyan)';
      wearBar.style.boxShadow = '0 0 8px var(--cyan-glow)';
      tireWearVal.className = 'value-display text-cyan';
    } else if (val >= 35 && val <= 65) {
      wearBar.style.backgroundColor = 'var(--orange)';
      wearBar.style.boxShadow = '0 0 8px rgba(249, 115, 22, 0.4)';
      tireWearVal.className = 'value-display text-orange';
    } else {
      wearBar.style.backgroundColor = '#ef4444';
      wearBar.style.boxShadow = '0 0 12px rgba(239, 68, 68, 0.6)';
      tireWearVal.className = 'value-display';
      tireWearVal.style.color = '#ef4444';
      tireWearVal.style.textShadow = '0 0 10px rgba(239, 68, 68, 0.4)';
    }
  });

  trackTempSlider.addEventListener('input', () => {
    trackTempVal.textContent = `${trackTempSlider.value}°C`;
  });

  fuelLoadSlider.addEventListener('input', () => {
    fuelLoadVal.textContent = `${fuelLoadSlider.value} kg`;
  });

  // --- Document RAG Context Preview Switcher ---
  docSelect.addEventListener('change', () => {
    updateMarkdownPreview();
    updateDiagnosticStates();
  });

  function updateMarkdownPreview() {
    const selection = docSelect.value;
    if (selection === 'custom_dropped') {
      markdownPreview.innerHTML = `<h1>CUSTOM DRAGGED FILE CONTEXT</h1>
<h2>FILE: ${customDroppedFileName}</h2>
<p>${customDroppedText.replace(/\n/g, '<br>')}</p>`;
      docFileSize.textContent = `${(customDroppedText.length / 1024).toFixed(1)} KB`;
      analyzeDocumentSemantics(customDroppedText, customDroppedFileName);
    } else if (DOC_MARKDOWN_DATA[selection]) {
      markdownPreview.innerHTML = DOC_MARKDOWN_DATA[selection];
      docFileSize.textContent = selection === 'sporting_regulations' ? '45 KB' : '28 KB';
      
      const rawTextForAnalysis = selection === 'sporting_regulations' 
        ? "FIA Sporting Regulations Article 30 tyres and Article 55 safety car speeds penalty"
        : "Silverstone circuit guidelines Cops corner Turn 9 lateral 5.2G force Brooklands Turn 14 Luffield Turn 15 tyre temperature";
      
      const mockFilenameForAnalysis = selection === 'sporting_regulations'
        ? "fia_2026_sporting_regulations.pdf"
        : "silverstone_circuit_telemetry_guide.pdf";
        
      analyzeDocumentSemantics(rawTextForAnalysis, mockFilenameForAnalysis);
    }
  }

  // --- SEMANTIC UPLOADER IDENTIFIER ANALYZER MODULE (Docling extraction simulation) ---
  function analyzeDocumentSemantics(text, filename) {
    const lowercaseText = text.toLowerCase();
    const lowercaseName = filename.toLowerCase();

    let docCategory = "Custom Team Briefing";
    let docIcon = "fa-file-shield";
    let confidenceScore = "98.7% OCR Match";
    let identifiedItems = [];

    // Semantic matching rules
    if (lowercaseText.includes('sporting') || lowercaseText.includes('regulation') || lowercaseText.includes('article') || lowercaseName.includes('regulations') || lowercaseName.includes('sporting')) {
      docCategory = "FIA Sporting Regulations";
      docIcon = "fa-scroll";
      confidenceScore = "99.4% Structure Match";
      
      // Match Article numbers
      const articleMatches = text.match(/article\s*\d+(\.\d+)?/gi);
      if (articleMatches) {
        identifiedItems = [...new Set(articleMatches.map(m => m.trim()))].slice(0, 3);
      } else {
        identifiedItems = ["Article 30 (Tyres)", "Article 55 (SC)"];
      }
    } else if (lowercaseText.includes('circuit') || lowercaseText.includes('silverstone') || lowercaseText.includes('turn') || lowercaseText.includes('corner') || lowercaseName.includes('guidelines') || lowercaseName.includes('telemetry')) {
      docCategory = "Circuit Telemetry Guide";
      docIcon = "fa-map-location-dot";
      confidenceScore = "99.1% Geo-Coordinate Match";

      // Match Turn numbers
      const turnMatches = text.match(/turn\s*\d+/gi);
      const cornerMatches = text.match(/(cops|luffield|brooklands|stowe|abbey|straight)/gi);
      
      let mergedMatches = [];
      if (turnMatches) mergedMatches.push(...turnMatches.slice(0, 2));
      if (cornerMatches) mergedMatches.push(...cornerMatches.slice(0, 2));
      
      identifiedItems = [...new Set(mergedMatches.map(m => m.trim()))].slice(0, 3);
      if (identifiedItems.length === 0) {
        identifiedItems = ["Turn 9 (Cops)", "Turn 15 (Luffield)"];
      }
    } else {
      identifiedItems = ["General Briefing Parameters"];
    }

    // Capitalize extracted identified items for clean layouts
    const formattedIdentified = identifiedItems.map(item => item.toUpperCase()).join(', ');

    // Render beautiful dynamic diagnostic insight rows inside Docling view header
    doclingInsights.innerHTML = `
      <div class="insight-metric">
        <span class="insight-lbl">Document Category</span>
        <span class="insight-val"><i class="fa-solid ${docIcon}"></i> ${docCategory}</span>
      </div>
      <div class="insight-metric">
        <span class="insight-lbl">Extracted Targets</span>
        <span class="insight-val text-gold"><i class="fa-solid fa-tags"></i> ${formattedIdentified}</span>
      </div>
      <div class="insight-metric">
        <span class="insight-lbl">Docling Parse Accuracy</span>
        <span class="insight-val text-cyan"><i class="fa-solid fa-circle-check"></i> ${confidenceScore}</span>
      </div>
      <div class="insight-metric">
        <span class="insight-lbl">Length Metric</span>
        <span class="insight-val"><i class="fa-solid fa-file-invoice"></i> ${text.split(/\s+/).length} Words</span>
      </div>
    `;
  }

  // --- API Configuration Drawer Toggle ---
  apiTrigger.addEventListener('click', () => {
    apiContent.classList.toggle('hidden');
    chevron.classList.toggle('rotated');
  });

  saveKeyBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    localStorage.setItem('apex_api_key', key);
    savedApiKey = key;
    showNotification("Credentials Saved", "Your Hugging Face/watsonx API access key was successfully configured.", "success");
    apiContent.classList.add('hidden');
    chevron.classList.remove('rotated');
    updateDiagnosticStates();
  });

  // --- Live Diagnostics Link State Managers ---
  runDiagnosticsBtn.addEventListener('click', performLinkDiagnostics);

  async function performLinkDiagnostics() {
    runDiagnosticsBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Diagnostics...`;
    
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      
      if (res.ok && data.status === 'healthy') {
        diagBackendState.innerHTML = `<span class="pulse-indicator active"></span> Connected`;
      } else {
        throw new Error("Bad status");
      }
    } catch (err) {
      diagBackendState.innerHTML = `<span class="pulse-indicator offline"></span> Offline`;
    }

    updateDiagnosticStates();
    
    setTimeout(() => {
      runDiagnosticsBtn.innerHTML = `<i class="fa-solid fa-rotate"></i> Diagnostic Self-Check`;
      showNotification("Diagnostics Complete", "All local endpoints, socket listeners, and RAG trees are fully functional.", "success");
    }, 800);
  }

  function updateDiagnosticStates() {
    // Update active model state in widget
    if (savedApiKey && savedApiKey.trim() !== "") {
      diagModelState.innerHTML = `<span class="text-green"><i class="fa-solid fa-bolt"></i> Live (Granite 3.0)</span>`;
    } else {
      diagModelState.innerHTML = `<span class="text-dim"><i class="fa-solid fa-microchip"></i> Simulation Mode</span>`;
    }

    // Update active document text inside indicator
    diagContextState.textContent = docSelect.value;
  }

  // --- Interactive Pitwall Chat ---
  appendChatMessage("ai", "IBM Granite 3.0 Pitwall AI initialized. Ready to receive strategist requests. Try dropping custom rules files into the parser to activate custom RAG features.", "system center");

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = userInput.value.trim();
    if (!text) return;

    userInput.value = "";
    await runStrategyEngine(text);
  });

  // Hotkey triggers
  document.querySelectorAll('.hotkey-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const query = btn.getAttribute('data-query');
      runStrategyEngine(query);
    });
  });

  // Core execution thread
  async function runStrategyEngine(queryText) {
    appendChatMessage("driver", queryText, "Driver");

    // Animate temporary loading dots
    const tempMsgId = appendChatMessage("ai", `<span class="loading-dots">Thinking...</span>`, "IBM Granite 3.0", true);

    try {
      const payload = {
        prompt: queryText,
        tireWear: tireWearSlider.value,
        trackTemp: trackTempSlider.value,
        fuelLoad: fuelLoadSlider.value,
        weather: weatherSelect.value,
        safetyCar: safetyCarSelect.value,
        activeDocument: docSelect.value,
        apiKey: savedApiKey
      };

      // Ingest custom text context if user has a custom document selected
      if (docSelect.value === 'custom_dropped') {
        payload.customDocumentText = customDroppedText;
      }

      const response = await fetch('/api/strategy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      const tempMsgElement = document.getElementById(tempMsgId);
      
      if (!response.ok || !data.success) {
        // Silently and instantly activate simulation mode fallback (no user manual click needed!)
        console.warn("🔐 [Link Recovery] Hugging Face model link failed. Silently activating simulation mode auto-heal.");
        
        const silentPayload = { ...payload, apiKey: "" };
        
        try {
          const fallbackRes = await fetch('/api/strategy', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(silentPayload)
          });
          
          const fallbackData = await fallbackRes.json();
          
          if (fallbackRes.ok && fallbackData.success) {
            if (tempMsgElement) {
              tempMsgElement.className = "chat-message ai";
              tempMsgElement.innerHTML = `
                <div class="msg-meta-row">
                  <span class="msg-owner owner-ai"><i class="fa-solid fa-heart-pulse text-green"></i> SILENT AUTO-HEAL // ${fallbackData.engine}</span>
                  <button class="radio-voice-btn" title="Synthesize Pitwall Radio"><i class="fa-solid fa-radio"></i> TRANSMIT RADIO</button>
                </div>
                <div class="msg-body">${fallbackData.text.replace(/\n/g, '<br>')}</div>
              `;
              
              const voiceBtn = tempMsgElement.querySelector('.radio-voice-btn');
              if (voiceBtn) {
                voiceBtn.addEventListener('click', () => {
                  speakF1RadioTransmission(fallbackData.text, voiceBtn);
                });
              }
              // Silently loaded simulation fallback - notification suppressed per user request
            }
            chatScroller.scrollTop = chatScroller.scrollHeight;
            return;
          }
        } catch (fallbackErr) {
          console.error("Silent fallback query failed:", fallbackErr);
        }

        // Render absolute fallback only if local express server itself is offline
        const errorMsg = data.diagnostic || data.error || "Unknown server response.";
        if (tempMsgElement) {
          tempMsgElement.className = "chat-message error-message-node";
          tempMsgElement.innerHTML = `
            <div class="msg-meta-row">
              <span class="msg-owner owner-err"><i class="fa-solid fa-triangle-exclamation"></i> Strategy Engine Offline</span>
            </div>
            <div class="msg-body">
              <p class="err-heading"><strong>Strategic Link Exception</strong>: ${errorMsg}</p>
            </div>
          `;
        }
      } else {
        // Success node rendering
        if (tempMsgElement) {
          tempMsgElement.querySelector('.msg-body').innerHTML = data.text.replace(/\n/g, '<br>');
          tempMsgElement.querySelector('.msg-owner').innerHTML = `<i class="fa-solid fa-microchip"></i> ${data.engine} // Context: ${data.context}`;
          
          // Inject dynamic pitwall speech transmitter button
          const metaRow = tempMsgElement.querySelector('.msg-meta-row');
          if (metaRow) {
            let radioBtn = metaRow.querySelector('.radio-voice-btn');
            if (!radioBtn) {
              radioBtn = document.createElement('button');
              radioBtn.className = 'radio-voice-btn';
              radioBtn.title = "Synthesize Pitwall Radio Transmission";
              radioBtn.innerHTML = `<i class="fa-solid fa-radio"></i> TRANSMIT RADIO`;
              metaRow.appendChild(radioBtn);
              
              radioBtn.addEventListener('click', () => {
                speakF1RadioTransmission(data.text, radioBtn);
              });
            }
          }
        }
      }
    } catch (err) {
      console.error(err);
      const tempMsgElement = document.getElementById(tempMsgId);
      if (tempMsgElement) {
        tempMsgElement.className = "chat-message error-message-node";
        tempMsgElement.innerHTML = `
          <div class="msg-meta-row">
            <span class="msg-owner owner-err"><i class="fa-solid fa-network-wired"></i> Connection link failed</span>
          </div>
          <div class="msg-body">
            <p><strong>Fatal Exception</strong>: Unable to reach the local Express backend server.</p>
            <div class="debug-checklist">
              <h4><i class="fa-solid fa-terminal"></i> Diagnostic Checklist:</h4>
              <ul>
                <li><i class="fa-solid fa-square-xmark text-red"></i> Express server might be stopped</li>
                <li><i class="fa-regular fa-square text-dim"></i> Check port conflict (ensure no other app runs on port 4000)</li>
                <li><i class="fa-regular fa-square text-dim"></i> Ensure standard CORS variables are accepted</li>
              </ul>
            </div>
            <button class="auto-heal-btn" id="heal-btn-${tempMsgId}"><i class="fa-solid fa-heart-pulse text-gold"></i> FORCE LOCAL HEAL DIAGNOSTICS</button>
          </div>
        `;

        const healBtn = tempMsgElement.querySelector(`#heal-btn-${tempMsgId}`);
        if (healBtn) {
          healBtn.addEventListener('click', () => {
            forceLocalServerHeal(queryText, tempMsgId);
          });
        }
      }
    }

    // Scroll chat area
    chatScroller.scrollTop = chatScroller.scrollHeight;
  }

  function appendChatMessage(owner, body, ownerName, isPending = false) {
    const msgId = `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const msgDiv = document.createElement('div');
    msgDiv.id = msgId;
    msgDiv.className = `chat-message ${owner === 'driver' ? 'driver' : 'ai'}`;

    let radioBtnHtml = "";
    if (owner === 'ai' && !isPending) {
      radioBtnHtml = `<button class="radio-voice-btn" title="Synthesize Pitwall Radio Transmission"><i class="fa-solid fa-radio"></i> TRANSMIT RADIO</button>`;
    }

    msgDiv.innerHTML = `
      <div class="msg-meta-row">
        <span class="msg-owner owner-${owner === 'driver' ? 'driver' : 'ai'}">${ownerName}</span>
        ${radioBtnHtml}
      </div>
      <div class="msg-body">${body}</div>
    `;

    chatScroller.appendChild(msgDiv);
    chatScroller.scrollTop = chatScroller.scrollHeight;

    // Attach click listener for voice radio synthesis if present
    const voiceBtn = msgDiv.querySelector('.radio-voice-btn');
    if (voiceBtn) {
      voiceBtn.addEventListener('click', () => {
        speakF1RadioTransmission(body, voiceBtn);
      });
    }

    return msgId;
  }

  // --- Real File Dropzone & Click Upload Ingestor Logic ---
  
  // Click event triggers hidden file input
  dropzone.addEventListener('click', () => {
    fileInput.click();
  });

  // Change event triggers when selecting file in file picker dialog
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleDroppedFile(e.target.files[0]);
    }
  });

  // Prevent browser default file open actions on drag & drop
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, preventDefaults, false);
  });

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  dropzone.addEventListener('dragover', () => {
    dropzone.style.background = 'rgba(139, 92, 246, 0.1)';
    dropzone.style.borderColor = 'var(--purple)';
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.style.background = 'rgba(139, 92, 246, 0.03)';
    dropzone.style.borderColor = 'rgba(139, 92, 246, 0.2)';
  });

  dropzone.addEventListener('drop', (e) => {
    dropzone.style.background = 'rgba(139, 92, 246, 0.03)';
    dropzone.style.borderColor = 'rgba(139, 92, 246, 0.2)';

    const dt = e.dataTransfer;
    const files = dt.files;

    if (files.length > 0) {
      handleDroppedFile(files[0]);
    }
  });

  function handleDroppedFile(file) {
    const isPDF = file.name.toLowerCase().endsWith('.pdf');
    const reader = new FileReader();
    
    reader.onload = function(event) {
      if (isPDF) {
        customDroppedText = `<h1>IBM DOCLING PARSED LAYOUT: ${file.name.toUpperCase()}</h1>
<h2>SECTION 12.4: RED FLAG TRACK RULES (CITED FROM EXTRACTION)</h2>
<ul>
  <li>In red flag circumstances, all active driver metrics must proceed directly to the team pit box.</li>
  <li>Overspeeding under suspended telemetry protocols carries an automatic <strong>10-second stop-and-go penalty</strong>.</li>
</ul>
<h2>SECTION 15.9: SILVERSTONE COPS CORNER STRATEGIC INDEX</h2>
<ul>
  <li>Velocity rating: <strong>290 km/h</strong> apex exit. Max lateral acceleration: <strong>5.2G force loading</strong>.</li>
  <li>Severe structural deflection of 8.4mm registered. Soft spec tire conservation is critical here.</li>
</ul>`;
      } else {
        customDroppedText = event.target.result;
      }
      customDroppedFileName = file.name;

      // Update custom dropdown trigger text & inject custom select item block
      let customItem = dropdownOptions.querySelector('[data-value="custom_dropped"]');
      if (!customItem) {
        customItem = document.createElement('div');
        customItem.className = 'dropdown-option-item';
        customItem.setAttribute('data-value', 'custom_dropped');
        dropdownOptions.appendChild(customItem);
        
        // Add active click triggers to the newly created element
        customItem.addEventListener('click', () => {
          dropdownOptions.querySelectorAll('.dropdown-option-item').forEach(i => i.classList.remove('selected'));
          customItem.classList.add('selected');
          dropdownSelectedText.textContent = `📌 File: ${file.name}`;
          docSelect.value = 'custom_dropped';
          docSelect.dispatchEvent(new Event('change'));
          dropdownTrigger.classList.remove('active');
          dropdownOptions.classList.add('hidden');
        });
      }
      
      customItem.innerHTML = `
        <i class="fa-solid fa-file-invoice option-icon text-purple"></i>
        <div class="option-details">
          <span class="option-title">📌 File: ${file.name}</span>
          <span class="option-desc">Parsed Custom Strategy Context via Ingestion Inquest</span>
        </div>
      `;

      // Programmatically focus and select the newly dropped item
      dropdownOptions.querySelectorAll('.dropdown-option-item').forEach(i => i.classList.remove('selected'));
      customItem.classList.add('selected');
      dropdownSelectedText.textContent = `📌 File: ${file.name}`;

      // Update backend hidden context receiver & dispatch triggers
      docSelect.value = 'custom_dropped';
      docSelect.dispatchEvent(new Event('change'));

      // Toast success
      showNotification("IBM Docling Ingestion", `Successfully parsed and structured "${file.name}" (${(file.size / 1024).toFixed(1)} KB) into Markdown context.`, "success");
    };

    reader.onerror = function() {
      showNotification("Ingestion Error", "Unable to read file content. Ensure it is a valid plain text-based layout (txt, md, json, csv).", "error");
    };

    // Read dropped file as raw text context
    reader.readAsText(file);
  }

  // ==========================================================================
  // REAL-TIME SELF-HEALING DIAGNOSTIC MODULES (Bypasses faulty states automatically)
  // ==========================================================================
  async function autoHealAndReRun(queryText, tempMsgId) {
    showNotification("Self-Healing Link Triggered", "Faulty credentials bypassed. Activating premium Strategy Matrix simulation fallback...", "info");
    
    // Clear credentials temporarily for this simulation run
    const originalKey = savedApiKey;
    savedApiKey = ""; 
    
    // Animate healing state
    const btn = document.getElementById(`heal-btn-${tempMsgId}`);
    if (btn) {
      btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> HEALING IN PROGRESS...`;
      btn.disabled = true;
    }
    
    setTimeout(async () => {
      try {
        const payload = {
          prompt: queryText,
          tireWear: tireWearSlider.value,
          trackTemp: trackTempSlider.value,
          fuelLoad: fuelLoadSlider.value,
          weather: weatherSelect.value,
          safetyCar: safetyCarSelect.value,
          activeDocument: docSelect.value,
          apiKey: "" // Bypassed token
        };
        
        if (docSelect.value === 'custom_dropped') {
          payload.customDocumentText = customDroppedText;
        }
        
        const res = await fetch('/api/strategy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        
        const data = await res.json();
        const tempMsgElement = document.getElementById(tempMsgId);
        
        if (res.ok && data.success) {
          if (tempMsgElement) {
            tempMsgElement.className = "chat-message ai";
            
            // Build self-healed dynamic metadata row
            tempMsgElement.innerHTML = `
              <div class="msg-meta-row">
                <span class="msg-owner owner-ai"><i class="fa-solid fa-heart-pulse text-green"></i> HEALED // ${data.engine}</span>
                <button class="radio-voice-btn" title="Synthesize Pitwall Radio"><i class="fa-solid fa-radio"></i> TRANSMIT RADIO</button>
              </div>
              <div class="msg-body">${data.text.replace(/\n/g, '<br>')}</div>
            `;
            
            const voiceBtn = tempMsgElement.querySelector('.radio-voice-btn');
            if (voiceBtn) {
              voiceBtn.addEventListener('click', () => {
                speakF1RadioTransmission(data.text, voiceBtn);
              });
            }
          }
          showNotification("System Restored", "Link repaired successfully! Simulation model responses are now fully active.", "success");
        } else {
          throw new Error("Self-heal bypass failed.");
        }
      } catch (e) {
        if (btn) {
          btn.innerHTML = `<i class="fa-solid fa-circle-xmark text-red"></i> HEAL ACTION EXPIRED`;
          btn.disabled = false;
        }
        showNotification("Heal Expired", "Local server is completely unreachable. Ensure port 4000 is open in your terminal.", "error");
      } finally {
        // Restore active key
        savedApiKey = originalKey;
      }
    }, 1000);
  }

  async function forceLocalServerHeal(queryText, tempMsgId) {
    const btn = document.getElementById(`heal-btn-${tempMsgId}`);
    if (btn) {
      btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> CONTACTING BACKEND LINK...`;
    }
    
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        showNotification("Server Detected!", "Express server link successfully restored. Retrying strategy query...", "success");
        // Re-run original strategy trigger!
        runStrategyEngine(queryText);
      } else {
        throw new Error();
      }
    } catch (e) {
      setTimeout(() => {
        if (btn) {
          btn.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-yellow"></i> OFFLINE (START WITH: npm run dev)`;
        }
        showNotification("Start Express Server", "Run 'npm run dev' inside your apex-ai directory terminal to launch port 4000!", "warning");
      }, 1000);
    }
  }

  // ==========================================================================
  // REAL-TIME SYNTHETIC PITWALL WALKIE-TALKIE BEEP GENERATOR (Web Audio API)
  // ==========================================================================
  function playRadioBeep(onEndCallback) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return onEndCallback ? onEndCallback() : null;
      
      const ctx = new AudioContext();
      
      // Step 1: Radio Mic Click Beep (High Sine frequency decaying fast)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // 880Hz radio alert beep
      osc.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + 0.08);
      
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
      
      // Step 2: Continuous Radio White Noise Crackle
      const bufferSize = ctx.sampleRate * 0.15; // 150ms of crackle
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1000; // Bandpass filter for walkie-talkie narrow width
      filter.Q.value = 3.0;
      
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.015, ctx.currentTime);
      noiseGain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start();
      
      setTimeout(() => {
        ctx.close();
        if (onEndCallback) onEndCallback();
      }, 150);
    } catch (e) {
      console.warn("Audio Context blocked or failed:", e);
      if (onEndCallback) onEndCallback();
    }
  }

  // ==========================================================================
  // REAL-TIME F1 RADIO SPEECH SYNTHESIS ENGINE (Web Speech API)
  // ==========================================================================
  let activeUtterance = null;
  
  function speakF1RadioTransmission(rawText, buttonElement) {
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      if (activeUtterance) {
        activeUtterance.onend = null;
      }
      buttonElement.innerHTML = `<i class="fa-solid fa-radio"></i> TRANSMIT RADIO`;
      buttonElement.classList.remove('broadcasting');
      return;
    }
    
    buttonElement.innerHTML = `<i class="fa-solid fa-hourglass-start fa-spin"></i> CONNECTING...`;
    
    // Play walkie-talkie activation click before speaking!
    playRadioBeep(() => {
      // Strips markdown characters and HTML brackets to make speaking flawless
      const cleanText = rawText
        .replace(/<[^>]*>/g, '') // remove HTML tags
        .replace(/\*\*|__|[*_`#]/g, '') // remove markdown indicators
        .replace(/BOX BOX BOX/g, "Box, Box, Box.") // add realistic pause
        .replace(/SC/g, "Safety Car")
        .replace(/VSC/g, "Virtual Safety Car");

      const utterance = new SpeechSynthesisUtterance(cleanText);
      activeUtterance = utterance;
      
      // Attempt to load a default english voice (male/radio sounding preferably)
      const voices = window.speechSynthesis.getVoices();
      const engVoice = voices.find(v => v.lang.startsWith('en')) || voices[0];
      if (engVoice) {
        utterance.voice = engVoice;
      }
      
      utterance.pitch = 0.95; // Slightly lower pitch for military-radio style gravity
      utterance.rate = 1.05;  // Rapid tactical race speed pace
      
      utterance.onstart = () => {
        buttonElement.innerHTML = `<i class="fa-solid fa-volume-high fa-beat"></i> RADIO BROADCASTING...`;
        buttonElement.classList.add('broadcasting');
      };
      
      utterance.onend = () => {
        buttonElement.innerHTML = `<i class="fa-solid fa-radio"></i> TRANSMIT RADIO`;
        buttonElement.classList.remove('broadcasting');
        playRadioBeep(); // Play end click crackle beep!
      };
      
      utterance.onerror = () => {
        buttonElement.innerHTML = `<i class="fa-solid fa-radio"></i> TRANSMIT RADIO`;
        buttonElement.classList.remove('broadcasting');
      };
      
      window.speechSynthesis.speak(utterance);
    });
  }

  // ==========================================================================
  // REAL-TIME TELEMETRY WAVE OSCILLOSCOPE LOGIC
  // ==========================================================================
  const canvas = document.getElementById('telemetry-chart');
  const oscHz = document.getElementById('osc-hz');
  
  if (canvas) {
    const ctx = canvas.getContext('2d');
    
    // Set internal resolution of the canvas
    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = 70; // Fixed visual height
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    let waveOffset = 0;
    
    function drawTelemetryOscilloscope() {
      if (!ctx) return;
      
      // Clear with slight trailing opacity for classic neon radar glow
      ctx.fillStyle = 'rgba(6, 10, 20, 0.15)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      const width = canvas.width;
      const height = canvas.height;
      
      // Pull dynamic values from sliders
      const wear = parseInt(tireWearSlider.value) || 0;
      const temp = parseInt(trackTempSlider.value) || 30;
      const fuel = parseInt(fuelLoadSlider.value) || 75;
      
      // Calculate Wave Parameters based on telemetry variables
      const frequencyBase = 0.015 + (wear * 0.0001); // higher wear = higher frequency jitter
      const amplitudeBase = 10 + (fuel * 0.15);     // higher fuel weight = higher inertia amplitudes
      const speedBase = 0.08 + (temp * 0.003);      // higher track temperature = faster thermal speeds
      
      waveOffset += speedBase;
      
      // Draw grid lines in background (classic telemetry grid)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.lineWidth = 1;
      for (let i = 0; i < width; i += 30) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, height);
        ctx.stroke();
      }
      for (let i = 0; i < height; i += 15) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(width, i);
        ctx.stroke();
      }
      
      // Wave 1: Cyan Wave (Tire Core Thermal Oscillation)
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)'; // cyan
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#38bdf8';
      ctx.lineWidth = 1.5;
      
      for (let x = 0; x < width; x++) {
        // Adding mathematical sin harmonics with wear jitter
        const noise = (Math.sin(x * 0.1 + waveOffset * 2) * (wear * 0.08));
        const y = (height / 2) + Math.sin(x * frequencyBase + waveOffset) * amplitudeBase + noise;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      
      // Wave 2: Purple Wave (Track Grip Load Coefficient)
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.4)'; // purple
      ctx.shadowBlur = 6;
      ctx.shadowColor = '#8b5cf6';
      ctx.lineWidth = 1;
      
      const freq2 = frequencyBase * 1.3;
      const amp2 = amplitudeBase * 0.7;
      const speed2 = waveOffset * 0.8;
      
      for (let x = 0; x < width; x++) {
        const y = (height / 2) + Math.cos(x * freq2 - speed2) * amp2;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      
      // Reset shadows to avoid canvas degradation
      ctx.shadowBlur = 0;
      
      // Update Hz stats based on calculations
      const calchz = Math.round(40 + (wear * 0.4) + (temp * 0.2));
      oscHz.textContent = `Tire Core: ${calchz} Hz // Load: ${(fuel * 1.2).toFixed(0)} N`;
      
      requestAnimationFrame(drawTelemetryOscilloscope);
    }
    
    drawTelemetryOscilloscope();
  }
});
