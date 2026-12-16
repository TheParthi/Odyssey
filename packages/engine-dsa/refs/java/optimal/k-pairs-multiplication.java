import java.util.*;

class Solution {
    public long solve(int[] nums1, int[] nums2, int k) {
        int n = nums1.length, m = nums2.length;
        long NONE = Long.MIN_VALUE;
        long[][] prev = new long[n + 1][m + 1];
        for (int t = 1; t <= k; t++) {
            long[][] cur = new long[n + 1][m + 1];
            for (long[] row : cur) Arrays.fill(row, NONE);
            for (int i = t; i <= n; i++) {
                for (int j = t; j <= m; j++) {
                    long best = prev[i - 1][j - 1] + (long) nums1[i - 1] * nums2[j - 1];
                    if (cur[i - 1][j] != NONE && cur[i - 1][j] > best) best = cur[i - 1][j];
                    if (cur[i][j - 1] != NONE && cur[i][j - 1] > best) best = cur[i][j - 1];
                    cur[i][j] = best;
                }
            }
            prev = cur;
        }
        return prev[n][m];
    }
}
