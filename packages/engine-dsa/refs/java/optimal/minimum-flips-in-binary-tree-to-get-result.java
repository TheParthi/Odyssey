import java.util.*;

class Solution {
    private int[] cost(TreeNode node) {
        if (node.val <= 1) return node.val == 1 ? new int[] { 1, 0 } : new int[] { 0, 1 };
        if (node.val == 5) {
            int[] o = cost(node.left == null ? node.right : node.left);
            return new int[] { o[1], o[0] };
        }
        int[] l = cost(node.left), r = cost(node.right);
        if (node.val == 2) return new int[] { l[0] + r[0], Math.min(l[1] + r[1], Math.min(l[0] + r[1], l[1] + r[0])) };
        if (node.val == 3) return new int[] { Math.min(l[0] + r[0], Math.min(l[0] + r[1], l[1] + r[0])), l[1] + r[1] };
        return new int[] { Math.min(l[0] + r[0], l[1] + r[1]), Math.min(l[0] + r[1], l[1] + r[0]) };
    }
    public int solve(TreeNode root, boolean result) {
        int[] b = cost(root);
        return result ? b[1] : b[0];
    }
}
