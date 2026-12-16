import java.util.*;

class Solution {
    public int solve(int[] nums, int[][] queries) {
        int n = nums.length;
        int[] diff = new int[n + 1];
        for (int[] q : queries) { diff[q[0] - 1]++; diff[q[1]]--; }
        int[] hits = new int[n];
        int running = 0;
        for (int p = 0; p < n; p++) { running += diff[p]; hits[p] = running; }
        Arrays.sort(hits);
        int[] values = nums.clone();
        Arrays.sort(values);
        long total = 0;
        for (int i = 0; i < n; i++) total += (long) values[i] * hits[i];
        return (int) total;
    }
}
