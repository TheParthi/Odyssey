import java.util.*;

class Solution {
    private int[] nums;
    private int n, target, full;
    private Boolean[] memo;

    public boolean solve(int[] nums, int k) {
        int total = 0;
        for (int x : nums) total += x;
        if (total % k != 0) return false;
        this.nums = nums;
        target = total / k;
        n = nums.length;
        full = (1 << n) - 1;
        memo = new Boolean[1 << n];
        return can(0, 0);
    }

    private boolean can(int mask, int fill) {
        if (mask == full) return true;
        if (memo[mask] != null) return memo[mask];
        boolean ok = false;
        for (int i = 0; i < n; i++) {
            if ((mask & (1 << i)) == 0 && fill + nums[i] <= target) {
                ok = can(mask | (1 << i), (fill + nums[i]) % target);
                if (ok) break;
            }
        }
        memo[mask] = ok;
        return ok;
    }
}
