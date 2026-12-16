import java.util.*;

class Solution {
    private int answer;

    private int[] dfs(TreeNode node) {
        if (node == null) return new int[] { 0, 0 };
        int[] left = dfs(node.left);
        int[] right = dfs(node.right);
        int inc = 1, dec = 1;
        if (node.left != null && node.left.val == node.val + 1) inc = left[0] + 1;
        if (node.left != null && node.left.val == node.val - 1) dec = left[1] + 1;
        if (node.right != null && node.right.val == node.val + 1) inc = Math.max(inc, right[0] + 1);
        if (node.right != null && node.right.val == node.val - 1) dec = Math.max(dec, right[1] + 1);
        answer = Math.max(answer, inc + dec - 1);
        return new int[] { inc, dec };
    }

    public int solve(TreeNode root) {
        answer = 0;
        dfs(root);
        return answer;
    }
}
