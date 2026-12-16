import java.util.*;

class Solution {
    List<List<Integer>> paths = new ArrayList<>();
    List<Integer> path = new ArrayList<>();
    void walk(TreeNode node) {
        if (node == null) return;
        path.add(node.val);
        if (node.left == null && node.right == null) paths.add(new ArrayList<>(path));
        walk(node.left);
        walk(node.right);
        path.remove(path.size() - 1);
    }
    public int[][] solve(TreeNode root, int targetSum) {
        walk(root);
        List<int[]> found = new ArrayList<>();
        for (List<Integer> p : paths) {
            long sum = 0;
            for (int x : p) sum += x;
            if (sum == targetSum) found.add(p.stream().mapToInt(Integer::intValue).toArray());
        }
        return found.toArray(new int[0][]);
    }
}
