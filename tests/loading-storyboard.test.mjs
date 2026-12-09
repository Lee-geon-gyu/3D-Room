import test from 'node:test';
import assert from 'node:assert/strict';
import {loadingStoryboard,loadingShotDuration,loadingSequenceDuration,loadingRevealDelay} from '../src/ui/loadingStoryboard.js';
import {readFileSync,statSync} from 'node:fs';

test('The loader retains the original cloud pavilion framing with adjusted glass',()=>{
 assert.equal(loadingStoryboard.length,1);
 assert.equal(loadingStoryboard[0].asset,'gallery-above-clouds-edge-glass.webp');
 assert.equal(loadingSequenceDuration,loadingShotDuration);assert.equal(loadingSequenceDuration,8000);
 assert.equal(loadingRevealDelay(2500),5500);
 assert.equal(loadingRevealDelay(20000),0,'loading that takes longer than the film reveals immediately when ready');
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const asset=loadingStoryboard[0].asset;
 assert.ok(html.includes(`href="./assets/loading/${asset}"`),'the preload and loader use the same image');
 const size=statSync(new URL('../public/assets/loading/'+asset,import.meta.url)).size;
 assert.ok(size>12000&&size<850000,'the loader stays within a bounded transfer size');
});
