import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        int[] jumps = new int[n];
        Arrays.fill(jumps, Integer.MAX_VALUE / 2);
        jumps[0] = 0;
        for (int i = 0; i < n; i++)
            for (long j = i + 1; j <= (long) i + nums[i] && j < n; j++)
                jumps[(int) j] = Math.min(jumps[(int) j], jumps[i] + 1);
        return jumps[n - 1];
    }
}
