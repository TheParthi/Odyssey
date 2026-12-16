import java.util.*;

class Solution {
    public int solve(int[][] graph) {
        int n = graph.length;
        for (int c = 0; c < n; c++) {
            boolean ok = true;
            for (int o = 0; o < n; o++) {
                if (o == c) continue;
                boolean out = graph[c][o] == 1;
                boolean back = graph[o][c] == 1;
                if (out || !back) {
                    ok = false;
                    break;
                }
            }
            if (ok) return c;
        }
        return -1;
    }
}
