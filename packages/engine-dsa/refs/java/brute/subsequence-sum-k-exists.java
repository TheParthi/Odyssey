import java.util.*;

class Solution {
    public boolean solve(int[] nums, int k) {
        int n = nums.length;
        for (int mask = 1; mask < (1 << n); mask++) {
            long sum = 0;
            for (int i = 0; i < n; i++) if ((mask & (1 << i)) != 0) sum += nums[i];
            if (sum == k) return true;
        }
        return false;
    }
}
