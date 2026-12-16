import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        long best = Long.MAX_VALUE;
        for (int i = 0; i + k <= nums.length; i++) {
            int[] w = Arrays.copyOfRange(nums, i, i + k);
            Arrays.sort(w);
            int med = w[(k - 1) >> 1];
            long cost = 0;
            for (int j = 0; j < k; j++) cost += Math.abs((long) w[j] - med);
            best = Math.min(best, cost);
        }
        return (int) best;
    }
}
