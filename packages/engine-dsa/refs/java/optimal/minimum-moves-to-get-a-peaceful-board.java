import java.util.*;

class Solution {
    public int solve(int[][] rooks) {
        int n = rooks.length;
        int[] rows = new int[n], cols = new int[n];
        for (int i = 0; i < n; i++) { rows[i] = rooks[i][0]; cols[i] = rooks[i][1]; }
        Arrays.sort(rows);
        Arrays.sort(cols);
        int moves = 0;
        for (int i = 0; i < n; i++) moves += Math.abs(rows[i] - i) + Math.abs(cols[i] - i);
        return moves;
    }
}
