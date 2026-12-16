import java.util.*;

class Solution {
    public int[] solve(int n, int[][] flights) {
        final long MOD = 1000000007L;
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int[] f : flights) adj.get(f[0]).add(new int[] { f[1], f[2] });
        long[] dist = new long[n + 1];
        Arrays.fill(dist, Long.MAX_VALUE);
        long[] ways = new long[n + 1];
        int[] fewest = new int[n + 1], most = new int[n + 1];
        dist[1] = 0;
        ways[1] = 1;
        PriorityQueue<long[]> heap = new PriorityQueue<>((p, q) -> Long.compare(p[0], q[0]));
        heap.add(new long[] { 0, 1 });
        while (!heap.isEmpty()) {
            long[] top = heap.poll();
            long d = top[0];
            int u = (int) top[1];
            if (d > dist[u]) continue;
            for (int[] e : adj.get(u)) {
                int v = e[0];
                long nd = d + e[1];
                if (nd < dist[v]) {
                    dist[v] = nd; ways[v] = ways[u]; fewest[v] = fewest[u] + 1; most[v] = most[u] + 1;
                    heap.add(new long[] { nd, v });
                } else if (nd == dist[v]) {
                    ways[v] = (ways[v] + ways[u]) % MOD;
                    fewest[v] = Math.min(fewest[v], fewest[u] + 1);
                    most[v] = Math.max(most[v], most[u] + 1);
                }
            }
        }
        return new int[] { (int) dist[n], (int) ways[n], fewest[n], most[n] };
    }
}
