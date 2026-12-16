import java.util.*;

class Solution {
    public Integer[][] solve(TreeNode root, TreeNode leaf) {
        TreeNode cur = leaf, below = null, up;
        while (cur != root) {
            up = cur.parent;
            if (up.left == cur) up.left = null;
            else up.right = null;
            if (cur.left != null) cur.right = cur.left;
            cur.left = up;
            cur.parent = below;
            below = cur;
            cur = up;
        }
        root.parent = below;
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
