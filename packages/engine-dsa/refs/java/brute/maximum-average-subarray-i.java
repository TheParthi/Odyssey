import java.util.*;

class Solution {
    public double solve(int[] nums, int k) {
        long best = Long.MIN_VALUE;
        for (int i = 0; i + k <= nums.length; i++) {
            long sum = 0;
            for (int j = i; j < i + k; j++) sum += nums[j];
            if (sum > best) best = sum;
        }
        return (double) best / k;
    }
}
