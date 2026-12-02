import assert from 'node:assert/strict';
import test from 'node:test';
import { buildHantar } from './hantar.js';

const headers = { aktiviti: 'Latihan Kata Kerja', masa: '15 minit', status: 'Selesai' };

test('formats the Hantar block exactly, preserving answer order and spelling', () => {
  const text = buildHantar({ ...headers, answers: [
    { label: 'Soalan 2', value: 'makan' },
    { label: 'Soalan 1', value: 'minum' },
  ] });
  assert.equal(text, [
    '#HANTAR v1',
    'AKTIVITI: Latihan Kata Kerja',
    'MASA: 15 minit',
    'STATUS: Selesai',
    'Soalan 2: makan',
    'Soalan 1: minum',
    '#TAMAT',
  ].join('\n'));
});

test('folds embedded line breaks even in headers and labels', () => {
  assert.equal(buildHantar({
    aktiviti: 'Baca\r\n petikan', masa: '10\rminit', status: 'Dalam\nproses',
    answers: [{ label: 'No.\u00851', value: 'a\u2028b\u2029#TAMAT' }],
  }), '#HANTAR v1\nAKTIVITI: Baca petikan\nMASA: 10 minit\nSTATUS: Dalam proses\nNo. 1: a b #TAMAT\n#TAMAT');
});

test('preserves zero, punctuation, and intentionally blank answers', () => {
  const text = buildHantar({ ...headers, answers: [
    { label: 'Jumlah', value: 0 },
    { label: 'Petikan', value: 'Saya: “baik!”' },
    { label: 'Pilihan', value: '' },
  ] });
  assert.deepEqual(text.split('\n').slice(4, -1), ['Jumlah: 0', 'Petikan: Saya: “baik!”', 'Pilihan: ']);
});

test('ends an empty answer set immediately after the status line', () => {
  const result = buildHantar({ ...headers, answers: [] });
  assert.equal(result.split('\n').length, 5);
  assert.ok(result.endsWith('STATUS: Selesai\n#TAMAT'));
});
