import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        int m = edges.length;
        long best = Long.MAX_VALUE;
        for (long mask = 0; mask < (1L << m); mask++) {
            if (Long.bitCount(mask) != n - 1) continue;
            int[] label = new int[n];
            for (int i = 0; i < n; i++) label[i] = i;
            long weight = 0;
            for (int i = 0; i < m; i++) {
                if (((mask >> i) & 1) == 0) continue;
                int lu = label[edges[i][0]], lv = label[edges[i][1]];
                if (lu == lv) { weight = Long.MAX_VALUE; break; }
                for (int x = 0; x < n; x++) if (label[x] == lv) label[x] = lu;
                weight += edges[i][2];
            }
            if (weight < best) best = weight;
        }
        return (int) best;
    }
}
