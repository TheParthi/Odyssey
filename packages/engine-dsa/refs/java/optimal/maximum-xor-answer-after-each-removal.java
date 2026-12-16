class Solution {
    public int[] solve(int[] nums, int maximumBit) {
        int mask = (1 << maximumBit) - 1, x = 0, n = nums.length;
        for (int v : nums) x ^= v;
        int[] ans = new int[n];
        for (int q = 0; q < n; q++) { ans[q] = x ^ mask; x ^= nums[n - 1 - q]; }
        return ans;
    }
}
