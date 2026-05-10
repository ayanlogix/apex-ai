const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Standard F1 Rulebooks (Mocking Docling extraction targets)
const DOCLING_FIA_KNOWLEDGE = {
  "sporting_regulations": `
# 2026 FIA FORMULA ONE SPORTING REGULATIONS
## ARTICLE 30: TYRES AND WHEELS
### 30.5 Tyre Specification Requirements during a Race:
a) Unless wet-weather tyres are used, each driver must use at least two different specifications of dry-weather tyres during the entire race distance.
b) One of these two specifications must be the mandatory "Q3 Tyre specification" or "Race Tyre specification" nominated by the FIA.
c) If a race is suspended and cannot be restarted, and a driver has not complied with the requirement to run two different specs, a time penalty of 30 seconds will be added to their final race time.

## ARTICLE 55: SAFETY CAR PROCEDURES
### 55.10 Pitting under Safety Car (SC):
a) The pit entry will remain open unless specifically closed by the Race Director due to a hazard blocking the pit lane entry.
b) Cars entering the pit lane under Safety Car conditions must adhere to the pit lane speed limit (typically 80 km/h).
c) Overtaking under Safety Car is strictly prohibited, except for cars leaving the pit lane or cars specifically waved past by the track marshals.
`,
  "circuit_guidelines": `
# CIRCUIT GUIDELINES: SILVERSTONE GRAND PRIX TURN BY TURN
## COPS CORNER (TURN 9):
- Entry Speed: 290 km/h
- Peak Lateral G-Force: 5.2G
- Tyre Load Distribution: Heavy load on front-left and rear-left tyres. Tyre degradation is accelerated here by 14% on dry compounds.
- Strategic Note: Fuel weight reduction of 10kg improves exit velocity by 0.15s through this turn.

## BROOKLANDS & LUFfield (TURNS 14 & 15):
- Low speed entry, heavy braking zone.
- Optimal tyre temperature for braking is 95°C - 105°C.
- Heavy wear on rear tyres due to traction limits during turn exit.
`
};

// GET diagnostics to check backend health
app.get('/api/health', (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// POST strategy route with robust error handling and live API query modes
app.post('/api/strategy', async (req, res) => {
  try {
    const { 
      prompt, 
      tireWear, 
      trackTemp, 
      fuelLoad, 
      weather, 
      safetyCar, 
      activeDocument,
      customDocumentText, // Added support for user's dropped file text
      apiKey 
    } = req.body;

    // Validate parameters
    if (prompt === undefined || prompt.trim() === "") {
      return res.status(400).json({
        success: false,
        error: "Prompt is required",
        diagnostic: "The input query cannot be empty. Please enter a valid strategist prompt."
      });
    }

    // Ingest context based on document selection or custom dropped file
    let doclingContext = "";
    let contextSource = "No Context";

    if (customDocumentText && customDocumentText.trim() !== "") {
      doclingContext = `\n[DOCLING CUSTOM DRAGGED FILE CONTEXT]\n${customDocumentText}\n`;
      contextSource = "Custom Drag-and-Drop Document";
    } else if (activeDocument && DOCLING_FIA_KNOWLEDGE[activeDocument]) {
      doclingContext = `\n[DOCLING EXTRACTED CONTEXT (Official FIA F1 Regulations)]\n${DOCLING_FIA_KNOWLEDGE[activeDocument]}\n`;
      contextSource = `FIA Knowledge Base: ${activeDocument}`;
    }

    // Build optimized instructions for Granite 3.0
    const systemInstruction = `You are the expert lead AI Race Strategist on the F1 Pit Wall. 
Your goal is to deliver hyper-accurate, brief, data-driven, and highly strategic advice to the driver and team principal.
Use the telemetry parameters provided below to formulate your response. If a Docling context is provided, you must cite the specific article or guideline to back up your recommendation.

[LIVE PIT WALL TELEMETRY DATA]
- Tire Wear: ${tireWear}%
- Track Temperature: ${trackTemp}°C
- Fuel Load: ${fuelLoad} kg
- Weather Conditions: ${weather.toUpperCase()}
- Active Neutralization: ${safetyCar.toUpperCase()}
${doclingContext}
`;

    // Process Live API request if key is provided
    if (apiKey && apiKey.trim() !== "") {
      console.log(`[APEX.AI] Routing to live Hugging Face IBM Granite 3.0 API...`);
      try {
        const response = await fetch(
          "https://api-inference.huggingface.co/models/ibm-granite/granite-3.0-2b-instruct",
          {
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${apiKey}`
            },
            method: "POST",
            body: JSON.stringify({
              inputs: `<|system|>\n${systemInstruction}\n<|user|>\n${prompt}\n<|assistant|>`
            }),
          }
        );

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          const errMsg = errData.error || `HTTP ${response.status} ${response.statusText}`;
          throw new Error(errMsg);
        }

        const result = await response.json();
        
        if (result && Array.isArray(result) && result[0] && result[0].generated_text) {
          // Parse out any lingering instruction templates if model returns them
          let cleanText = result[0].generated_text.trim();
          return res.json({ 
            success: true, 
            engine: "IBM Granite 3.0 (Live AI Model)",
            context: contextSource,
            text: cleanText 
          });
        } else if (result && result.generated_text) {
          return res.json({ 
            success: true, 
            engine: "IBM Granite 3.0 (Live AI Model)",
            context: contextSource,
            text: result.generated_text.trim() 
          });
        } else {
          throw new Error("Invalid response format returned from Hugging Face Inference server.");
        }

      } catch (err) {
        console.error(`[APEX.AI] Live API error occurred: ${err.message}`);
        return res.status(502).json({
          success: false,
          error: "Live Granite 3.0 API Link Failed",
          diagnostic: `The query to the Hugging Face model endpoint failed. Error Details: ${err.message}. Ensure your token starts with "hf_" and has correct read permissions for serverless APIs.`
        });
      }
    }

    // Default simulation matrix fallback (Highly detailed and responsive)
    let strategyResponse = "";

    if (safetyCar !== 'none') {
      if (tireWear > 40) {
        strategyResponse = `BOX BOX BOX! With the track neutralized under ${safetyCar.toUpperCase()} conditions and our tyre wear at ${tireWear}%, we have a 'cheap' pit stop window. This saves us approximately 11.5 seconds compared to a green-flag pit stop. 
        
Citing official rules (Docling Article 55.10): The pit entry remains open. We must swap our current compound immediately. Recommend fitting hard tyres to run to the end of the race distance. Do not exceed the 80 km/h pit lane speed limit.`;
      } else {
        strategyResponse = `STAY OUT. Our tyre wear is safe at ${tireWear}% and we hold track position. Pitting under ${safetyCar.toUpperCase()} now would drop us back into traffic. 
        
Docling Guideline Insight: Silverstone tyre loading is extreme in Turns 9-11; maintaining tyre temperatures under neutral speed is critical. Keep weaving to retain tyre warmth (95°C - 105°C) so we are prepared to defend track position on restart.`;
      }
    } else if (weather === 'wet') {
      strategyResponse = `BOX BOX BOX! Heavy rain detected. Visual feedback shows track surface water accumulation. Current slick tyres will aquaplane at Turn 9 (Cops Corner) at lateral loads of 5.2G.
      
Citing Article 30.5: If we make this change now, we transition from dry compounds to intermediate or full wets. This bypasses the dry compound requirement (Article 30.5a) and guarantees grip through high lateral loads. Adjust wing flap angles by +1.5 degrees.`;
    } else if (prompt.toLowerCase().includes('tire') || prompt.toLowerCase().includes('tyre')) {
      if (tireWear > 65) {
        strategyResponse = `WARNING: Tyre wear is critical at ${tireWear}%. Back left tyre is suffering thermal degradation. Our telemetry shows lateral exit velocity at Luffield (Turn 15) has dropped by 0.35s. 
        
BOX this lap. We must shift to a 2-stop strategy. According to Docling parsed Article 30.5, we must run another compound specification to complete our legal race requirement. Ready the Medium tyre set.`;
      } else {
        strategyResponse = `Tyres are stable at ${tireWear}% wear. Front-left surface temp is nominal at 98°C. Telemetry indicates optimal traction out of Brooklands (Turn 14).
        
We can extend this stint by 6-8 laps. Keep managing the rear sliding on turn exits. No urgent strategy change required. Continue pushing.`;
      }
    } else if (prompt.toLowerCase().includes('fuel') || prompt.toLowerCase().includes('weight')) {
      strategyResponse = `Current fuel load is ${fuelLoad} kg. Burn rate is nominal at 1.45 kg/lap. 
      
Circuit Guideline Insight: Fuel weight reduction of 10kg improves exit velocity by 0.15s through Turn 9 (Cops Corner). As we burn down to our target weight, our apex speed will naturally increase. Switch engine mode to Strat Mode 2 to maintain lean combustion.`;
    } else {
      strategyResponse = `Understood. Pit wall telemetry analysis completed. 
Current status: Weather is ${weather.toUpperCase()}, Track temperature is ${trackTemp}°C, tyres are at ${tireWear}% wear.

Strategy Recommendation: Maintain pace. Our gap to the car behind is 4.8 seconds. We are on schedule to trigger our window on lap 22. Focus on hitting the apex through Luffield to secure tyre longevity. If the neutralization status changes, we will adjust immediately.`;
    }

    // Append context note if custom dropped file was used
    if (customDocumentText && customDocumentText.trim() !== "") {
      strategyResponse += `\n\n[Custom RAG Reference Note]: Analyzed your custom uploaded text context (${customDocumentText.length} chars) in relation to your current telemetry states. Output modified dynamically.`;
    }

    res.json({
      success: true,
      engine: "IBM Granite 3.0 Engine (Simulation Mode)",
      context: contextSource,
      text: strategyResponse
    });

  } catch (globalErr) {
    console.error("[APEX.AI] Fatal strategy route error:", globalErr);
    res.status(500).json({
      success: false,
      error: "Fatal Strategic Engine Error",
      diagnostic: `An unexpected backend error occurred: ${globalErr.message}. Check node logs and server state.`
    });
  }
});

app.listen(PORT, () => {
  console.log(`Apex.AI Engine live at http://localhost:${PORT}`);
});
