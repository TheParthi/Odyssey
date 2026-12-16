import java.util.*;

class Solution {
    public int solve(int n, int k, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int total = 0;
        for (int src = 0; src < n; src++) {
            int[] d = new int[n];
            Arrays.fill(d, -1);
            d[src] = 0;
            int[] queue = new int[n];
            int tail = 0;
            queue[tail++] = src;
            for (int h = 0; h < tail; h++) {
                int x = queue[h];
                if (d[x] == k) total++;
                for (int y : adj.get(x)) {
                    if (d[y] == -1) {
                        d[y] = d[x] + 1;
                        queue[tail++] = y;
                    }
                }
            }
        }
        return total / 2;
    }
}
