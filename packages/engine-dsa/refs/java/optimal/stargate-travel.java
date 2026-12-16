import java.util.*;

class Solution {
    public int solve(int n, int[][] stargates, int[][] time) {
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int[] g : stargates) { adj.get(g[0]).add(new int[] { g[1], g[2] }); adj.get(g[1]).add(new int[] { g[0], g[2] }); }
        List<Set<Integer>> blocked = new ArrayList<>();
        for (int[] t : time) { Set<Integer> s = new HashSet<>(); for (int x : t) s.add(x); blocked.add(s); }
        long[] best = new long[n + 1];
        Arrays.fill(best, -1);
        best[1] = 0;
        PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
        heap.add(new long[] { 0, 1 });
        while (!heap.isEmpty()) {
            long[] top = heap.poll();
            long t = top[0];
            int u = (int) top[1];
            if (t > best[u]) continue;
            if (u == n) return (int) t;
            long leave = t;
            while (blocked.get(u - 1).contains((int) leave)) leave++;
            for (int[] e : adj.get(u)) {
                int v = e[0];
                if (best[v] == -1 || leave + e[1] < best[v]) { best[v] = leave + e[1]; heap.add(new long[] { best[v], v }); }
            }
        }
        return -1;
    }
}
