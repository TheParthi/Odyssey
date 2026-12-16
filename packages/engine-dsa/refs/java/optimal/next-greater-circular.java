import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        int[] ans = new int[n];
        Arrays.fill(ans, -1);
        Deque<Integer> stack = new ArrayDeque<>();
        for (int i = 2 * n - 1; i >= 0; i--) {
            int x = nums[i % n];
            while (!stack.isEmpty() && stack.peek() <= x) stack.pop();
            if (i < n && !stack.isEmpty()) ans[i] = stack.peek();
            stack.push(x);
        }
        return ans;
    }
}
