import java.util.*;

class Solution {
    public Integer solve(TreeNode root, int u) {
        List<List<Integer>> levels = new ArrayList<>();
        List<TreeNode> queue = new ArrayList<>();
        queue.add(root);
        while (!queue.isEmpty()) {
            List<Integer> row = new ArrayList<>();
            List<TreeNode> next = new ArrayList<>();
            for (TreeNode node : queue) {
                row.add(node.val);
                if (node.left != null) next.add(node.left);
                if (node.right != null) next.add(node.right);
            }
            levels.add(row);
            queue = next;
        }
        for (List<Integer> row : levels) {
            int at = row.indexOf(u);
            if (at != -1) return at + 1 < row.size() ? row.get(at + 1) : null;
        }
        return null;
    }
}
