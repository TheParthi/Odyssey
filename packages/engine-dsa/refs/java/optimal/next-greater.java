import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        int[] ans = new int[n];
        Arrays.fill(ans, -1);
        Deque<Integer> st = new ArrayDeque<>();
        for (int i = n - 1; i >= 0; i--) {
            while (!st.isEmpty() && st.peek() <= nums[i]) st.pop();
            if (!st.isEmpty()) ans[i] = st.peek();
            st.push(nums[i]);
        }
        return ans;
    }
}
