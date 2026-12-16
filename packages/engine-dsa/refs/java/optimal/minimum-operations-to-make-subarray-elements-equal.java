import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int[] vals = Arrays.stream(nums).distinct().sorted().toArray();
        int m = vals.length;
        long[] cnt = new long[m + 1], sum = new long[m + 1];
        int top = 1;
        while (top * 2 <= m) top *= 2;
        long total = 0, best = Long.MAX_VALUE;
        for (int r = 0; r < nums.length; r++) {
            add(cnt, sum, vals, m, Arrays.binarySearch(vals, nums[r]) + 1, 1);
            total += nums[r];
            if (r >= k) {
                add(cnt, sum, vals, m, Arrays.binarySearch(vals, nums[r - k]) + 1, -1);
                total -= nums[r - k];
            }
            if (r >= k - 1) {
                long t = (k + 1) >> 1;
                int p = 0;
                for (int step = top; step > 0; step >>= 1) {
                    if (p + step <= m && cnt[p + step] < t) { p += step; t -= cnt[p]; }
                }
                p++;
                long med = vals[p - 1];
                long c = 0, s = 0;
                for (int j = p; j > 0; j -= j & -j) { c += cnt[j]; s += sum[j]; }
                long cost = med * c - s + (total - s) - med * (k - c);
                best = Math.min(best, cost);
            }
        }
        return (int) best;
    }
    private void add(long[] cnt, long[] sum, int[] vals, int m, int p, int c) {
        for (int j = p; j <= m; j += j & -j) { cnt[j] += c; sum[j] += (long) c * vals[p - 1]; }
    }
}
