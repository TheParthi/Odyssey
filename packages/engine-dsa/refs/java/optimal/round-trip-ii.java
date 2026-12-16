import java.util.*;

class Solution {
    private List<List<Integer>> adj = new ArrayList<>();
    private int[] tin, low, comp;
    private Deque<Integer> stack = new ArrayDeque<>();
    private int timer = 0;

    private void dfs(int u) {
        tin[u] = low[u] = ++timer;
        stack.push(u);
        for (int v : adj.get(u)) {
            if (tin[v] == 0) { dfs(v); low[u] = Math.min(low[u], low[v]); }
            else if (comp[v] == 0) low[u] = Math.min(low[u], tin[v]);
        }
        if (low[u] == tin[u]) {
            int x = 0;
            while (x != u) { x = stack.pop(); comp[x] = u; }
        }
    }

    public int[] solve(int n, int[][] flights) {
        List<List<Integer>> back = new ArrayList<>();
        for (int i = 0; i <= n; i++) { adj.add(new ArrayList<>()); back.add(new ArrayList<>()); }
        for (int[] f : flights) { adj.get(f[0]).add(f[1]); back.get(f[1]).add(f[0]); }
        tin = new int[n + 1]; low = new int[n + 1]; comp = new int[n + 1];
        for (int s = 1; s <= n; s++) if (tin[s] == 0) dfs(s);
        int e = -1;
        for (int i = 0; i < flights.length; i++) if (comp[flights[i][0]] == comp[flights[i][1]]) { e = i; break; }
        if (e == -1) return new int[0];
        int a = flights[e][0], b = flights[e][1];
        int[] dist = new int[n + 1];
        Arrays.fill(dist, -1);
        dist[a] = 0;
        List<Integer> queue = new ArrayList<>();
        queue.add(a);
        for (int q = 0; q < queue.size(); q++) {
            int x = queue.get(q);
            for (int w : back.get(x)) if (dist[w] == -1) { dist[w] = dist[x] + 1; queue.add(w); }
        }
        List<Integer> trip = new ArrayList<>(List.of(a, b));
        int cur = b;
        while (cur != a) {
            int nxt = Integer.MAX_VALUE;
            for (int w : adj.get(cur)) if (dist[w] == dist[cur] - 1 && w < nxt) nxt = w;
            cur = nxt;
            trip.add(cur);
        }
        int[] out = new int[trip.size()];
        for (int i = 0; i < out.length; i++) out[i] = trip.get(i);
        return out;
    }
}
