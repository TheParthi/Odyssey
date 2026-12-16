class Solution {
    int[] a, b;
    int nxt(int x, int bit) { return (x + 1) % 2 == bit ? x + 1 : x + 2; }
    int go(int i, int j, int last) {
        if (i == a.length && j == b.length) return last;
        int best = 1000000;
        if (i < a.length) best = Math.min(best, go(i + 1, j, nxt(last, a[i])));
        if (j < b.length) best = Math.min(best, go(i, j + 1, nxt(last, b[j])));
        return best;
    }
    public int solve(int[] nums1, int[] nums2) { a = nums1; b = nums2; return go(0, 0, 0); }
}
