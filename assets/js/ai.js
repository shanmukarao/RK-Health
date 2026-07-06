/**
 * RK Health - AI Scribe Scribe Logic
 */

document.addEventListener('DOMContentLoaded', function() {
  // Initialize common layout
  RKHealth.initLayout('ai-summary');

  const templates = {
    cardio: `Patient Eleanor Vance, a 64-year-old female, presents with a 2-week history of episodic heavy chest tightness radiating to the left shoulder and neck. Symptoms occur primarily during physical exertion (climbing stairs) and resolve after 5-10 minutes of rest.
Vitals: BP 148/92 mmHg, HR 78 bpm, Temp 98.6F, O2 Sat 98% on room air.
ECG reveals minor ST-segment depression in anterior leads V3-V4.
Family history positive for coronary artery disease (father). Current medications: none.`,

    neuro: `Patient Marcus Aurelius, a 45-year-old male, complains of severe, throbbing, right-sided headaches occurring 2-3 times per month for the last 6 months. Headaches typically last 12-24 hours.
Symptoms are accompanied by moderate nausea, photophobia, and phonophobia. Stress and poor sleep are identified as triggers.
Exam: Cranial nerves II-XII intact. Normal reflexes. MRI of the brain is clean with no vascular malformations. BP 120/80 mmHg, HR 68 bpm.`,

    derm: `Patient Dorian Gray, a 28-year-old male, presents with a localized, itchy, red scaly rash on the flexor surface of his right forearm that has persisted for 3 weeks.
The patient reports starting a new scented soap 4 weeks ago. No fever, joint pain, or other systemic symptoms.
Exam: Well-demarcated erythematous plaque with mild scaling on the right forearm. No vesicles or active weeping. Vitals normal.`
  };

  // Cache elements
  const selectTemplate = document.getElementById('select-ai-template');
  const inputNotes = document.getElementById('ai-input-notes');
  const btnGenerate = document.getElementById('btn-generate-ai');
  const btnCopy = document.getElementById('btn-copy-ai');
  const btnPrint = document.getElementById('btn-print-ai');

  const stateInitial = document.getElementById('ai-state-initial');
  const stateLoading = document.getElementById('ai-state-loading');
  const stateResult = document.getElementById('ai-state-result');
  const loadingStep = document.getElementById('ai-loading-step');

  const soapSubj = document.getElementById('soap-subjective');
  const soapObj = document.getElementById('soap-objective');
  const soapAssess = document.getElementById('soap-assessment');
  const soapPlan = document.getElementById('soap-plan');

  // Insert Template
  selectTemplate.addEventListener('change', function() {
    const val = this.value;
    if (val && templates[val]) {
      inputNotes.value = templates[val];
    }
  });

  // Copy SOAP content
  btnCopy.addEventListener('click', function() {
    const text = `RK HEALTH - AI CLINICAL SUMMARY SOAP NOTE
==========================================
SUBJECTIVE:
${soapSubj.innerText}

OBJECTIVE:
${soapObj.innerText}

ASSESSMENT:
${soapAssess.innerText}

PLAN:
${soapPlan.innerText}
`;
    navigator.clipboard.writeText(text).then(() => {
      RKHealth.showToast('SOAP note copied to clipboard!', 'success');
    }).catch(err => {
      RKHealth.showToast('Failed to copy text.', 'error');
    });
  });

  // Print SOAP content
  btnPrint.addEventListener('click', function() {
    const printWindow = window.open('', '_blank');
    const profile = RKHealth.getProfile();
    printWindow.document.write(`
      <html>
        <head>
          <title>Clinical Summary Report</title>
          <style>
            body { font-family: 'Inter', sans-serif; padding: 20px; line-height: 1.5; color: #0f172a; }
            h2 { border-bottom: 2px solid #0284c7; padding-bottom: 5px; color: #0284c7; }
            h3 { margin-bottom: 5px; color: #0f172a; text-transform: uppercase; font-size: 14px; margin-top: 20px; }
            .meta { font-size: 13px; color: #64748b; margin-bottom: 20px; }
            p { font-size: 14px; color: #334155; margin: 0 0 10px 0; }
            .footer { margin-top: 50px; border-top: 1px solid #e2e8f0; padding-top: 10px; font-size: 12px; color: #64748b; }
          </style>
        </head>
        <body>
          <h2>Clinical Consultation Summary Note</h2>
          <div class="meta">
            Generated on: ${new Date().toLocaleString()}<br>
            Physician: ${profile.name} (${profile.title})<br>
            Medical License: ${profile.license}
          </div>
          <h3>Subjective (S)</h3>
          <p>${soapSubj.innerHTML}</p>
          <h3>Objective (O)</h3>
          <p>${soapObj.innerHTML}</p>
          <h3>Assessment (A)</h3>
          <p>${soapAssess.innerHTML}</p>
          <h3>Plan (P)</h3>
          <p>${soapPlan.innerHTML}</p>
          <div class="footer">&copy; RK Health Systems. Confidential clinical record.</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  });

  // Simulate AI pipeline
  btnGenerate.addEventListener('click', async function() {
    const rawNotes = inputNotes.value.trim();
    if (!rawNotes) {
      RKHealth.showToast('Please type or select a consultation log first.', 'warning');
      return;
    }

    // Toggle loader
    stateInitial.classList.add('d-none');
    stateResult.classList.add('d-none');
    stateLoading.classList.remove('d-none');

    // Run simulated steps with timeouts
    const steps = [
      'Scanning transcript & parsing clinical notes...',
      'Classifying subjective patient complaints...',
      'Extracting diagnostic metrics and vitals...',
      'Formulating potential differential assessment...',
      'Assembling prescription instructions & plan...'
    ];

    const stepPromises = steps.map((step, idx) => {
      return new Promise(resolve => {
        setTimeout(() => {
          loadingStep.textContent = step;
          resolve();
        }, idx * 450);
      });
    });

    try {
      // Run the placeholder generator in parallel with UI step display
      const [soap] = await Promise.all([
        generatePatientSummary(rawNotes),
        Promise.all(stepPromises)
      ]);

      // Populate SOAP elements
      soapSubj.innerHTML = soap.subjective;
      soapObj.innerHTML = soap.objective;
      soapAssess.innerHTML = soap.assessment;
      soapPlan.innerHTML = soap.plan;

      // Toggle result state
      stateLoading.classList.add('d-none');
      stateResult.classList.remove('d-none');
      
      RKHealth.showToast('Clinical SOAP summary compiled successfully!', 'success');
    } catch (err) {
      stateLoading.classList.add('d-none');
      stateInitial.classList.remove('d-none');
      RKHealth.showToast('Failed to compile summary. Check connection.', 'error');
    }
  });

  /**
   * Centralized Generative Scribe API connector placeholder.
   * Swap this mock implementation with a fetch request to OpenAI, Gemini, or a custom LLM middleware.
   * @param {string} rawNotes - The raw practitioner checkup/symptoms log.
   * @returns {Promise<Object>} The resolved clinical SOAP schema.
   */
  async function generatePatientSummary(rawNotes) {
    // Simulate real network delay (2.2 seconds)
    await sleep(2200);
    return parseNotesToSOAP(rawNotes);
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Rule-based clinical keyword parser to simulate AI intelligence
   */
  function parseNotesToSOAP(notes) {
    const lower = notes.toLowerCase();
    
    let subjective = "";
    let objective = "";
    let assessment = "";
    let plan = "";

    // 1. Identify specific template patterns
    if (lower.includes('chest tightness') || lower.includes('vance')) {
      subjective = "64-year-old female presents with 2-week history of episodic heavy chest tightness radiating to the left shoulder and neck. Symptoms occur primarily during exertion and resolve with rest. Patient reports positive family history of early CAD (father).";
      objective = "Vitals: BP 148/92 mmHg (elevated), HR 78 bpm, Temp 98.6F, O2 Sat 98% on room air. ECG reveals minor ST-segment depression in anterior leads V3-V4. Heart sounds normal, no murmurs.";
      assessment = "1. Exertional angina pectoris (differential: ischemia, myocardial infraction, muscular strain).<br>2. Stage 1 Hypertension.<br>3. History of hyperlipidemia.";
      plan = "1. Refer to Cardiology for stress echocardiogram and lipid profile.<br>2. Begin daily low-dose Aspirin (81mg) and Nitroglycerin (0.4mg sublingual PRN).<br>3. Patient instructed to visit ER immediately if chest discomfort persists longer than 15 minutes or increases in intensity.";
    } 
    else if (lower.includes('headaches') || lower.includes('aurelius')) {
      subjective = "45-year-old male complains of severe, throbbing, right-sided headaches occurring 2-3 times/month for the last 6 months. Lasts 12-24 hours, associated with nausea, photo/phonophobia. Identifies stress as a major trigger.";
      objective = "BP 120/80 mmHg, HR 68 bpm. Cranial nerves II-XII fully intact, motor and sensory functions normal. Brain MRI shows clean cerebral tissues with no vascular malformations.";
      assessment = "1. Classic Migraine Headache without aura.<br>2. Stress-related tension factors.";
      plan = "1. Prescribe Sumatriptan 50mg tablets PO at migraine onset (may repeat in 2 hours PRN, max 100mg/day).<br>2. Initiate headache diary tracking triggers, duration, and medication response.<br>3. Stress-reduction therapy and sleep hygiene improvement recommended.";
    } 
    else if (lower.includes('rash') || lower.includes('gray') || lower.includes('itchy')) {
      subjective = "28-year-old male reports localized, itchy, red scaly rash on the flexor surface of right forearm for 3 weeks. States he began using a new body soap 4 weeks ago.";
      objective = "Physical Exam: Well-demarcated, erythematous, dry scaly plaque localized to right forearm. No active vesicles, drainage, or pustules. Vitals normal.";
      assessment = "1. Contact Dermatitis (likely secondary to new soap formulation).<br>2. Eczema differential.";
      plan = "1. Discontinue use of all scented soaps; switch to hypoallergenic, fragrance-free products.<br>2. Apply Hydrocortisone 1% cream thinly to affected area twice daily for 5-7 days.<br>3. Return for follow-up if rash spreads, develops blisters, or shows signs of infection.";
    } 
    else {
      // Fallback for custom user inputs
      // Extract patient name
      const nameMatch = notes.match(/(?:patient|pt)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i);
      const name = nameMatch ? nameMatch[1] : "Patient";
      
      // Extract BP
      const bpMatch = notes.match(/bp\s*(?:is)?\s*(\d{2,3}\/\d{2,3})/i) || notes.match(/(\d{2,3}\/\d{2,3})\s*mm/i);
      const bpStr = bpMatch ? `BP was measured at ${bpMatch[1]} mmHg.` : "Vitals not specified.";

      subjective = `Patient ${name} presents for clinical consultation. Notes outline complains of symptoms described as: "${notes.substring(0, 150)}...".`;
      objective = `Physical Examination findings: ${bpStr} General appearance alert and cooperative. System exam deferred pending diagnostic tests.`;
      assessment = `1. Symptoms warranting evaluation (differential based on raw notes: chronic fatigue, localized stress, or muscular pain).`;
      plan = `1. Schedule baseline labs (Complete Blood Count, Comprehensive Metabolic Panel).<br>2. Follow-up consultation in 10-14 days to review clinical diagnostic results.<br>3. Monitor symptoms and seek urgent care if complications arise.`;
    }

    return { subjective, objective, assessment, plan };
  }
});
