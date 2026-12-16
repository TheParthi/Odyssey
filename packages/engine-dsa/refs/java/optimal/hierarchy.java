import java.util.*;

class Solution {
    public int solve(int[] qualifications, int[][] applications) {
        int n = qualifications.length;
        int[] best = new int[n];
        Arrays.fill(best, -1);
        for (int[] ap : applications) {
            int worker = ap[1], cost = ap[2];
            if (best[worker] == -1 || cost < best[worker]) best[worker] = cost;
        }
        int top = Integer.MIN_VALUE;
        for (int q : qualifications) top = Math.max(top, q);
        int roots = 0;
        long total = 0;
        for (int v = 0; v < n; v++) {
            if (qualifications[v] == top) roots++;
            else if (best[v] == -1) return -1;
            else total += best[v];
        }
        if (roots > 1) return -1;
        return (int) total;
    }
}
