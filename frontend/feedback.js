(() => {
 const panel=document.querySelector('#recommendation-history'), status=document.querySelector('#feedback-status');
 let reviews = [];
 const pendingOnly = document.querySelector('#needs-review');
 pendingOnly.onchange = showProgress;
 const nextReview = document.querySelector('#next-unreviewed');
 let lastReview = -1;
 nextReview.onclick = () => {
  for (let step = 1; step <= reviews.length; step++) {
   const index = (lastReview + step) % reviews.length;
   const form = reviews[index];
   if (form.dataset.review !== 'pending' || form.dataset.saving || form.hidden) continue;
   lastReview = index;
   form.scrollIntoView({block: 'center'});
   form.elements.feedback.focus({preventScroll: true});
   return;
  }
 };
 function showProgress() {
  if (!reviews.length || reviews.some(form => !form.dataset.review && !form.dataset.failed)) return;
  pendingOnly.disabled = false;
  for (const form of reviews) {
   form.hidden = !!pendingOnly.checked && form.dataset.review !== 'pending' && !form.dataset.dirty;
  }
  const reviewed = reviews.filter(form => form.dataset.review === 'saved').length;
  const remaining = reviews.filter(form => form.dataset.review === 'pending').length;
  nextReview.disabled = remaining === 0;
  const unavailable = reviews.length - reviewed - remaining;
  status.textContent = `${reviewed} of ${reviews.length} loaded recommendations reviewed · ${remaining} left to review`
   + (unavailable ? ` · ${unavailable} unavailable` : '')
   + (pendingOnly.checked && reviews.every(form => form.hidden) ? ' · No pending reviews in this list.' : '');
 }
 document.querySelector('#load-recommendations').onclick=async e=>{
  if (reviews.some(form => form.dataset.saving === 'true')) {
   status.textContent = 'Feedback is still saving. Wait for it to finish before reloading.';
   return;
  }
  if (reviews.some(form => form.dataset.dirty === 'true') &&
      !window.confirm('Reload recommendations and discard unsaved feedback? Cancel to keep editing.')) return;
  pendingOnly.disabled = true;
  nextReview.disabled = true;
  lastReview = -1;
  reviews = [];
  panel.innerHTML='';
  if(mode!=='live'){status.textContent='Connect an existing user to the backend to review saved recommendations. Demo suggestions are not saved recommendation records.';return;}
  const target=user;e.target.disabled=true;status.textContent='Loading…';
  try{
   const rows=await api('recommendations?limit=50');
   if(mode!=='live'||user!==target)return;
   panel.innerHTML=rows.map(r=>`<form class="palette-card" data-rec="${r.recommendation_id}" data-user="${target}"><h3>${esc(r.recommendation)} · #${r.recommendation_id}</h3><p>${esc(r.recommendation_reason||'No explanation saved.')}</p><p class="review-state fine">Checking review status…</p><label>Your reaction <select name="feedback" required><option value="" disabled selected>Choose your reaction</option><option>LIKE</option><option>NEUTRAL</option><option>DISLIKE</option></select></label><label>Rating <select name="rating"><option value="">Not rated</option>${[1,2,3,4,5].map(n=>`<option>${n}</option>`).join('')}</select></label><label>Did you purchase it? <select name="purchased"><option value="">Not answered</option><option value="true">Yes</option><option value="false">No</option></select></label><label>Notes <textarea name="comments" maxlength="2000"></textarea></label><button class="primary">Save feedback</button><p class="feedback-dirty fine" role="status"></p><p class="feedback-result" role="status"></p></form>`).join('');
   // Load prior values so repeat reviews never silently overwrite them with defaults.
   reviews = [...panel.querySelectorAll('form')];
   await Promise.all(reviews.map(async form=>{
    form.querySelector('button').disabled=true;
    try{const response=await fetch(`/users/${target}/recommendations/${form.dataset.rec}/feedback`,{signal:AbortSignal.timeout(10000)});
     if(response.status===404){form.dataset.review='pending';form.querySelector('.review-state').textContent='Not reviewed yet';return;}
     if(!response.ok)throw new Error('Could not load existing feedback. Reload before editing.');
     const saved=await response.json();form.dataset.review='saved';form.querySelector('.review-state').textContent='Reviewed';form.querySelector('button').textContent='Update feedback';for(const k of ['feedback','rating','purchased','comments'])form.elements[k].value=saved[k]===null?'':String(saved[k]);
    }catch(error){form.querySelector('.review-state').textContent='Review status unavailable';form.dataset.failed='true';form.querySelector('.feedback-result').textContent=error.message;}
    finally{form.querySelector('button').disabled=form.dataset.failed==='true';}
   }));
   if(mode!=='live'||user!==target)return;
   if(rows.length) showProgress();
   else status.textContent='No saved recommendations yet.';
  }catch(error){status.textContent=error.message;}finally{e.target.disabled=false;}
 };
 function markEdited(event) {
  const form = event.target.closest('form[data-rec]');
  if (!form || form.dataset.failed === 'true') return;
  form.dataset.dirty = 'true';
  form.dataset.revision = String(Number(form.dataset.revision || 0) + 1);
  form.querySelector('.feedback-dirty').textContent = 'Unsaved changes';
  form.querySelector('.feedback-result').textContent = '';
 }
 panel.addEventListener('input', markEdited);
 panel.addEventListener('change', markEdited);
 panel.addEventListener('submit',async e=>{e.preventDefault();const form=e.target;
  if(mode!=='live'||user!==Number(form.dataset.user)){status.textContent='Your selected user changed. Reload recommendations.';panel.innerHTML='';return;}
  if (form.dataset.saving === 'true' || form.dataset.failed === 'true') return;
  const b=form.querySelector('button'), output=form.querySelector('.feedback-result');
  if (!['LIKE','NEUTRAL','DISLIKE'].includes(form.elements.feedback.value)) {
   output.textContent='Choose a reaction before saving your feedback.';
   form.elements.feedback.focus();
   return;
  }
  form.dataset.saving = 'true';
  const previousLabel = b.textContent;
  b.disabled=true;
  b.textContent='Saving…';
  output.textContent='Saving your feedback…';
  const revision = form.dataset.revision;
  try{const values=Object.fromEntries(new FormData(form));await api(`recommendations/${form.dataset.rec}/feedback`,'PUT',{feedback:values.feedback,rating:values.rating?Number(values.rating):null,purchased:values.purchased===''?null:values.purchased==='true',comments:values.comments||null});form.querySelector('.review-state').textContent='Reviewed';b.textContent='Update feedback';form.dataset.review='saved';const unchanged = revision === form.dataset.revision;if(unchanged) delete form.dataset.dirty;showProgress();form.querySelector('.feedback-dirty').textContent=unchanged?'':'Unsaved changes';output.textContent=unchanged?'Feedback saved. Thank you!':'Earlier changes saved. Save again to include your latest edits.';window.dispatchEvent(new Event('feedback-saved'));}catch(error){b.textContent=previousLabel;output.textContent=error.message;}finally{delete form.dataset.saving;b.disabled=false;}
 });
})();
