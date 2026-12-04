import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const markup = file => readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
const attr = (tag, name) => new RegExp('\\s' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag)
  ?.slice(1).find(value => value !== undefined);

function checkLandmarks(html, name) {
  for (const tag of ['header', 'nav', 'main', 'footer']) {
    assert.match(html, new RegExp('<' + tag + '[\\s>]', 'i'), name + ' is missing <' + tag + '>');
  }
}
function checkImages(html, file) {
  for (const img of html.match(/<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi) ?? []) {
    assert.ok(attr(img, 'alt')?.trim(), file + ' has an image without non-empty alt text: ' + img);
    const src = attr(img, 'src');
    assert.ok(src, file + ' has an image without a src');
    if (!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(src)) {
      assert.ok(existsSync(resolve(dirname(file), decodeURIComponent(src.split(/[?#]/)[0]))), file + ' has a missing image: ' + src);
    }
  }
}

const folder = existsSync('index.html') ? '.' : 'starter-code';
const pages = ['index.html', 'projects.html', 'contact.html'];
for (const name of pages) {
  test(name + ' has semantic landmarks, working navigation, and image descriptions', () => {
    const file = resolve(folder, name);
    assert.ok(existsSync(file), 'Create ' + name + ' alongside the other portfolio pages.');
    const html = markup(file);
    checkLandmarks(html, name);
    checkImages(html, file);
    const nav = /<nav\b[^>]*>([\s\S]*?)<\/nav\s*>/i.exec(html)?.[1] ?? '';
    const links = (nav.match(/<a\b[^>]*>/gi) ?? []).map(tag => attr(tag, 'href')?.split(/[?#]/)[0]);
    for (const target of pages) {
      assert.ok(links.some(link => link && !link.startsWith('/') && resolve(folder, link) === resolve(folder, target)),
        name + ' needs a relative navigation link to ' + target);
    }
  });
}

test('Contact form has labeled name, email, and message fields', () => {
  const html = markup(resolve(folder, 'contact.html'));
  const form = /<form\b[^>]*>([\s\S]*?)<\/form\s*>/i.exec(html)?.[1];
  assert.ok(form, 'Add a form to contact.html');
  const inputs = form.match(/<input\b[^>]*>/gi) ?? [];
  const labelTargets = (form.match(/<label\b[^>]*>/gi) ?? []).map(label => attr(label, 'for'));
  for (const [kind, field] of [
    ['name', inputs.find(input => ['text', undefined].includes(attr(input, 'type')?.toLowerCase()))],
    ['email', inputs.find(input => attr(input, 'type')?.toLowerCase() === 'email')],
    ['message', form.match(/<textarea\b[^>]*>/i)?.[0]],
  ]) {
    assert.ok(field, 'Add the ' + kind + ' field');
    const id = attr(field, 'id');
    assert.ok(id && labelTargets.includes(id), 'Pair a label with the ' + kind + ' field using for and id');
  }
});
