class Solution {
    public int solve(int[] nums, int k) {
        int n = nums.length;
        long best = -1;
        for (int mask = 0; mask < (1 << n); mask++) {
            int count = 0; long sum = 0;
            for (int j = 0; j < n; j++) if (((mask >> j) & 1) != 0) { count++; sum += nums[j]; }
            if (count == k && sum % 2 == 0 && sum > best) best = sum;
        }
        return (int) best;
    }
}
