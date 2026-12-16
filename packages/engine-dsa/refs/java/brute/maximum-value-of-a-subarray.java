class Solution {
    public int solve(int[] nums, int k) {
        long best = 0;
        for (int i = 0; i <= k; i++)
            for (int j = k; j < nums.length; j++) {
                long low = nums[i];
                for (int t = i + 1; t <= j; t++) if (nums[t] < low) low = nums[t];
                best = Math.max(best, low * (j - i + 1));
            }
        return (int) best;
    }
}
