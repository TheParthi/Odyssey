import java.util.*;

class Solution {
    private int count = 0;
    private long sum(TreeNode node) {
        if (node == null) return 0;
        long below = sum(node.left) + sum(node.right);
        if (below == node.val) count++;
        return below + node.val;
    }
    public int solve(TreeNode root) {
        sum(root);
        return count;
    }
}
