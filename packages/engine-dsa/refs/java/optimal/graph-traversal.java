import java.util.*;

class Solution {
    private List<List<Integer>> adj;
    private boolean[] done;
    private final List<Integer> dfs = new ArrayList<>();

    private void visit(int u) {
        done[u] = true;
        dfs.add(u);
        for (int v : adj.get(u)) {
            if (!done[v]) visit(v);
        }
    }

    public Result solve(int n, int[][] edges) {
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        boolean[] seen = new boolean[n];
        List<Integer> bfs = new ArrayList<>();
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        queue.add(0);
        seen[0] = true;
        while (!queue.isEmpty()) {
            int u = queue.poll();
            bfs.add(u);
            for (int v : adj.get(u)) {
                if (!seen[v]) {
                    seen[v] = true;
                    queue.add(v);
                }
            }
        }
        done = new boolean[n];
        visit(0);
        return new Result(bfs.stream().mapToInt(Integer::intValue).toArray(),
                dfs.stream().mapToInt(Integer::intValue).toArray());
    }
}
