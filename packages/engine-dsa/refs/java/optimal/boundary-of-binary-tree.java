import java.util.*;

class Solution {
    private List<Integer> out;

    private void walk(TreeNode node, boolean onLeft, boolean onRight) {
        if (node == null) return;
        boolean leaf = node.left == null && node.right == null;
        if (onLeft || leaf) out.add(node.val);
        walk(node.left, onLeft, onRight && node.right == null);
        walk(node.right, onLeft && node.left == null, onRight);
        if (onRight && !leaf) out.add(node.val);
    }

    public int[] solve(TreeNode root) {
        out = new ArrayList<>();
        out.add(root.val);
        walk(root.left, true, false);
        walk(root.right, false, true);
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
