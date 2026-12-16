class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        long[] best = new long[n];
        for (int j = 1; j < n; j++)
            for (int i = 0; i < j; i++) {
                long cand = best[i] + (long) (j - i) * nums[j];
                if (cand > best[j]) best[j] = cand;
            }
        return (int) best[n - 1];
    }
}
