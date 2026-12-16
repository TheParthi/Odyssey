import java.util.*;

class Solution {
    private TreeNode insert(TreeNode top, int val) {
        if (top == null) return new TreeNode(val);
        TreeNode cur = top;
        while (true) {
            if (val < cur.val) {
                if (cur.left == null) { cur.left = new TreeNode(val); return top; }
                cur = cur.left;
            } else {
                if (cur.right == null) { cur.right = new TreeNode(val); return top; }
                cur = cur.right;
            }
        }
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
        TreeNode small = null, big = null;
        ArrayDeque<TreeNode> queue = new ArrayDeque<>();
        if (root != null) queue.add(root);
        while (!queue.isEmpty()) {
            TreeNode node = queue.poll();
            if (node.val <= target) small = insert(small, node.val);
            else big = insert(big, node.val);
            if (node.left != null) queue.add(node.left);
            if (node.right != null) queue.add(node.right);
        }
        return new Integer[][] { levels(small), levels(big) };
    }
}
