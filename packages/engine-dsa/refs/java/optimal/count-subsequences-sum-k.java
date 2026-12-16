import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        long[] ways = new long[k + 1];
        ways[0] = 1;
        for (int x : nums)
            for (int s = k; s >= x; s--) ways[s] += ways[s - x];
        return (int) ways[k];
    }
}
