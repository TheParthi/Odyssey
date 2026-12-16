import java.util.*;

class Solution {
    private int[] parent;

    private int find(int c) {
        while (parent[c] != c) { parent[c] = parent[parent[c]]; c = parent[c]; }
        return c;
    }

    public long solve(int n, int[][] roads) {
        int[][] order = roads.clone();
        Arrays.sort(order, (p, q) -> Integer.compare(p[2], q[2]));
        parent = new int[n + 1];
        for (int c = 0; c <= n; c++) parent[c] = c;
        long total = 0;
        int joined = 0;
        for (int[] r : order) {
            int ra = find(r[0]), rb = find(r[1]);
            if (ra != rb) { parent[ra] = rb; total += r[2]; joined++; }
        }
        if (joined != n - 1) return -1;
        return total;
    }
}
