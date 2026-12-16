import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int best = 0;
        for (int s = 0; s < n; s++) {
            int[] dist = new int[n];
            Arrays.fill(dist, -1);
            dist[s] = 0;
            Deque<Integer> queue = new ArrayDeque<>();
            queue.add(s);
            while (!queue.isEmpty()) {
                int x = queue.poll();
                best = Math.max(best, dist[x]);
                for (int y : adj.get(x)) {
                    if (dist[y] == -1) {
                        dist[y] = dist[x] + 1;
                        queue.add(y);
                    }
                }
            }
        }
        return best;
    }
}
