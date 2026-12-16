import java.util.*;

class Solution {
    private int p, q;

    private TreeNode lca(TreeNode node) {
        if (node == null || node.val == p || node.val == q) return node;
        TreeNode left = lca(node.left);
        TreeNode right = lca(node.right);
        if (left != null && right != null) return node;
        return left != null ? left : right;
    }

    public int solve(TreeNode tree, int p, int q) {
        this.p = p;
        this.q = q;
        return lca(tree).val;
    }
}
