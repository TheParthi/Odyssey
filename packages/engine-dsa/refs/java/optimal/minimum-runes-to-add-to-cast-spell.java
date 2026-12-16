import java.util.*;

class Solution {
    List<Integer>[] adj;
    boolean[] lit, done;
    List<Integer> order = new ArrayList<>();

    void light(int start) {
        lit[start] = true;
        ArrayDeque<Integer> stack = new ArrayDeque<>();
        stack.push(start);
        while (!stack.isEmpty()) {
            int u = stack.pop();
            for (int v : adj[u]) {
                if (!lit[v]) {
                    lit[v] = true;
                    stack.push(v);
                }
            }
        }
    }

    void finish(int w) {
        done[w] = true;
        for (int y : adj[w]) if (!lit[y] && !done[y]) finish(y);
        order.add(w);
    }

    public int solve(int n, int[] crystals, int[][] runes) {
        adj = new List[n];
        for (int i = 0; i < n; i++) adj[i] = new ArrayList<>();
        for (int[] r : runes) adj[r[0]].add(r[1]);
        lit = new boolean[n];
        done = new boolean[n];
        for (int x : crystals) if (!lit[x]) light(x);
        for (int x = 0; x < n; x++) if (!lit[x] && !done[x]) finish(x);
        int added = 0;
        for (int k = order.size() - 1; k >= 0; k--) {
            int x = order.get(k);
            if (!lit[x]) {
                added++;
                light(x);
            }
        }
        return added;
    }
}
