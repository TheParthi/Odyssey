class Solution {
    public int solve(int[] nums) {
        int ops = 0, start = 0;
        for (int i = 2; i < nums.length; i++) {
            long sum = (long) nums[i] + nums[i - 1];
            int j;
            for (j = i - 2; j >= start; j--) { sum += nums[j]; if (sum <= 0) break; }
            if (j >= start) { ops++; start = i + 1; }
        }
        return ops;
    }
}
