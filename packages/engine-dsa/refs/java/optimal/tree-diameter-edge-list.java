import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[] dist = new int[n];
        int p = far(0, adj, dist);
        int q = far(p, adj, dist);
        return dist[q];
    }

    private static int far(int start, List<List<Integer>> adj, int[] dist) {
        Arrays.fill(dist, -1);
        dist[start] = 0;
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        queue.add(start);
        int end = start;
        while (!queue.isEmpty()) {
            int x = queue.poll();
            if (dist[x] > dist[end]) end = x;
            for (int y : adj.get(x)) if (dist[y] == -1) { dist[y] = dist[x] + 1; queue.add(y); }
        }
        return end;
    }
}
