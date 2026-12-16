import java.util.*;

class Solution {
    public int solve(int n, int[][] edges, int s, int[] marked) {
        List<int[]>[] adj = new List[n];
        for (int i = 0; i < n; i++) adj[i] = new ArrayList<>();
        for (int[] e : edges) adj[e[0]].add(new int[] { e[1], e[2] });
        boolean[] isMarked = new boolean[n];
        for (int v : marked) isMarked[v] = true;
        long[] dist = new long[n];
        Arrays.fill(dist, Long.MAX_VALUE);
        dist[s] = 0;
        PriorityQueue<long[]> pq = new PriorityQueue<>((a, b) -> Long.compare(a[0], b[0]));
        pq.add(new long[] { 0, s });
        while (!pq.isEmpty()) {
            long[] t = pq.poll();
            int u = (int) t[1];
            if (t[0] > dist[u]) continue;
            if (isMarked[u]) return (int) t[0];
            for (int[] e : adj[u]) {
                if (t[0] + e[1] < dist[e[0]]) {
                    dist[e[0]] = t[0] + e[1];
                    pq.add(new long[] { dist[e[0]], e[0] });
                }
            }
        }
        return -1;
    }
}
