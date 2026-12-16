import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long best = Long.MIN_VALUE;
        for (int i = 0; i < nums.length; i++) {
            for (int j = i + 1; j < nums.length; j++) {
                for (int k = j + 1; k < nums.length; k++) {
                    long p = (long) nums[i] * nums[j] * nums[k];
                    if (p > best) best = p;
                }
            }
        }
        return (int) best;
    }
}
