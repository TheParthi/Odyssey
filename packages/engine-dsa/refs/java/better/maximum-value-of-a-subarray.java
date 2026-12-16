class Solution {
    public int solve(int[] nums, int k) {
        long best = 0, leftMin = nums[k];
        for (int i = k; i >= 0; i--) {
            leftMin = Math.min(leftMin, nums[i]);
            long low = leftMin;
            for (int j = k; j < nums.length; j++) { low = Math.min(low, nums[j]); best = Math.max(best, low * (j - i + 1)); }
        }
        return (int) best;
    }
}
