import java.util.*;

class Solution {
    private int n;
    private boolean[] used;
    private int[] perm;
    private List<int[]> result = new ArrayList<>();

    public int[][] solve(int n) {
        this.n = n;
        used = new boolean[n + 1];
        perm = new int[n];
        build(0);
        return result.toArray(new int[0][]);
    }

    private void build(int len) {
        if (len == n) { result.add(perm.clone()); return; }
        for (int v = 1; v <= n; v++) {
            if (!used[v] && (len == 0 || (v + perm[len - 1]) % 2 == 1)) {
                used[v] = true;
                perm[len] = v;
                build(len + 1);
                used[v] = false;
            }
        }
    }
}
