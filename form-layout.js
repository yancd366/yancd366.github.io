// One scroller per sheet. Keep the native form and submitter (including secondary
// submit actions) intact. Multi-form settings and custom review bars own their layout.
const singleForms=new Set([
  'appearance-form',
  'issue-history','issue-form','issue-drop',
  'routine-form',
  'version-form','template-form','template-rename-form',
  'trial-batch','trial-detail',
  'focus-review',
  'plan-change-form',
  'trend-index','trend-detail','trend-check',
  'memory-index','memory-detail','memory-edit','memory-delete',
  'topic-detail','topic-create','topic-compare','topic-sources','topic-index','topic-detach',
  'topic-edit-form','topic-from-session',
  'trial-form',
  'review-export-form','review-preview-form','review-import-form','review-result-form','review-log-form',
  'compose-topic','pack-builder','pack-review','activity-form','book-form','capture-form','knowledge-form','knowledge-confirm-form',
  'follow-along-form','video-log','scene-form','scene-confirm-form','scene-done-form',
  'scene-ai-form','scene-pool-input','manual-log-form','finish-form','session-form',
  'today-equipment-form','self-check-form','self-check-save','assessment-form',
  'ability-intake-form','ability-confirm-form','ai-log-form','manual-video-summary-form',
  'observation-form','digest-confirm-form','method-confirm-form','source-feedback-form',
  'share-features-form','ingest-settings-form','daily-settings-form','daily-done-form',
  'share-batch-picker','series-edit-form','recorded-set-edit-form','studio-superset-form',
  'identify-form','training-clip-form','action-source-form','action-goals-form','search-confirm-form','identity-form','combined-form'
]);

export function layoutSheet(dialog){
  dialog.classList.remove('form-sheet');
  const body=dialog.querySelector('.dialog-body');
  const form=body.querySelector(':scope > form');
  if(!singleForms.has(form?.id)||body.querySelectorAll('form').length!==1)return;
  const submit=form.querySelector(':scope > .capture-submit-actions, :scope > button.primary[type="submit"]');
  if(!submit)return;

  const fields=document.createElement('div'),actions=document.createElement('div');
  fields.className='sheet-fields';
  actions.className='sheet-actions';
  const previous=form.querySelector('[data-action="self-check-prev"]');
  if(previous)actions.append(previous);
  if(form.id==='scene-form'){
    const count=form.querySelector('#scene-selected-count');
    if(count){
      const status=document.createElement('span');
      status.setAttribute('aria-live','polite');
      status.append('已选 ',count);
      actions.append(status);
    }
  }
  actions.append(submit);
  for(const node of [...body.childNodes]){
    if(node===form)fields.append(...form.childNodes);
    else{
      // A shortcut in the introductory copy must never submit the form.
      if(node.matches?.('button:not([type])'))node.type='button';
      node.querySelectorAll?.('button:not([type])').forEach(b=>b.type='button');
      fields.append(node);
    }
  }
  form.append(fields,actions);
  dialog.classList.add('form-sheet');
  form.addEventListener('invalid',event=>{
    for(let el=event.target;el&&el!==form;el=el.parentElement){
      if(el.tagName==='DETAILS')el.open=true;
    }
  },true);
}

export function showFormError(form,text){
  const content=form.querySelector('.sheet-fields')||form;
  let message=content.querySelector('[data-form-error]');
  if(!message){
    message=document.createElement('p');
    message.className='notice error';
    message.dataset.formError='';
    message.setAttribute('role','alert');
    content.prepend(message);
  }
  message.textContent=text;
  message.scrollIntoView({block:'nearest'});
}
