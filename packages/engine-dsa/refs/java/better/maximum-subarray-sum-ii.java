class Solution {
    public long solve(int[] nums, int a, int b) {
        int n = nums.length;
        long[] pre = new long[n + 1];
        for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + nums[i];
        long best = Long.MIN_VALUE;
        for (int j = a; j <= n; j++) {
            for (int s = Math.max(0, j - b); s <= j - a; s++) {
                best = Math.max(best, pre[j] - pre[s]);
            }
        }
        return best;
    }
}
