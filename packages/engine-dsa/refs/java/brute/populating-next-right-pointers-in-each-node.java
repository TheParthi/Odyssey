import java.util.*;

class Solution {
    public TreeNode solve(TreeNode root) {
        if (root == null) return root;
        Deque<TreeNode> queue = new ArrayDeque<>();
        queue.add(root);
        while (!queue.isEmpty()) {
            int size = queue.size();
            TreeNode prev = null;
            for (int k = 0; k < size; k++) {
                TreeNode node = queue.poll();
                if (prev != null) prev.next = node;
                prev = node;
                if (node.left != null) {
                    queue.add(node.left);
                    queue.add(node.right);
                }
            }
        }
        return root;
    }
}
