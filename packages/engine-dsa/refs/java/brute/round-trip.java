import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        for (int e = 0; e < edges.length; e++) {
            int a = edges[e][0], b = edges[e][1];
            List<List<Integer>> adj = new ArrayList<>();
            for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
            for (int k = 0; k < edges.length; k++) if (k != e) { adj.get(edges[k][0]).add(edges[k][1]); adj.get(edges[k][1]).add(edges[k][0]); }
            int[] dist = new int[n + 1];
            Arrays.fill(dist, -1);
            dist[a] = 0;
            List<Integer> queue = new ArrayList<>();
            queue.add(a);
            for (int q = 0; q < queue.size(); q++)
                for (int w : adj.get(queue.get(q))) if (dist[w] == -1) { dist[w] = dist[queue.get(q)] + 1; queue.add(w); }
            if (dist[b] != -1) {
                List<Integer> trip = new ArrayList<>();
                trip.add(a); trip.add(b);
                int cur = b;
                while (cur != a) {
                    int nx = Integer.MAX_VALUE;
                    for (int w : adj.get(cur)) if (dist[w] == dist[cur] - 1) nx = Math.min(nx, w);
                    cur = nx;
                    trip.add(cur);
                }
                return trip.stream().mapToInt(Integer::intValue).toArray();
            }
        }
        return new int[0];
    }
}
