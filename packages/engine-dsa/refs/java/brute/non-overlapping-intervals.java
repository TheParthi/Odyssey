import java.util.*;

class Solution {
    public int solve(int[][] intervals) {
        int n = intervals.length, bestKeep = 0;
        for (int mask = 1; mask < (1 << n); mask++) {
            List<int[]> kept = new ArrayList<>();
            for (int i = 0; i < n; i++) if (((mask >> i) & 1) == 1) kept.add(intervals[i]);
            kept.sort((a, b) -> Integer.compare(a[0], b[0]));
            boolean ok = true;
            for (int k = 1; k < kept.size(); k++) if (kept.get(k)[0] < kept.get(k - 1)[1]) ok = false;
            if (ok) bestKeep = Math.max(bestKeep, kept.size());
        }
        return n - bestKeep;
    }
}
