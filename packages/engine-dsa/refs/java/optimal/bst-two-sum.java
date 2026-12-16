import java.util.*;

class Solution {
    private void pushSide(Deque<TreeNode> stack, TreeNode node, boolean left) {
        while (node != null) {
            stack.push(node);
            node = left ? node.left : node.right;
        }
    }

    private TreeNode step(Deque<TreeNode> stack, boolean left) {
        TreeNode node = stack.pop();
        pushSide(stack, left ? node.right : node.left, left);
        return node;
    }

    public boolean solve(TreeNode tree, int k) {
        Deque<TreeNode> low = new ArrayDeque<>(), high = new ArrayDeque<>();
        pushSide(low, tree, true);
        pushSide(high, tree, false);
        TreeNode a = step(low, true);
        TreeNode b = step(high, false);
        while (a.val < b.val) {
            long sum = (long) a.val + b.val;
            if (sum == k) return true;
            if (sum < k) a = step(low, true);
            else b = step(high, false);
        }
        return false;
    }
}
