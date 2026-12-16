import java.util.*;

class Solution {
    private int[][] edges;
    private boolean[] done;
    private List<Integer> dfs = new ArrayList<>();

    private List<Integer> neighbours(int u) {
        List<Integer> out = new ArrayList<>();
        for (int[] e : edges) {
            if (e[0] == u) out.add(e[1]);
            else if (e[1] == u) out.add(e[0]);
        }
        return out;
    }

    private void visit(int u) {
        done[u] = true;
        dfs.add(u);
        for (int v : neighbours(u)) if (!done[v]) visit(v);
    }

    private int[] arr(List<Integer> l) {
        int[] r = new int[l.size()];
        for (int i = 0; i < r.length; i++) r[i] = l.get(i);
        return r;
    }

    public Result solve(int n, int[][] edges) {
        this.edges = edges;
        boolean[] seen = new boolean[n];
        List<Integer> bfs = new ArrayList<>();
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        queue.add(0);
        seen[0] = true;
        while (!queue.isEmpty()) {
            int u = queue.poll();
            bfs.add(u);
            for (int v : neighbours(u)) {
                if (!seen[v]) {
                    seen[v] = true;
                    queue.add(v);
                }
            }
        }
        done = new boolean[n];
        dfs.clear();
        visit(0);
        return new Result(arr(bfs), arr(dfs));
    }
}
