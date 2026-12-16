import java.util.*;

class Solution {
    public int[] solve(int[][] arr) {
        int total = 0;
        for (int[] row : arr) total += row.length;
        int[] all = new int[total];
        int p = 0;
        for (int[] row : arr) for (int v : row) all[p++] = v;
        Arrays.sort(all);
        return all;
    }
}
