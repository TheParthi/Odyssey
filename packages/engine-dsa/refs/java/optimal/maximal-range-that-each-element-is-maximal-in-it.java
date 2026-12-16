import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        int[] left = new int[n], right = new int[n];
        Arrays.fill(left, -1);
        Arrays.fill(right, n);
        int[] stack = new int[n];
        int top = 0;
        for (int i = 0; i < n; i++) {
            while (top > 0 && nums[stack[top - 1]] < nums[i]) right[stack[--top]] = i;
            if (top > 0) left[i] = stack[top - 1];
            stack[top++] = i;
        }
        int[] ans = new int[n];
        for (int i = 0; i < n; i++) ans[i] = right[i] - left[i] - 1;
        return ans;
    }
}
