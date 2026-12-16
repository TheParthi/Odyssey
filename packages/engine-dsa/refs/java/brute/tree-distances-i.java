import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int[] ecc = new int[n];
        int[] d = new int[n];
        int[] queue = new int[n];
        for (int src = 0; src < n; src++) {
            Arrays.fill(d, -1);
            d[src] = 0;
            int head = 0, tail = 0;
            queue[tail++] = src;
            int far = 0;
            while (head < tail) {
                int x = queue[head++];
                far = Math.max(far, d[x]);
                for (int y : adj.get(x)) {
                    if (d[y] == -1) {
                        d[y] = d[x] + 1;
                        queue[tail++] = y;
                    }
                }
            }
            ecc[src] = far;
        }
        return ecc;
    }
}
