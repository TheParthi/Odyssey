import java.util.*;

class Solution {
    public long solve(int[] nums) {
        long best = Long.MIN_VALUE;
        for (int i = 0; i < nums.length; i++)
            for (int j = i; j < nums.length; j++) {
                long prod = 1;
                for (int k = i; k <= j; k++) prod *= nums[k];
                best = Math.max(best, prod);
            }
        return best;
    }
}
