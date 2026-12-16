import java.util.*;

class Solution {
    public Integer[][] solve(TreeNode root, TreeNode leaf) {
        List<TreeNode> path = new ArrayList<>();
        for (TreeNode node = leaf; node != null; node = node.parent) path.add(node);
        for (int k = 0; k + 1 < path.size(); k++) {
            TreeNode node = path.get(k), up = path.get(k + 1);
            if (up.left == node) up.left = null;
            else up.right = null;
            if (node.left != null) node.right = node.left;
            node.left = up;
            node.parent = k == 0 ? null : path.get(k - 1);
        }
        root.parent = path.size() >= 2 ? path.get(path.size() - 2) : null;
        List<Integer[]> out = new ArrayList<>();
        ArrayDeque<TreeNode> queue = new ArrayDeque<>();
        queue.add(leaf);
        while (!queue.isEmpty()) {
            TreeNode n = queue.poll();
            out.add(new Integer[] { n.val, n.left == null ? null : n.left.val, n.right == null ? null : n.right.val, n.parent == null ? null : n.parent.val });
            if (n.left != null) queue.add(n.left);
            if (n.right != null) queue.add(n.right);
        }
        return out.toArray(new Integer[0][]);
    }
}
