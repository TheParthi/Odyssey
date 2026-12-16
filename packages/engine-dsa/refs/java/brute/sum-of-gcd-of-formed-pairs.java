import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        int[] pg = new int[n];
        for (int i = 0; i < n; i++) {
            int mx = 0;
            for (int j = 0; j <= i; j++) mx = Math.max(mx, nums[j]);
            pg[i] = gcd(nums[i], mx);
        }
        for (int x = 0; x < n; x++) {
            for (int y = x + 1; y < n; y++) {
                if (pg[y] < pg[x]) {
                    int t = pg[x];
                    pg[x] = pg[y];
                    pg[y] = t;
                }
            }
        }
        int sum = 0;
        for (int p = 0; p < n / 2; p++) sum += gcd(pg[p], pg[n - 1 - p]);
        return sum;
    }

    private int gcd(int a, int b) {
        while (b > 0) {
            int t = a % b;
            a = b;
            b = t;
        }
        return a;
    }
}
