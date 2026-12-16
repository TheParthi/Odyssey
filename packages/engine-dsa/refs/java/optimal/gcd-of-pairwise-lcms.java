import java.util.*;

class Solution {
    private long gcd(long a, long b) { while (b > 0) { long t = a % b; a = b; b = t; } return a; }

    public int solve(int[] nums) {
        int n = nums.length;
        long[] suf = new long[n + 1];
        for (int i = n - 1; i >= 0; i--) suf[i] = gcd(nums[i], suf[i + 1]);
        long ans = 0;
        for (int i = 0; i < n - 1; i++) {
            long a = gcd(nums[i], suf[i + 1]);
            long lcm = (nums[i] / a) * suf[i + 1];
            ans = gcd(ans, lcm);
        }
        return (int) ans;
    }
}
