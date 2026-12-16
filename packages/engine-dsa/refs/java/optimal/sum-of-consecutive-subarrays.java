class Solution {
    public int solve(int[] nums) {
        final long MOD = 1000000007L;
        long uc = 1, us = nums[0], dc = 1, ds = nums[0], total = nums[0] % MOD;
        for (int i = 1; i < nums.length; i++) {
            if (nums[i] - nums[i - 1] == 1) { uc++; us = (us + uc * nums[i]) % MOD; } else { uc = 1; us = nums[i]; }
            if (nums[i] - nums[i - 1] == -1) { dc++; ds = (ds + dc * nums[i]) % MOD; } else { dc = 1; ds = nums[i]; }
            total = ((total + us + ds - nums[i]) % MOD + MOD) % MOD;
        }
        return (int) total;
    }
}
