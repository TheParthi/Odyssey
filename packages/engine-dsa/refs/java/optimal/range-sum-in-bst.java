import java.util.*;

class Solution {
    private int low, high;
    public int solve(TreeNode root, int low, int high) {
        this.low = low;
        this.high = high;
        return sum(root);
    }
    private int sum(TreeNode node) {
        if (node == null) return 0;
        if (node.val < low) return sum(node.right);
        if (node.val > high) return sum(node.left);
        return node.val + sum(node.left) + sum(node.right);
    }
}
