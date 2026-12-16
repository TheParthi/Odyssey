import java.util.*;

class Solution {
    private final List<int[]> paths = new ArrayList<>();
    private final List<Integer> path = new ArrayList<>();

    private void dfs(TreeNode node) {
        if (node == null) return;
        path.add(node.val);
        if (node.left == null && node.right == null) {
            paths.add(path.stream().mapToInt(Integer::intValue).toArray());
        }
        dfs(node.left);
        dfs(node.right);
        path.remove(path.size() - 1);
    }

    public int[][] solve(TreeNode tree) {
        dfs(tree);
        return paths.toArray(new int[0][]);
    }
}
