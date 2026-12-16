import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[n];
        for (int[] e : edges) {
            adj.get(e[0]).add(new int[]{e[1], e[2]});
            indeg[e[1]]++;
        }
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        for (int x = 0; x < n; x++) if (indeg[x] == 0) queue.add(x);
        List<Integer> order = new ArrayList<>();
        while (!queue.isEmpty()) {
            int u = queue.poll();
            order.add(u);
            for (int[] e : adj.get(u)) {
                if (--indeg[e[0]] == 0) queue.add(e[0]);
            }
        }
        long INF = Long.MAX_VALUE;
        long[] dist = new long[n];
        Arrays.fill(dist, INF);
        dist[0] = 0;
        for (int u : order) {
            if (dist[u] == INF) continue;
            for (int[] e : adj.get(u)) {
                if (dist[u] + e[1] < dist[e[0]]) dist[e[0]] = dist[u] + e[1];
            }
        }
        int[] out = new int[n];
        for (int i = 0; i < n; i++) out[i] = dist[i] == INF ? -1 : (int) dist[i];
        return out;
    }
}
