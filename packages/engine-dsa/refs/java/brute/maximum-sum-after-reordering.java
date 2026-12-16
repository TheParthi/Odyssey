import java.util.*;

class Solution {
    public int solve(int[] nums, int[][] queries) {
        int[] count = new int[nums.length];
        for (int[] q : queries) {
            for (int p = q[0] - 1; p < q[1]; p++) count[p]++;
        }
        int[] values = nums.clone();
        Arrays.sort(values);
        Arrays.sort(count);
        int total = 0;
        for (int i = 0; i < values.length; i++) total += values[i] * count[i];
        return total;
    }
}
