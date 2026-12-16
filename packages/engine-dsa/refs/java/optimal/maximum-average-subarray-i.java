class Solution {
    public double solve(int[] nums, int k) {
        long s = 0;
        for (int i = 0; i < k; i++) s += nums[i];
        long best = s;
        for (int i = k; i < nums.length; i++) {
            s += nums[i] - nums[i - k];
            if (s > best) best = s;
        }
        return (double) best / k;
    }
}
