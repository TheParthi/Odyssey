import java.util.*;

class Solution {
    private final Map<TreeNode, TreeNode> twins = new IdentityHashMap<>();
    private TreeNode clone(TreeNode node) {
        if (node == null) return null;
        TreeNode t = twins.get(node);
        if (t != null) return t;
        t = new TreeNode(node.val);
        twins.put(node, t);
        t.left = clone(node.left);
        t.right = clone(node.right);
        t.random = clone(node.random);
        return t;
    }
    public int[][] solve(TreeNode root) {
        TreeNode copy = clone(root);
        List<TreeNode> order = new ArrayList<>();
        Map<TreeNode, Integer> idx = new IdentityHashMap<>();
        if (copy != null) order.add(copy);
        for (int k = 0; k < order.size(); k++) {
            TreeNode n = order.get(k);
            idx.put(n, k);
            if (n.left != null) order.add(n.left);
            if (n.right != null) order.add(n.right);
        }
        int[][] out = new int[order.size()][];
        for (int k = 0; k < order.size(); k++) {
            TreeNode n = order.get(k);
            out[k] = new int[] { n.val, n.left == null ? -1 : idx.get(n.left), n.right == null ? -1 : idx.get(n.right), n.random == null ? -1 : idx.getOrDefault(n.random, -1) };
        }
        return out;
    }
}
