import java.util.*;

class Solution {
    private int target;
    private TreeNode[] split(TreeNode node) {
        if (node == null) return new TreeNode[] { null, null };
        if (node.val <= target) {
            TreeNode[] p = split(node.right);
            node.right = p[0];
            return new TreeNode[] { node, p[1] };
        }
        TreeNode[] p = split(node.left);
        node.left = p[1];
        return new TreeNode[] { p[0], node };
    }
    private Integer[] levels(TreeNode top) {
        List<Integer> out = new ArrayList<>();
        List<TreeNode> queue = new ArrayList<>();
        queue.add(top);
        for (int i = 0; i < queue.size(); i++) {
            TreeNode c = queue.get(i);
            out.add(c == null ? null : c.val);
            if (c != null) { queue.add(c.left); queue.add(c.right); }
        }
        while (!out.isEmpty() && out.get(out.size() - 1) == null) out.remove(out.size() - 1);
        return out.toArray(new Integer[0]);
    }
    public Integer[][] solve(TreeNode root, int target) {
        this.target = target;
        TreeNode[] p = split(root);
        return new Integer[][] { levels(p[0]), levels(p[1]) };
    }
}
