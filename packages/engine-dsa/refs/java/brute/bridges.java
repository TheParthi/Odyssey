import java.util.*;

class Solution {
    public int[][] solve(int n, int[][] edges) {
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int i = 0; i < edges.length; i++) {
            adj.get(edges[i][0]).add(new int[] { edges[i][1], i });
            adj.get(edges[i][1]).add(new int[] { edges[i][0], i });
        }
        List<int[]> bridges = new ArrayList<>();
        for (int k = 0; k < edges.length; k++) {
            int a = edges[k][0], b = edges[k][1];
            boolean[] seen = new boolean[n];
            seen[a] = true;
            ArrayDeque<Integer> stack = new ArrayDeque<>();
            stack.push(a);
            while (!stack.isEmpty()) {
                int u = stack.pop();
                for (int[] e : adj.get(u)) {
                    if (e[1] == k || seen[e[0]]) continue;
                    seen[e[0]] = true;
                    stack.push(e[0]);
                }
            }
            if (!seen[b]) bridges.add(a < b ? new int[] { a, b } : new int[] { b, a });
        }
        bridges.sort((x, y) -> x[0] != y[0] ? Integer.compare(x[0], y[0]) : Integer.compare(x[1], y[1]));
        return bridges.toArray(new int[0][]);
    }
}
