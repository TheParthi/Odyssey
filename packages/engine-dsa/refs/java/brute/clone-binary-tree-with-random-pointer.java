import java.util.*;

class Solution {
    private TreeNode root, copy;
    private TreeNode copyShape(TreeNode node) {
        if (node == null) return null;
        TreeNode t = new TreeNode(node.val);
        t.left = copyShape(node.left);
        t.right = copyShape(node.right);
        t.random = null;
        return t;
    }
    private TreeNode find(TreeNode node, TreeNode twin, TreeNode target) {
        if (node == null) return null;
        if (node == target) return twin;
        TreeNode hit = find(node.left, twin.left, target);
        if (hit != null) return hit;
        return find(node.right, twin.right, target);
    }
    private void link(TreeNode node, TreeNode twin) {
        if (node == null) return;
        if (node.random != null) twin.random = find(root, copy, node.random);
        link(node.left, twin.left);
        link(node.right, twin.right);
    }
    public int[][] solve(TreeNode root) {
        this.root = root;
        copy = copyShape(root);
        link(root, copy);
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
