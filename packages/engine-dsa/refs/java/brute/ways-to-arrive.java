import java.util.*;

class Solution {
    private List<List<int[]>> adj;
    private boolean[] onPath;
    private long best, ways;
    private int n;

    private void walk(int node, long time) {
        if (node == n - 1) {
            if (time < best) {
                best = time;
                ways = 0;
            }
            if (time == best) ways++;
            return;
        }
        onPath[node] = true;
        for (int[] e : adj.get(node)) if (!onPath[e[0]]) walk(e[0], time + e[1]);
        onPath[node] = false;
    }

    public int solve(int n, int[][] roads) {
        this.n = n;
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] r : roads) {
            adj.get(r[0]).add(new int[] { r[1], r[2] });
            adj.get(r[1]).add(new int[] { r[0], r[2] });
        }
        onPath = new boolean[n];
        best = Long.MAX_VALUE;
        ways = 0;
        walk(0, 0);
        return (int) (ways % 1000000007L);
    }
}
