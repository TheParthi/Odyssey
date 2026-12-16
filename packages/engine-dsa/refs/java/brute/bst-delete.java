import java.util.*;

class Solution {
    private List<Integer> vals = new ArrayList<>();

    private void walk(TreeNode node, int key) {
        if (node == null) return;
        walk(node.left, key);
        if (node.val != key) vals.add(node.val);
        walk(node.right, key);
    }

    private TreeNode build(int lo, int hi) {
        if (lo > hi) return null;
        int mid = Math.floorDiv(lo + hi, 2);
        TreeNode node = new TreeNode(vals.get(mid));
        node.left = build(lo, mid - 1);
        node.right = build(mid + 1, hi);
        return node;
    }

    public TreeNode solve(TreeNode tree, int key) {
        vals.clear();
        walk(tree, key);
        return build(0, vals.size() - 1);
    }
}
