import java.util.*;

class Solution {
    private int height = 0;
    public int solve(TreeNode root) {
        dfs(root, 0);
        return height;
    }
    private void dfs(TreeNode node, int depth) {
        height = Math.max(height, depth);
        if (node.left != null && node.left.right != node) dfs(node.left, depth + 1);
        if (node.right != null && node.right.left != node) dfs(node.right, depth + 1);
    }
}
