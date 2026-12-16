import java.util.*;

class Solution {
    public double solve(int[] nums, int k) {
        double best = Double.NEGATIVE_INFINITY;
        for (int i = 0; i < nums.length; i++) {
            long sum = 0;
            for (int j = i; j < nums.length; j++) {
                sum += nums[j];
                int len = j - i + 1;
                if (len >= k && (double) sum / len > best) {
                    best = (double) sum / len;
                }
            }
        }
        return best;
    }
}
