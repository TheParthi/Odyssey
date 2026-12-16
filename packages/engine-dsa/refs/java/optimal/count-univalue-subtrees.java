import java.util.*;

class Solution {
    private int count;

    private boolean uni(TreeNode node) {
        if (node == null) return true;
        boolean left = uni(node.left);
        boolean right = uni(node.right);
        if (!left || !right) return false;
        if (node.left != null && node.left.val != node.val) return false;
        if (node.right != null && node.right.val != node.val) return false;
        count++;
        return true;
    }

    public int solve(TreeNode root) {
        count = 0;
        uni(root);
        return count;
    }
}
