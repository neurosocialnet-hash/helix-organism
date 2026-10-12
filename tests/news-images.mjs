import assert from 'node:assert/strict';
import {extractFeedImage} from '../server/newsImages.js';
import {EAGLE_PIES} from '../src/organism/eaglePiePromotions.js';
assert.equal(extractFeedImage('<media:thumbnail url="https://example.com/a.jpg?x=1&amp;y=2"/>','https://example.com/feed'),'https://example.com/a.jpg?x=1&y=2');
assert.equal(extractFeedImage('<enclosure type="video/mp4" url="https://example.com/video"/>','https://example.com/feed'),null);
assert.equal(extractFeedImage('<media:content medium="image" url="/photo.jpg"/>','https://example.com/feed'),'https://example.com/photo.jpg');
assert.equal(extractFeedImage('<img src="javascript:alert(1)">','https://example.com/feed'),null);
assert.equal(EAGLE_PIES.length,3);assert(EAGLE_PIES.every(p=>new URL(p.url).hostname==='www.trading212.com'));
console.log('News image extraction and original pie promotion links passed');
