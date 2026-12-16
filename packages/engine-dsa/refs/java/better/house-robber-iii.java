import java.util.*;

class Solution {
    HashMap<TreeNode, Integer> memo = new HashMap<>();
    int rob(TreeNode node) {
        if (node == null) return 0;
        Integer m = memo.get(node);
        if (m != null) return m;
        int take = node.val;
        if (node.left != null) take += rob(node.left.left) + rob(node.left.right);
        if (node.right != null) take += rob(node.right.left) + rob(node.right.right);
        int skip = rob(node.left) + rob(node.right);
        int best = Math.max(take, skip);
        memo.put(node, best);
        return best;
    }
    public int solve(TreeNode root) {
        return rob(root);
    }
}
