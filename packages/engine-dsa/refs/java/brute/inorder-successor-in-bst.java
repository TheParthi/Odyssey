import java.util.*;

class Solution {
    private final List<Integer> order = new ArrayList<>();
    private void inorder(TreeNode node) {
        if (node == null) return;
        inorder(node.left);
        order.add(node.val);
        inorder(node.right);
    }
    public Integer solve(TreeNode root, int p) {
        inorder(root);
        int i = 0;
        for (i = 0; i < order.size(); i++) if (order.get(i) == p) break;
        return i + 1 < order.size() ? order.get(i + 1) : null;
    }
}
