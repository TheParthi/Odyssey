import java.util.*;

class Solution {
    public int solve(int[] nums) {
        final int MOD = 1000000007;
        int count = 0;
        for (int i = 0; i < nums.length; i++) {
            int balance = 0;
            for (int j = i; j < nums.length; j++) {
                balance += nums[j] == 1 ? 1 : -1;
                if (balance > 0) count = (count + 1) % MOD;
            }
        }
        return count;
    }
}
