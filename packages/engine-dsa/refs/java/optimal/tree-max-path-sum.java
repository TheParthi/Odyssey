import java.util.*;

class Solution {
    private int best;

    private int gain(TreeNode node) {
        if (node == null) return 0;
        int left = Math.max(0, gain(node.left));
        int right = Math.max(0, gain(node.right));
        best = Math.max(best, node.val + left + right);
        return node.val + Math.max(left, right);
    }

    public int solve(TreeNode tree) {
        best = Integer.MIN_VALUE;
        gain(tree);
        return best;
    }
}
