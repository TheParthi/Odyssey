import { describe, expect, it } from 'vitest';
import { rewrite } from './rewriter.js';

const cpp = (src: string): string => rewrite(src, 'cpp', 'trace').code;

describe('the C++ rewriter', () => {
  it('leaves the list a for-each walks alone: no step lands inside `{1, 6, 8, 9}`', () => {
    const out = cpp(['int solve(int n) {', '    int count = 0;', '    for (int d : { 1, 6, 8, 9 }) {', '        count += d;', '    }', '    return count;', '}'].join('\n'));
    expect(out).toContain('for (int d : { 1, 6, 8, 9 }) {');
    // The loop body is still stepped.
    expect(out).toMatch(/ody::step\(4, \{[^}]*\}\); count \+= d;/);
  });

  it('still steps a block that follows a case label', () => {
    const out = cpp(['int solve(int n) {', '    switch (n) {', '        case 1: {', '            n++;', '        }', '    }', '    return n;', '}'].join('\n'));
    expect(out).toMatch(/ody::step\(4, \{[^}]*\}\); n\+\+;/);
  });

  it('reads a parameter whose type closes three templates at once', () => {
    const out = cpp(['static void walk(int u, vector<vector<pair<int, int>>>& adj, vector<int>& tin) {', '    tin[u] = 1;', '}'].join('\n'));
    expect(out).toContain('"[\\"u\\",\\"adj\\",\\"tin\\"]"');
    expect(out).not.toContain('ody::v("vector"');
  });

  it('does not watch a reference local once its block removes from a container', () => {
    const out = cpp(['int solve(unordered_map<int, list<int>>& buckets, int k) {', '    list<int>& old = buckets[k];', '    buckets.erase(k);', '    return k;', '}'].join('\n'));
    expect(out).not.toContain('ody::v("old"');
  });

  it('keeps watching a reference local when nothing is removed', () => {
    const out = cpp(['int solve(unordered_map<int, list<int>>& buckets, int k) {', '    list<int>& one = buckets[k];', '    one.push_back(k);', '    return k;', '}'].join('\n'));
    expect(out).toContain('ody::v("one", one)');
  });

  it('does not read a variable inside the lambda that is still working out its value', () => {
    const out = cpp(['int solve(vector<int>& nums, int d) {', '    auto found = find_if(nums.begin(), nums.end(), [&](int c) { return c == d; });', '    return *found;', '}'].join('\n'));
    const inside = /ody::step\([^;]*\); return c == d;/.exec(out)?.[0] ?? '';
    expect(inside).toContain('ody::v("d", d)');
    expect(inside).not.toContain('found');
    expect(out).toMatch(/ody::v\("found", found\)[^;]*\); return \*found;/);
  });

  it('keeps a lambda parameter that shares its name with the variable being declared', () => {
    const out = cpp(['int solve(vector<int>& nums) {', '    int c = count_if(nums.begin(), nums.end(), [&](int c) { return c > 0; });', '    return c;', '}'].join('\n'));
    expect(out).toMatch(/ody::v\("c", c\)[^;]*\); return c > 0;/);
  });

  it('leaves a list of values passed after a call alone', () => {
    const out = cpp(['int solve(vector<int>& nums) {', '    vector<array<int, 2>> memo(nums.size(), {-1, -1});', '    return memo[0][0];', '}'].join('\n'));
    expect(out).toContain('memo(nums.size(), {-1, -1});');
  });
});
