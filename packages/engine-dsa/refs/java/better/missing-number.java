import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        boolean[] seen = new boolean[n + 1];
        for (int x : nums) seen[x] = true;
        int v = 0;
        while (v <= n && seen[v]) v++;
        return v;
    }
}
