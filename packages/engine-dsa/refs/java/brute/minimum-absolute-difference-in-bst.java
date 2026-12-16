import java.util.*;

class Solution {
    private void inorder(TreeNode node, List<Integer> vals) {
        if (node == null) return;
        inorder(node.left, vals);
        vals.add(node.val);
        inorder(node.right, vals);
    }

    public int solve(TreeNode root) {
        List<Integer> vals = new ArrayList<>();
        inorder(root, vals);
        int best = Integer.MAX_VALUE;
        for (int i = 1; i < vals.size(); i++) best = Math.min(best, vals.get(i) - vals.get(i - 1));
        return best;
    }
}
