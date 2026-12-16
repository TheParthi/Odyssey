import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        int total = 0;
        for (int k = 1; k <= n; k++) {
            if (n % k != 0) continue;
            int prev = 0;
            boolean ok = true;
            for (int s = 0; s < n && ok; s += k) {
                boolean fits = false;
                for (int r = 0; r < k && !fits; r++) {
                    int[] block = new int[k];
                    for (int t = 0; t < k; t++) block[t] = nums[s + (r + t) % k];
                    boolean up = true;
                    for (int t = 1; t < k; t++) {
                        if (block[t - 1] > block[t]) up = false;
                    }
                    if (up && block[0] >= prev) fits = true;
                }
                ok = fits;
                int mx = nums[s];
                for (int t = 1; t < k; t++) mx = Math.max(mx, nums[s + t]);
                prev = mx;
            }
            if (ok) total += k;
        }
        return total;
    }
}
