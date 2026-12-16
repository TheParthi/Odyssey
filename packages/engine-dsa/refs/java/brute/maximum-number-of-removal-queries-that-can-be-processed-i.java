class Solution {
    int[] a, q;
    int go(int lo, int hi, int k) {
        if (k == q.length || lo > hi) return k;
        int left = go(lo + 1, hi, a[lo] >= q[k] ? k + 1 : k);
        int right = go(lo, hi - 1, a[hi] >= q[k] ? k + 1 : k);
        return Math.max(left, right);
    }
    public int solve(int[] nums, int[] queries) { a = nums; q = queries; return go(0, nums.length - 1, 0); }
}
