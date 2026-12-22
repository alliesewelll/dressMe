(() => {
 const button = document.querySelector('#check-ai');
 const status = document.querySelector('#ai-setup-status');
 button.onclick = async () => {
  if (button.disabled) return;
  button.disabled = true;
  status.textContent = 'Checking AI setup…';
  try {
   const response = await fetch('/ai/status', {cache:'no-store', signal:AbortSignal.timeout(5000)});
   if (!response.ok) throw new Error();
   const setup = await response.json();
   if (typeof setup.configured !== 'boolean') throw new Error();
   if (!setup.configured) {
    const keys = ['OPENAI_API_KEY','STYLE_VISION_MODEL'].filter(key => setup.missing?.includes(key));
    status.textContent = 'Set ' + (keys.join(' and ') || 'the AI key and model') + ' in the backend .env file and restart FastAPI.';
   } else {
    status.textContent = 'AI settings found. Model access hasn’t been tested.' +
     (mode === 'live' ? ' Choose a portrait and confirm consent to analyze it.' : ' Connect your wardrobe to use AI analysis.');
   }
  } catch {
   status.textContent = 'Couldn’t reach the AI setup check. Open /app/ on the running FastAPI server and try again.';
  } finally {
   button.disabled = false;
  }
 };
})();
