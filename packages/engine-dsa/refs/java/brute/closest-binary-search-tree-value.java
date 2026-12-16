import java.util.*;

class Solution {
    private final List<Integer> vals = new ArrayList<>();
    private void inorder(TreeNode node) {
        if (node == null) return;
        inorder(node.left);
        vals.add(node.val);
        inorder(node.right);
    }
    public int solve(TreeNode root, double target) {
        inorder(root);
        int best = vals.get(0);
        for (int i = 1; i < vals.size(); i++) {
            if (Math.abs(vals.get(i) - target) < Math.abs(best - target)) best = vals.get(i);
        }
        return best;
    }
}
