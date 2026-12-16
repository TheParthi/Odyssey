import java.util.*;

class Solution {
    public String[][] solve(int[][] children) {
        int n = children.length;
        int[] parent = new int[n];
        Arrays.fill(parent, -1);
        for (int u = 0; u < n; u++) for (int c : children[u]) if (c != -1) parent[c] = u;
        int root = -1;
        for (int v = 0; v < n; v++) if (parent[v] == -1) { root = v; break; }
        int[] depth = new int[n];
        ArrayDeque<Integer> q = new ArrayDeque<>();
        if (root != -1) q.add(root);
        while (!q.isEmpty()) {
            int u = q.poll();
            for (int c : children[u]) if (c != -1) { depth[c] = depth[u] + 1; q.add(c); }
        }
        String[][] rows = new String[n][];
        for (int v = 0; v < n; v++) {
            String type = "LEAF";
            if (v == root) type = "ROOT";
            else if (children[v][0] != -1 || children[v][1] != -1) type = "INTERNAL";
            rows[v] = new String[] { String.valueOf(v), String.valueOf(parent[v]), String.valueOf(depth[v]), type };
        }
        return rows;
    }
}
