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
    public boolean solve(TreeNode root, int targetSum) {
        walk(root);
        for (List<Integer> p : paths) {
            long sum = 0;
            for (int x : p) sum += x;
            if (sum == targetSum) return true;
        }
        return false;
    }
}
