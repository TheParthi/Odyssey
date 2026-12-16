import java.util.*;

class Solution {
    private int best = 0;
    // returns {ok, size, min, max}
    private int[] walk(TreeNode node) {
        if (node == null) return new int[] { 1, 0, Integer.MAX_VALUE, Integer.MIN_VALUE };
        int[] l = walk(node.left), r = walk(node.right);
        if (l[0] == 1 && r[0] == 1 && l[3] < node.val && node.val < r[2]) {
            int size = l[1] + r[1] + 1;
            best = Math.max(best, size);
            return new int[] { 1, size, Math.min(l[2], node.val), Math.max(r[3], node.val) };
        }
        return new int[] { 0, 0, 0, 0 };
    }
    public int solve(TreeNode root) {
        walk(root);
        return best;
    }
}
