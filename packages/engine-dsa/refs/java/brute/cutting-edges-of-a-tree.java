import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        if (n % 2 == 1) return -1;
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int cuts = 0;
        for (int[] e : edges) {
            int a = e[0], b = e[1];
            boolean[] seen = new boolean[n];
            seen[a] = true;
            int[] queue = new int[n];
            int tail = 0;
            queue[tail++] = a;
            int size = 1;
            for (int h = 0; h < tail; h++) {
                int x = queue[h];
                for (int y : adj.get(x)) {
                    if ((x == a && y == b) || seen[y]) continue;
                    seen[y] = true;
                    size++;
                    queue[tail++] = y;
                }
            }
            if (size % 2 == 0) cuts++;
        }
        return cuts;
    }
}
