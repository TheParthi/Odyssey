import java.util.*;

class Solution {
    private int parentOf(int[][] children, int x) {
        for (int u = 0; u < children.length; u++) {
            if (children[u][0] == x || children[u][1] == x) return u;
        }
        return -1;
    }

    public String[][] solve(int[][] children) {
        int n = children.length;
        String[][] rows = new String[n][];
        for (int v = 0; v < n; v++) {
            int parent = parentOf(children, v);
            int depth = 0;
            int up = parent;
            while (up != -1) {
                depth++;
                up = parentOf(children, up);
            }
            String type = "LEAF";
            if (parent == -1) type = "ROOT";
            else if (children[v][0] != -1 || children[v][1] != -1) type = "INTERNAL";
            rows[v] = new String[]{String.valueOf(v), String.valueOf(parent), String.valueOf(depth), type};
        }
        return rows;
    }
}
