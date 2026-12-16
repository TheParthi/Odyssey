import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) adj.get(e[0]).add(e[1]);
        boolean[][] reach = new boolean[n][];
        for (int s = 0; s < n; s++) {
            boolean[] seen = new boolean[n];
            seen[s] = true;
            ArrayDeque<Integer> stack = new ArrayDeque<>();
            stack.push(s);
            while (!stack.isEmpty()) {
                int u = stack.pop();
                for (int v : adj.get(u)) {
                    if (seen[v]) continue;
                    seen[v] = true;
                    stack.push(v);
                }
            }
            reach[s] = seen;
        }
        boolean[] done = new boolean[n];
        int count = 0;
        for (int u = 0; u < n; u++) {
            if (done[u]) continue;
            count++;
            for (int v = 0; v < n; v++) if (reach[u][v] && reach[v][u]) done[v] = true;
        }
        return count;
    }
}
