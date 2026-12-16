import java.util.*;

class Solution {
    int rob(TreeNode node) {
        if (node == null) return 0;
        int take = node.val;
        if (node.left != null) take += rob(node.left.left) + rob(node.left.right);
        if (node.right != null) take += rob(node.right.left) + rob(node.right.right);
        int skip = rob(node.left) + rob(node.right);
        return Math.max(take, skip);
    }
    public int solve(TreeNode root) {
        return rob(root);
    }
}
