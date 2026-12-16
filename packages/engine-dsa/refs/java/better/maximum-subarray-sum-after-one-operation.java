import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        long[] left = new long[n], right = new long[n];
        for (int i = 1; i < n; i++) left[i] = Math.max(0, left[i - 1] + nums[i - 1]);
        for (int i = n - 2; i >= 0; i--) right[i] = Math.max(0, right[i + 1] + nums[i + 1]);
        long best = Long.MIN_VALUE;
        for (int i = 0; i < n; i++) best = Math.max(best, left[i] + (long) nums[i] * nums[i] + right[i]);
        return (int) best;
    }
}
