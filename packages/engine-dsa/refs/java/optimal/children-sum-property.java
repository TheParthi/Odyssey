import java.util.*;

class Solution {
    public boolean solve(TreeNode tree) {
        return holds(tree);
    }

    private boolean holds(TreeNode node) {
        if (node == null) return true;
        if (node.left == null && node.right == null) return true;
        int sum = (node.left == null ? 0 : node.left.val) + (node.right == null ? 0 : node.right.val);
        if (node.val != sum) return false;
        return holds(node.left) && holds(node.right);
    }
}
