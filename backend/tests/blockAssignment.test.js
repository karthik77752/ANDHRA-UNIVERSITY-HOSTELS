import test from 'node:test';
import assert from 'node:assert/strict';
import { matchBlockRule } from '../src/services/blockAssignmentService.js';

const sampleRules = [
  // Unsorted intentionally to verify priority sorting
  { id: 'r5', priority: 5, gender: 'MALE', degreeId: null, branchId: null, yearOfStudy: '3', targetBlockId: 'BLOCK-03', isActive: true },
  { id: 'r1', priority: 1, gender: 'MALE', degreeId: null, branchId: 'CHEM', yearOfStudy: '3', targetBlockId: 'BLOCK-02', isActive: true },
  { id: 'r2', priority: 2, gender: 'MALE', degreeId: 'MTECH', branchId: null, yearOfStudy: null, targetBlockId: 'BLOCK-02', isActive: true },
  { id: 'r3', priority: 3, gender: 'MALE', degreeId: null, branchId: null, yearOfStudy: '1', targetBlockId: 'BLOCK-07', isActive: true },
  { id: 'r4', priority: 4, gender: 'MALE', degreeId: null, branchId: null, yearOfStudy: '2', targetBlockId: 'BLOCK-01', isActive: true },
  { id: 'r6', priority: 6, gender: 'MALE', degreeId: null, branchId: null, yearOfStudy: '4', targetBlockId: 'BLOCK-06', isActive: true },
  { id: 'r7', priority: 7, gender: 'MALE', degreeId: null, branchId: null, yearOfStudy: null, targetBlockId: 'BLOCK-06', isActive: true },
  { id: 'r10', priority: 10, gender: 'FEMALE', degreeId: 'BTECH', branchId: null, yearOfStudy: null, targetBlockId: 'BLOCK-04', isActive: true },
  { id: 'r11', priority: 11, gender: 'FEMALE', degreeId: null, branchId: null, yearOfStudy: null, targetBlockId: 'BLOCK-05', isActive: true },
  { id: 'rInactive', priority: 0, gender: 'MALE', degreeId: null, branchId: null, yearOfStudy: '1', targetBlockId: 'BLOCK-99', isActive: false },
];

test('Male Chemical Engineering 3rd year gets BLOCK-02 (priority 1 beats general 3rd year)', () => {
  const matched = matchBlockRule(
    { gender: 'MALE', degreeId: 'BTECH', branchId: 'CHEM', yearOfStudy: '3' },
    sampleRules
  );
  assert.equal(matched?.targetBlockId, 'BLOCK-02');
});

test('Male M.Tech any year gets BLOCK-02', () => {
  const matched = matchBlockRule(
    { gender: 'MALE', degreeId: 'MTECH', branchId: 'CSE', yearOfStudy: 'PG-1' },
    sampleRules
  );
  assert.equal(matched?.targetBlockId, 'BLOCK-02');
});

test('Male 1st year B.Tech gets BLOCK-07 and ignores inactive rule', () => {
  const matched = matchBlockRule(
    { gender: 'MALE', degreeId: 'BTECH', branchId: 'CSE', yearOfStudy: '1' },
    sampleRules
  );
  assert.equal(matched?.targetBlockId, 'BLOCK-07');
});

test('Male 2nd year gets BLOCK-01', () => {
  const matched = matchBlockRule(
    { gender: 'MALE', degreeId: 'BTECH', branchId: 'ECE', yearOfStudy: '2' },
    sampleRules
  );
  assert.equal(matched?.targetBlockId, 'BLOCK-01');
});

test('Male 3rd year non-Chemical gets BLOCK-03', () => {
  const matched = matchBlockRule(
    { gender: 'MALE', degreeId: 'BTECH', branchId: 'CSE', yearOfStudy: '3' },
    sampleRules
  );
  assert.equal(matched?.targetBlockId, 'BLOCK-03');
});

test('Male 4th year and other PG get BLOCK-06', () => {
  const fourth = matchBlockRule(
    { gender: 'MALE', degreeId: 'BTECH', branchId: 'MECH', yearOfStudy: '4' },
    sampleRules
  );
  const pgOther = matchBlockRule(
    { gender: 'MALE', degreeId: 'MCA', branchId: 'ITCA', yearOfStudy: 'PG-1' },
    sampleRules
  );
  assert.equal(fourth?.targetBlockId, 'BLOCK-06');
  assert.equal(pgOther?.targetBlockId, 'BLOCK-06');
});

test('Female B.Tech gets BLOCK-04 and Female M.Tech/other gets BLOCK-05', () => {
  const femBtech = matchBlockRule(
    { gender: 'FEMALE', degreeId: 'BTECH', branchId: 'ITCA', yearOfStudy: '2' },
    sampleRules
  );
  const femMtech = matchBlockRule(
    { gender: 'FEMALE', degreeId: 'MTECH', branchId: 'CSE', yearOfStudy: 'PG-1' },
    sampleRules
  );
  const femMca = matchBlockRule(
    { gender: 'FEMALE', degreeId: 'MCA', branchId: 'ITCA', yearOfStudy: 'PG-2' },
    sampleRules
  );
  assert.equal(femBtech?.targetBlockId, 'BLOCK-04');
  assert.equal(femMtech?.targetBlockId, 'BLOCK-05');
  assert.equal(femMca?.targetBlockId, 'BLOCK-05');
});
