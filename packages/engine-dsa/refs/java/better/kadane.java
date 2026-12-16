import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long best = Long.MIN_VALUE;
        for (int i = 0; i < nums.length; i++) {
            long sum = 0;
            for (int j = i; j < nums.length; j++) {
                sum += nums[j];
                best = Math.max(best, sum);
            }
        }
        return (int) best;
    }
}
