import java.util.*;
class Solution {
    public int[] solve(int n, Edge[] edges, int[] destroy) {
        List<List<long[]>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (Edge e : edges) {
            adj.get(e.u).add(new long[]{e.v, e.w});
            adj.get(e.v).add(new long[]{e.u, e.w});
        }
        long[] dist = new long[n];
        Arrays.fill(dist, Long.MAX_VALUE);
        dist[0] = 0;
        PriorityQueue<long[]> pq = new PriorityQueue<>((p, q) -> Long.compare(p[0], q[0]));
        pq.add(new long[]{0, 0});
        while (!pq.isEmpty()) {
            long[] top = pq.poll();
            long d = top[0];
            int x = (int) top[1];
            if (d > dist[x]) continue;
            for (long[] yw : adj.get(x)) {
                int y = (int) yw[0];
                long t = d + yw[1];
                if (t < dist[y] && t < destroy[y]) {
                    dist[y] = t;
                    pq.add(new long[]{t, y});
                }
            }
        }
        int[] out = new int[n];
        for (int i = 0; i < n; i++) out[i] = dist[i] < Long.MAX_VALUE ? 1 : 0;
        return out;
    }
}
