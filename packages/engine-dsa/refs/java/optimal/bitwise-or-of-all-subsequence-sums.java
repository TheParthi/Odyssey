import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long[] cnt = new long[80];
        int top = 0;
        for (int x : nums) {
            long v = x;
            int b = 0;
            while (v > 0) { cnt[b] += v % 2; v /= 2; b++; }
            top = Math.max(top, b);
        }
        long ans = 0;
        for (int b = 0; b < 79 && (b < top || cnt[b] > 0); b++) {
            if (cnt[b] > 0) ans += 1L << b;
            if (cnt[b] > 1) cnt[b + 1] += cnt[b] / 2;
        }
        return (int) ans;
    }
}
