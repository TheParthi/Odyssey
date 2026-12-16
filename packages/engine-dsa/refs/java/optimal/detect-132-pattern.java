import java.util.*;

class Solution {
    public boolean solve(int[] nums) {
        Deque<Integer> stack = new ArrayDeque<>();
        Integer third = null;
        for (int i = nums.length - 1; i >= 0; i--) {
            if (third != null && nums[i] < third) return true;
            while (!stack.isEmpty() && stack.peek() < nums[i]) third = stack.pop();
            stack.push(nums[i]);
        }
        return false;
    }
}
