import java.util.*;

class Solution {
    private int count = 0;
    private long total(TreeNode node) {
        if (node == null) return 0;
        return node.val + total(node.left) + total(node.right);
    }
    private void visit(TreeNode node) {
        if (node == null) return;
        long below = total(node.left) + total(node.right);
        if (below == node.val) count++;
        visit(node.left);
        visit(node.right);
    }
    public int solve(TreeNode root) {
        visit(root);
        return count;
    }
}
