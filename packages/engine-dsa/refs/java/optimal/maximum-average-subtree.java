import java.util.*;

class Solution {
    private double best;

    private long[] dfs(TreeNode node) {
        if (node == null) return new long[] { 0, 0 };
        long[] left = dfs(node.left), right = dfs(node.right);
        long sum = left[0] + right[0] + node.val;
        long count = left[1] + right[1] + 1;
        best = Math.max(best, (double) sum / count);
        return new long[] { sum, count };
    }

    public double solve(TreeNode root) {
        best = 0;
        dfs(root);
        return best;
    }
}
