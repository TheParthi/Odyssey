import java.util.*;

class Solution {
    public int[] solve(int n, int[][] roads, int[] appleCost, int k) {
        List<int[]>[] adj = new List[n];
        for (int i = 0; i < n; i++) adj[i] = new ArrayList<>();
        for (int[] r : roads) {
            adj[r[0]].add(new int[] { r[1], r[2] });
            adj[r[1]].add(new int[] { r[0], r[2] });
        }
        int[] best = appleCost.clone();
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        for (int i = 0; i < n; i++) pq.add(new int[] { best[i], i });
        while (!pq.isEmpty()) {
            int[] t = pq.poll();
            int d = t[0], u = t[1];
            if (d > best[u]) continue;
            for (int[] e : adj[u]) {
                int nd = d + (k + 1) * e[1];
                if (nd < best[e[0]]) {
                    best[e[0]] = nd;
                    pq.add(new int[] { nd, e[0] });
                }
            }
        }
        return best;
    }
}
