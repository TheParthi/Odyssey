class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        long[] cost = new long[n];
        for (int i = 1; i < n - 1; i++) cost[i] = Math.max(0L, (long) Math.max(nums[i - 1], nums[i + 1]) + 1 - nums[i]);
        if (n % 2 == 1) {
            long total = 0;
            for (int i = 1; i < n - 1; i += 2) total += cost[i];
            return (int) total;
        }
        long right = 0;
        for (int i = 2; i < n - 1; i += 2) right += cost[i];
        long best = right, left = 0;
        for (int i = 1; i < n - 2; i += 2) {
            left += cost[i];
            right -= cost[i + 1];
            best = Math.min(best, left + right);
        }
        return (int) best;
    }
}
