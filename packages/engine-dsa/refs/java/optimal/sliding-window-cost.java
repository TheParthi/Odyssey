import java.util.*;

class Solution {
    static int kth(int[] cnt, int m, int top, int t) {
        int p = 0;
        for (int step = top; step > 0; step >>= 1) {
            if (p + step <= m && cnt[p + step] < t) { p += step; t -= cnt[p]; }
        }
        return p + 1;
    }

    public int[] solve(int[] nums, int k) {
        int[] vals = Arrays.stream(nums).distinct().sorted().toArray();
        int m = vals.length;
        int[] cnt = new int[m + 1];
        int top = 1;
        while (top * 2 <= m) top *= 2;
        long[] sum = new long[m + 1];
        int[] out = new int[Math.max(0, nums.length - k + 1)];
        long total = 0;
        for (int r = 0; r < nums.length; r++) {
            for (int j = Arrays.binarySearch(vals, nums[r]) + 1; j <= m; j += j & -j) { cnt[j]++; sum[j] += nums[r]; }
            total += nums[r];
            if (r >= k) {
                int o = nums[r - k];
                for (int j = Arrays.binarySearch(vals, o) + 1; j <= m; j += j & -j) { cnt[j]--; sum[j] -= o; }
                total -= o;
            }
            if (r >= k - 1) {
                int p = kth(cnt, m, top, (k + 1) >> 1);
                long med = vals[p - 1];
                long lc = 0, ls = 0;
                for (int j = p; j > 0; j -= j & -j) { lc += cnt[j]; ls += sum[j]; }
                out[r - k + 1] = (int) (med * lc - ls + (total - ls) - med * (k - lc));
            }
        }
        return out;
    }
}
