import java.util.*;

class Solution {
    private List<Integer> lonely = new ArrayList<>();
    public int[] solve(TreeNode root) {
        walk(root);
        int[] out = new int[lonely.size()];
        for (int i = 0; i < out.length; i++) out[i] = lonely.get(i);
        return out;
    }
    private void walk(TreeNode node) {
        if (node == null) return;
        if (node.left != null && node.right == null) lonely.add(node.left.val);
        if (node.right != null && node.left == null) lonely.add(node.right.val);
        walk(node.left);
        walk(node.right);
    }
}
