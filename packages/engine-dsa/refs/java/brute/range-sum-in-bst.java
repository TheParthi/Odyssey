import java.util.*;

class Solution {
    private int total = 0;

    private void visit(TreeNode node, int low, int high) {
        if (node == null) return;
        if (node.val >= low && node.val <= high) total += node.val;
        visit(node.left, low, high);
        visit(node.right, low, high);
    }

    public int solve(TreeNode root, int low, int high) {
        visit(root, low, high);
        return total;
    }
}
