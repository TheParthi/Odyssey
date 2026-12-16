import java.util.*;

class Solution {
    public int[][] solve(TreeNode tree) {
        List<List<Integer>> levels = new ArrayList<>();
        if (tree != null) {
            ArrayDeque<TreeNode> queue = new ArrayDeque<>();
            queue.add(tree);
            while (!queue.isEmpty()) {
                int size = queue.size();
                List<Integer> level = new ArrayList<>();
                for (int k = 0; k < size; k++) {
                    TreeNode node = queue.poll();
                    level.add(node.val);
                    if (node.left != null) queue.add(node.left);
                    if (node.right != null) queue.add(node.right);
                }
                levels.add(level);
            }
            for (int d = 1; d < levels.size(); d += 2) Collections.reverse(levels.get(d));
        }
        int[][] out = new int[levels.size()][];
        for (int i = 0; i < out.length; i++) {
            List<Integer> l = levels.get(i);
            out[i] = new int[l.size()];
            for (int j = 0; j < l.size(); j++) out[i][j] = l.get(j);
        }
        return out;
    }
}
