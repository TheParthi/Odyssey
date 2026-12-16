import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) adj.get(e[0]).add(e[1]);
        boolean[][] R = new boolean[n][];
        for (int s = 0; s < n; s++) {
            boolean[] seen = new boolean[n];
            ArrayDeque<Integer> stack = new ArrayDeque<>(adj.get(s));
            while (!stack.isEmpty()) {
                int u = stack.pollLast();
                if (seen[u]) continue;
                seen[u] = true;
                stack.addAll(adj.get(u));
            }
            R[s] = seen;
        }
        List<Integer> out = new ArrayList<>();
        for (int u = 0; u < n; u++) {
            boolean safe = true;
            for (int w = 0; w < n; w++) if (R[u][w] && R[w][w]) safe = false;
            if (safe) out.add(u);
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
