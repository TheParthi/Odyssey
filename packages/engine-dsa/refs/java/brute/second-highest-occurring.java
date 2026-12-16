import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        int[] counts = new int[n];
        for (int i = 0; i < n; i++)
            for (int y : nums) if (y == nums[i]) counts[i]++;
        int top = Integer.MIN_VALUE;
        for (int c : counts) top = Math.max(top, c);
        int second = Integer.MIN_VALUE;
        boolean any = false;
        for (int c : counts) if (c < top) { any = true; second = Math.max(second, c); }
        if (!any) return -1;
        long answer = Long.MAX_VALUE;
        for (int i = 0; i < n; i++) if (counts[i] == second && nums[i] < answer) answer = nums[i];
        return (int) answer;
    }
}
