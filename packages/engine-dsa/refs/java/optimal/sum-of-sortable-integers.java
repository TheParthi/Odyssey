import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length, total = 0;
        for (int k = 1; k <= n; k++) {
            if (n % k != 0) continue;
            boolean ok = true;
            int prevMax = 0;
            for (int s = 0; s < n && ok; s += k) {
                int drops = 0, lo = nums[s], hi = nums[s];
                for (int j = 0; j < k; j++) {
                    int a = nums[s + j], b = nums[s + (j + 1) % k];
                    if (a > b) drops++;
                    lo = Math.min(lo, a);
                    hi = Math.max(hi, a);
                }
                if (drops > 1 || lo < prevMax) ok = false;
                prevMax = hi;
            }
            if (ok) total += k;
        }
        return total;
    }
}
