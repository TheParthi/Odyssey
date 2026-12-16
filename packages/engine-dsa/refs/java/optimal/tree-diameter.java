import java.util.*;

class Solution {
    private int best = 0;

    private int height(TreeNode node) {
        if (node == null) return 0;
        int lh = height(node.left), rh = height(node.right);
        best = Math.max(best, lh + rh);
        return 1 + Math.max(lh, rh);
    }

    public int solve(TreeNode tree) {
        best = 0;
        height(tree);
        return best;
    }
}
