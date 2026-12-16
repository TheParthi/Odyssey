import java.util.*;

class Solution {
    public int solve(int n, int[][] connections) {
        int m = connections.length;
        long best = -1;
        for (long mask = 0; mask < (1L << m); mask++) {
            if (Long.bitCount(mask) != n - 1) continue;
            int[] label = new int[n];
            for (int i = 0; i < n; i++) label[i] = i;
            long total = 0;
            int pieces = n;
            for (int e = 0; e < m; e++) {
                if (((mask >> e) & 1) == 1) {
                    int a = connections[e][0], b = connections[e][1];
                    total += connections[e][2];
                    if (label[a] != label[b]) {
                        int old = label[b], nw = label[a];
                        for (int i = 0; i < n; i++) if (label[i] == old) label[i] = nw;
                        pieces--;
                    }
                }
            }
            if (pieces == 1 && (best == -1 || total < best)) best = total;
        }
        return (int) best;
    }
}
