import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int[] stack = new int[nums.length];
        int top = 0;
        for (int i = 1; i < nums.length; i++) {
            while (top > 0 && nums[stack[top - 1]] <= nums[i]) top--;
            stack[top++] = i;
        }
        long score = 0;
        int from = 0;
        for (int t = 0; t < top; t++) {
            score += (long) (stack[t] - from) * nums[stack[t]];
            from = stack[t];
        }
        return (int) score;
    }
}
