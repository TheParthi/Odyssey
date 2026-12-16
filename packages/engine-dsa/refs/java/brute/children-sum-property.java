import java.util.*;

class Solution {
    public boolean solve(TreeNode tree) {
        if (tree == null) return true;
        ArrayDeque<TreeNode> queue = new ArrayDeque<>();
        queue.add(tree);
        while (!queue.isEmpty()) {
            TreeNode node = queue.poll();
            if (node.left == null && node.right == null) continue;
            long sum = (node.left == null ? 0 : node.left.val) + (long) (node.right == null ? 0 : node.right.val);
            if (node.val != sum) return false;
            if (node.left != null) queue.add(node.left);
            if (node.right != null) queue.add(node.right);
        }
        return true;
    }
}
