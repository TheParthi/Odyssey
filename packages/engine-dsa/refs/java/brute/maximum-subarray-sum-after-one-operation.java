import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        long best = Long.MIN_VALUE;
        for (int sq = 0; sq < n; sq++)
            for (int i = 0; i <= sq; i++) {
                long sum = 0;
                for (int j = i; j < n; j++) {
                    sum += j == sq ? (long) nums[j] * nums[j] : nums[j];
                    if (j >= sq) best = Math.max(best, sum);
                }
            }
        return (int) best;
    }
}
