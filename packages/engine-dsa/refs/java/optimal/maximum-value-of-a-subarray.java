class Solution {
    public int solve(int[] nums, int k) {
        int n = nums.length, lo = k, hi = k;
        long low = nums[k], best = nums[k];
        while (lo > 0 || hi < n - 1) {
            if (lo == 0) hi++;
            else if (hi == n - 1) lo--;
            else if (nums[lo - 1] >= nums[hi + 1]) lo--;
            else hi++;
            low = Math.min(low, Math.min(nums[lo], nums[hi]));
            best = Math.max(best, low * (hi - lo + 1));
        }
        return (int) best;
    }
}
