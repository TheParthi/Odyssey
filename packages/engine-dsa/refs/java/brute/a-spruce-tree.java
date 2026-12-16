import java.util.*;

class Solution {
    public String solve(int n, int[] p) {
        for (int v = 1; v <= n; v++) {
            int kids = 0, leafKids = 0;
            for (int c = 2; c <= n; c++) {
                if (p[c - 2] != v) continue;
                kids++;
                boolean isLeaf = true;
                for (int d = 2; d <= n; d++) {
                    if (p[d - 2] == c) isLeaf = false;
                }
                if (isLeaf) leafKids++;
            }
            if (kids > 0 && leafKids < 3) return "No";
        }
        return "Yes";
    }
}
