import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        long best = 0;
        for (int i = 0; i < nums.length; i++) {
            long g = 0;
            long sum = 0;
            for (int j = i; j < nums.length; j++) {
                g = gcd(g, nums[j]);
                sum += nums[j];
                if (j - i + 1 >= k) best = Math.max(best, sum * g);
            }
        }
        return (int) best;
    }

    private long gcd(long a, long b) {
        while (b != 0) {
            long t = a % b;
            a = b;
            b = t;
        }
        return a;
    }
}
