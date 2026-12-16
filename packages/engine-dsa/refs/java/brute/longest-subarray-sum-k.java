import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int best = 0;
        for (int i = 0; i < nums.length; i++)
            for (int j = i; j < nums.length; j++) {
                long sum = 0;
                for (int x = i; x <= j; x++) sum += nums[x];
                if (sum == k) best = Math.max(best, j - i + 1);
            }
        return best;
    }
}
