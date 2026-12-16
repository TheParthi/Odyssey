import java.util.*;

class Solution {
    public boolean solve(int[] preorder) {
        Deque<Integer> stack = new ArrayDeque<>();
        long low = Long.MIN_VALUE;
        for (int x : preorder) {
            if (x < low) return false;
            while (!stack.isEmpty() && stack.peek() < x) low = stack.pop();
            stack.push(x);
        }
        return true;
    }
}
