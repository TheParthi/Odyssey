import java.util.*;

class Solution {
    public int solve(int n, int[] crystals, int[][] runes) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] r : runes) adj.get(r[0]).add(r[1]);
        boolean[][] reach = new boolean[n][];
        for (int u = 0; u < n; u++) {
            boolean[] seen = new boolean[n];
            seen[u] = true;
            Deque<Integer> stack = new ArrayDeque<>();
            stack.push(u);
            while (!stack.isEmpty()) {
                int x = stack.pop();
                for (int v : adj.get(x)) if (!seen[v]) { seen[v] = true; stack.push(v); }
            }
            reach[u] = seen;
        }
        boolean[] lit = new boolean[n];
        for (int x : crystals) for (int v = 0; v < n; v++) if (reach[x][v]) lit[v] = true;
        int added = 0;
        for (int u = 0; u < n; u++) {
            if (lit[u]) continue;
            boolean first = true;
            for (int v = 0; v < n; v++)
                if (v != u && reach[v][u] && (!reach[u][v] || v < u)) { first = false; break; }
            if (first) added++;
        }
        return added;
    }
}
