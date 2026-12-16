import java.util.*;

class Solution {
    public int solve(TreeNode root, double target) {
        int best = root.val;
        TreeNode node = root;
        while (node != null) {
            double d = Math.abs(node.val - target), bd = Math.abs(best - target);
            if (d < bd || (d == bd && node.val < best)) best = node.val;
            node = target < node.val ? node.left : node.right;
        }
        return best;
    }
}
