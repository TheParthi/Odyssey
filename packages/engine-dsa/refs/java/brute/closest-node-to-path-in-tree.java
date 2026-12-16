import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges, int[][] queries) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[] answer = new int[queries.length];
        for (int t = 0; t < queries.length; t++) {
            int start = queries[t][0], end = queries[t][1], node = queries[t][2];
            int[] par = new int[n];
            Arrays.fill(par, -2);
            par[start] = -1;
            ArrayDeque<Integer> queue = new ArrayDeque<>();
            queue.add(start);
            while (!queue.isEmpty()) {
                int x = queue.poll();
                for (int y : adj.get(x)) if (par[y] == -2) { par[y] = x; queue.add(y); }
            }
            List<Integer> path = new ArrayList<>();
            path.add(end);
            while (path.get(path.size() - 1) != start) path.add(par[path.get(path.size() - 1)]);
            int[] dist = new int[n];
            Arrays.fill(dist, -1);
            dist[node] = 0;
            queue.add(node);
            while (!queue.isEmpty()) {
                int x = queue.poll();
                for (int y : adj.get(x)) if (dist[y] == -1) { dist[y] = dist[x] + 1; queue.add(y); }
            }
            int best = path.get(0);
            for (int p : path) if (dist[p] < dist[best]) best = p;
            answer[t] = best;
        }
        return answer;
    }
}
