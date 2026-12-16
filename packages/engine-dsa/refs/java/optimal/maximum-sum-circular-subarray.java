class Solution {
    public int solve(int[] nums) {
        int total = 0, curMax = 0, bestMax = nums[0], curMin = 0, bestMin = nums[0];
        for (int x : nums) {
            total += x;
            curMax = Math.max(curMax + x, x);
            bestMax = Math.max(bestMax, curMax);
            curMin = Math.min(curMin + x, x);
            bestMin = Math.min(bestMin, curMin);
        }
        if (bestMax < 0) return bestMax;
        return Math.max(bestMax, total - bestMin);
    }
}
