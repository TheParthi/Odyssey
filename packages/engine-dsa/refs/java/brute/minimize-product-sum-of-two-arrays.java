class Solution {
    int[] a, b; boolean[] used; int n; long best = Long.MAX_VALUE;
    void place(int pos, long sum) {
        if (pos == n) { best = Math.min(best, sum); return; }
        for (int i = 0; i < n; i++) {
            if (used[i]) continue;
            used[i] = true;
            place(pos + 1, sum + (long) a[i] * b[pos]);
            used[i] = false;
        }
    }
    public int solve(int[] nums1, int[] nums2) {
        a = nums1; b = nums2; n = nums1.length; used = new boolean[n];
        place(0, 0);
        return (int) best;
    }
}
