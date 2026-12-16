import java.util.*;

class Solution {
    public int[] solve(int n, int[][] flights) {
        List<List<Integer>> back = new ArrayList<>();
        for (int i = 0; i <= n; i++) back.add(new ArrayList<>());
        for (int[] f : flights) back.get(f[1]).add(f[0]);
        for (int[] e : flights) {
            int a = e[0], b = e[1];
            int[] dist = new int[n + 1];
            Arrays.fill(dist, -1);
            dist[a] = 0;
            List<Integer> queue = new ArrayList<>();
            queue.add(a);
            for (int q = 0; q < queue.size(); q++) {
                int x = queue.get(q);
                for (int w : back.get(x)) if (dist[w] == -1) { dist[w] = dist[x] + 1; queue.add(w); }
            }
            if (dist[b] != -1) {
                List<Integer> trip = new ArrayList<>(List.of(a, b));
                int cur = b;
                while (cur != a) {
                    int nxt = Integer.MAX_VALUE;
                    for (int[] f : flights) if (f[0] == cur && dist[f[1]] == dist[cur] - 1 && f[1] < nxt) nxt = f[1];
                    cur = nxt;
                    trip.add(cur);
                }
                int[] out = new int[trip.size()];
                for (int i = 0; i < out.length; i++) out[i] = trip.get(i);
                return out;
            }
        }
        return new int[0];
    }
}
