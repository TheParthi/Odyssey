class Solution {
    public int solve(int[] nums) {
        final long MOD = 1000000007L;
        long total = 0;
        int n = nums.length;
        for (int i = 0; i < n; i++) {
            long sum = nums[i];
            total = (total + sum) % MOD;
            int step = 0;
            for (int j = i + 1; j < n; j++) {
                if (step == 0) step = nums[j] - nums[j - 1];
                if (nums[j] - nums[j - 1] != step || (step != 1 && step != -1)) break;
                sum += nums[j];
                total = (total + sum) % MOD;
            }
        }
        return (int) total;
    }
}
