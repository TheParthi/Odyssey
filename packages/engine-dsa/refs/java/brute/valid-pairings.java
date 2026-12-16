import java.util.*;

class Solution {
    int[][] comp;
    boolean[] used;
    long count(int i) {
        int n = comp.length;
        if (i == n) return 1;
        long ways = 0;
        for (int j = 0; j < n; j++) {
            if (comp[i][j] == 1 && !used[j]) {
                used[j] = true;
                ways = (ways + count(i + 1)) % 1000000007L;
                used[j] = false;
            }
        }
        return ways;
    }
    public int solve(int[][] comp) {
        this.comp = comp;
        used = new boolean[comp.length];
        return (int) count(0);
    }
}
