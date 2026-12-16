import java.util.*;

class Solution {
    public int[][] solve(TreeNode tree) {
        List<int[]> levels = new ArrayList<>();
        if (tree == null) return new int[0][];
        ArrayDeque<TreeNode> queue = new ArrayDeque<>();
        queue.add(tree);
        boolean leftToRight = true;
        while (!queue.isEmpty()) {
            int size = queue.size();
            int[] level = new int[size];
            for (int k = 0; k < size; k++) {
                TreeNode node = queue.poll();
                level[leftToRight ? k : size - 1 - k] = node.val;
                if (node.left != null) queue.add(node.left);
                if (node.right != null) queue.add(node.right);
            }
            levels.add(level);
            leftToRight = !leftToRight;
        }
        return levels.toArray(new int[0][]);
    }
}
