import java.util.*;

class Solution {
    private int height(TreeNode node) {
        return node == null ? 0 : 1 + Math.max(height(node.left), height(node.right));
    }

    private void collect(TreeNode node, int depth, List<Integer> level) {
        if (node == null) return;
        if (depth == 0) { level.add(node.val); return; }
        collect(node.left, depth - 1, level);
        collect(node.right, depth - 1, level);
    }

    public int[][] solve(TreeNode root) {
        int h = height(root);
        int[][] levels = new int[h][];
        for (int d = 0; d < h; d++) {
            List<Integer> level = new ArrayList<>();
            collect(root, d, level);
            levels[d] = level.stream().mapToInt(Integer::intValue).toArray();
        }
        return levels;
    }
}
