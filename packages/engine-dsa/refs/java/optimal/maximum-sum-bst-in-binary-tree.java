import java.util.*;

class Solution {
    private long best = 0;

    // returns {ok, min, max, sum}
    private long[] walk(TreeNode node) {
        if (node == null) return new long[] { 1, Long.MAX_VALUE, Long.MIN_VALUE, 0 };
        long[] l = walk(node.left), r = walk(node.right);
        if (l[0] == 1 && r[0] == 1 && l[2] < node.val && node.val < r[1]) {
            long sum = l[3] + r[3] + node.val;
            best = Math.max(best, sum);
            return new long[] { 1, Math.min(l[1], node.val), Math.max(r[2], node.val), sum };
        }
        return new long[] { 0, 0, 0, 0 };
    }

    public int solve(TreeNode root) {
        walk(root);
        return (int) best;
    }
}
