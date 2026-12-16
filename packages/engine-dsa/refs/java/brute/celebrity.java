import java.util.*;

class Solution {
    public int solve(int[][] M) {
        int n = M.length;
        int[] knownBy = new int[n], knows = new int[n];
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                if (M[i][j] == 1) { knows[i]++; knownBy[j]++; }
        for (int p = 0; p < n; p++) if (knownBy[p] == n - 1 && knows[p] == 0) return p;
        return -1;
    }
}
