import test from 'node:test';
import assert from 'node:assert/strict';
import {slugify,validSlug,safeUrl,contentPath,bottleStyle,newContent,newInventory,localized} from '../lib/model.ts';
test('URL slugs are normalized and bounded',()=>{assert.equal(slugify(' È un vino! '),'e-un-vino');assert(validSlug('field-guide'));assert(!validSlug('../private'));assert(!validSlug('x'.repeat(86)))});
test('External link schemes are limited',()=>{assert.equal(safeUrl('javascript:alert(1)'),'');assert.equal(safeUrl('data:text/html,x'),'');assert.equal(safeUrl('https://example.com'),'https://example.com/')});
test('Public routes are stable in both locales',()=>{const c=newContent('hospitality','guide-chapter');c.category='restaurant-operations';c.slug='chapter';assert.equal(contentPath(c,'en'),'/en/hospitality/guide/restaurant-operations/chapter');assert.equal(contentPath(c,'it'),'/it/hospitality/guide/restaurant-operations/chapter')});
test('Every editable record is private by default',()=>{const a=newContent(),b=newContent();assert.equal(a.status,'draft');a.copies.en.title='a';assert.equal(b.copies.en.title,'');assert.equal(newInventory().quantity,1)});
test('Bottle photo is generic and localization falls back',()=>{assert.equal(bottleStyle('Rosé'),'rose');assert.equal(bottleStyle('Sparkling'),'sparkling');assert.equal(localized({copies:{en:{title:'Original'}}},'it').title,'Original')});
