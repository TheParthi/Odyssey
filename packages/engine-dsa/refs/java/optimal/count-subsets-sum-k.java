import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        final int MOD = 1000000007;
        int[] ways = new int[k + 1];
        ways[0] = 1;
        for (int x : nums) {
            for (int t = k; t >= x; t--) ways[t] = (ways[t] + ways[t - x]) % MOD;
        }
        return ways[k];
    }
}
