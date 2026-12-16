import java.util.*;

class Solution {
    public int solve(int n, int[][] edges, int[] nums) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int[] parent = new int[n];
        Arrays.fill(parent, -1);
        int[] queue = new int[n];
        int tail = 0;
        queue[tail++] = 0;
        for (int h = 0; h < tail; h++) {
            int x = queue[h];
            for (int y : adj.get(x)) {
                if (y != parent[x]) {
                    parent[y] = x;
                    queue[tail++] = y;
                }
            }
        }
        int total = 0;
        for (int v = 1; v < n; v++) {
            for (int a = parent[v]; a != -1; a = parent[a]) {
                long p = (long) nums[v] * nums[a];
                long r = Math.round(Math.sqrt((double) p));
                if (r * r == p) total++;
            }
        }
        return total;
    }
}
