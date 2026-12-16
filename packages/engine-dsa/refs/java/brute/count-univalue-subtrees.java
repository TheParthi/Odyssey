import java.util.*;

class Solution {
    private boolean same(TreeNode node, int v) {
        if (node == null) return true;
        return node.val == v && same(node.left, v) && same(node.right, v);
    }

    public int solve(TreeNode root) {
        int count = 0;
        Deque<TreeNode> stack = new ArrayDeque<>();
        if (root != null) stack.push(root);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            if (same(node, node.val)) count++;
            if (node.left != null) stack.push(node.left);
            if (node.right != null) stack.push(node.right);
        }
        return count;
    }
}
