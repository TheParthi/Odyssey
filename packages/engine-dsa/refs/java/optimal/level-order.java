import java.util.*;

class Solution {
    public int[][] solve(TreeNode root) {
        List<int[]> levels = new ArrayList<>();
        if (root == null) return new int[0][];
        Deque<TreeNode> q = new ArrayDeque<>();
        q.add(root);
        while (!q.isEmpty()) {
            int size = q.size();
            int[] level = new int[size];
            for (int k = 0; k < size; k++) {
                TreeNode node = q.poll();
                level[k] = node.val;
                if (node.left != null) q.add(node.left);
                if (node.right != null) q.add(node.right);
            }
            levels.add(level);
        }
        return levels.toArray(new int[0][]);
    }
}
