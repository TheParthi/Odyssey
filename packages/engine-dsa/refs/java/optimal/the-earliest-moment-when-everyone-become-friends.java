import java.util.*;

class Solution {
    private int[] parent;
    private int find(int x) {
        while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
        return x;
    }
    public int solve(int n, int[][] logs) {
        int[][] order = logs.clone();
        Arrays.sort(order, (p, q) -> Integer.compare(p[0], q[0]));
        parent = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;
        int groups = n;
        for (int[] l : order) {
            int ra = find(l[1]), rb = find(l[2]);
            if (ra != rb) { parent[ra] = rb; groups--; }
            if (groups == 1) return l[0];
        }
        return -1;
    }
}
