import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long best = Long.MIN_VALUE;
        for (int i = 0; i < nums.length; i++)
            for (int j = i; j < nums.length; j++) {
                long sum = 0;
                for (int k = i; k <= j; k++) sum += nums[k];
                best = Math.max(best, sum);
            }
        return (int) best;
    }
}
