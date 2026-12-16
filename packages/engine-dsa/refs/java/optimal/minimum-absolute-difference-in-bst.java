import java.util.*;

class Solution {
    public int solve(TreeNode root) {
        Deque<TreeNode> stack = new ArrayDeque<>();
        TreeNode node = root;
        Integer prev = null;
        int best = Integer.MAX_VALUE;
        while (node != null || !stack.isEmpty()) {
            while (node != null) {
                stack.push(node);
                node = node.left;
            }
            node = stack.pop();
            if (prev != null) best = Math.min(best, node.val - prev);
            prev = node.val;
            node = node.right;
        }
        return best;
    }
}
