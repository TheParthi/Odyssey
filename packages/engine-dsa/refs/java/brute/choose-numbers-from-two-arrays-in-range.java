class Solution {
    static final long MOD = 1000000007L;
    int[] a, b; long count = 0;
    void go(int i, long diff) {
        if (i == a.length) return;
        long[] ds = {a[i], -b[i]};
        for (long d : ds) {
            if (diff + d == 0) count = (count + 1) % MOD;
            go(i + 1, diff + d);
        }
    }
    public int solve(int[] nums1, int[] nums2) {
        a = nums1; b = nums2;
        for (int l = 0; l < a.length; l++) go(l, 0);
        return (int) count;
    }
}
