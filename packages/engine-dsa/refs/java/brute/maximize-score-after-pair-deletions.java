class Solution {
    int[] a;
    long best(int lo, int hi) {
        if (hi - lo + 1 <= 2) return 0;
        long x = (long) a[lo] + a[lo + 1] + best(lo + 2, hi);
        long y = (long) a[hi - 1] + a[hi] + best(lo, hi - 2);
        long z = (long) a[lo] + a[hi] + best(lo + 1, hi - 1);
        return Math.max(x, Math.max(y, z));
    }
    public int solve(int[] nums) { a = nums; return (int) best(0, nums.length - 1); }
}
