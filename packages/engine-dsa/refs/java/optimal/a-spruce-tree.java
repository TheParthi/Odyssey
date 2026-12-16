import java.util.*;

class Solution {
    public String solve(int n, int[] p) {
        int[] kids = new int[n + 1], leafKids = new int[n + 1];
        for (int c = 2; c <= n; c++) kids[p[c - 2]]++;
        for (int c = 2; c <= n; c++) if (kids[c] == 0) leafKids[p[c - 2]]++;
        for (int v = 1; v <= n; v++) if (kids[v] > 0 && leafKids[v] < 3) return "No";
        return "Yes";
    }
}
