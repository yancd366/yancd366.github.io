import {isActionImage} from './knowledge-presentation.js';
import {sourceExtractionState,sourcePointsHTML,sourceTileHTML} from './source-extractions.js';
import {previewDaysFor} from './media-policy.js';
import {esc} from './ui.js';

function imagePreview(c,image){
  return image.thumbnail
    ? `<img class="douyin-image-preview" data-capture-image="${esc(c.id)}" data-image-index="${image.imageIndex}" alt="第 ${image.imageIndex+1} 张原图" loading="lazy">`
    : '<p class="small muted">原图预览暂不可用。</p>';
}
function imageNotes(image){
  return `${image.observation?`<p>${esc(image.observation)}</p>`:''}${image.visibleText?`<p class="image-ocr">${esc(image.visibleText)}</p>`:image.observation?'':`<p>${esc(image.text)}</p>`}`;
}
export function knowledgeImageSections(s,k,c,points){
  const items=c?.imageEvidence||[];
  const action=[],reference=[],reading=[];
  for(const image of items){
    const source={kind:'image_post',imageIndex:image.imageIndex};
    const attached=points.get(`image:${image.imageIndex}`)||[];
    if(isActionImage(image)||sourceExtractionState(s,c,source).complete){
      const body=`<p class="notebook-media-label">第 ${image.imageIndex+1} 张</p>${imagePreview(c,image)}${sourcePointsHTML(attached)}
        <details class="notebook-observation"><summary>图片依据</summary>${imageNotes(image)}</details>
        <div class="source-tile-actions">
          <button class="secondary" data-extract-image="${esc(k.id)}" data-image-index="${image.imageIndex}">提取动作</button>
          <button class="secondary" data-manual-activity="${esc(c.id)}" data-source-type="image" data-image-index="${image.imageIndex}">手动添加</button>
        </div>`;
      action.push(sourceTileHTML(s,c,source,body,'douyin-image-item'));
    }else {
      reading.push(...attached);
      reference.push(`<details class="image-reference"><summary>第 ${image.imageIndex+1} 张</summary>${imagePreview(c,image)}${imageNotes(image)}</details>`);
    }
  }
  return {reading,actions:action.length?`<details class="douyin-image-evidence" open><summary>动作配图 <span class="small muted">${action.length} 张</span></summary><p class="image-retention">预览保留 ${previewDaysFor(c)} 天</p>${action.join('')}</details>`:'',
    references:reference.length?`<details class="notebook-reference-gallery"><summary>原图与识别文字 <span class="small muted">${reference.length} 张</span></summary>${reference.join('')}</details>`:''};
}
