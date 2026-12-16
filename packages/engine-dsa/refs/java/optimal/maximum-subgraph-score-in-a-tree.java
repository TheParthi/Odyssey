import java.util.*;

class Solution {
    List<Integer>[] adj;
    int[] down, ans, good;

    @SuppressWarnings("unchecked")
    public int[] solve(int n, int[][] edges, int[] good) {
        this.good = good;
        adj = new List[n];
        for (int i = 0; i < n; i++) adj[i] = new ArrayList<>();
        for (int[] e : edges) { adj[e[0]].add(e[1]); adj[e[1]].add(e[0]); }
        down = new int[n];
        ans = new int[n];
        below(0, -1);
        reroot(0, -1, 0);
        return ans;
    }

    void below(int x, int from) {
        down[x] = good[x] == 1 ? 1 : -1;
        for (int y : adj[x]) if (y != from) { below(y, x); down[x] += Math.max(0, down[y]); }
    }

    void reroot(int x, int from, int up) {
        ans[x] = down[x] + Math.max(0, up);
        for (int y : adj[x]) if (y != from) reroot(y, x, ans[x] - Math.max(0, down[y]));
    }
}
