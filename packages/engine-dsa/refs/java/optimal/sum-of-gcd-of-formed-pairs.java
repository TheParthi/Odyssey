import java.util.*;

class Solution {
    static int gcd(int a, int b) {
        while (b > 0) { int t = a % b; a = b; b = t; }
        return a;
    }

    public int solve(int[] nums) {
        int n = nums.length;
        int[] pg = new int[n];
        int mx = 0;
        for (int i = 0; i < n; i++) {
            mx = Math.max(mx, nums[i]);
            pg[i] = gcd(nums[i], mx);
        }
        Arrays.sort(pg);
        long sum = 0;
        int lo = 0, hi = n - 1;
        while (lo < hi) sum += gcd(pg[lo++], pg[hi--]);
        return (int) sum;
    }
}
