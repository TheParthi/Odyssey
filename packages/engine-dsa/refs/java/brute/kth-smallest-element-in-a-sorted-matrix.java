import java.util.*;

class Solution {
    public int solve(int[][] matrix, int k) {
        int total = 0;
        for (int[] row : matrix) total += row.length;
        int[] all = new int[total];
        int p = 0;
        for (int[] row : matrix) for (int x : row) all[p++] = x;
        Arrays.sort(all);
        return all[k - 1];
    }
}
