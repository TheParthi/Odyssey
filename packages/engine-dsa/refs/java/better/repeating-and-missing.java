import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        int[] seen = new int[n + 1];
        for (int x : nums) seen[x]++;
        int repeating = -1, missing = -1;
        for (int v = 1; v <= n; v++) {
            if (seen[v] == 2) repeating = v;
            else if (seen[v] == 0) missing = v;
        }
        return new int[] { repeating, missing };
    }
}
