import java.util.*;

class Solution {
    private final List<List<Integer>> paths = new ArrayList<>();

    private void collect(TreeNode node, List<Integer> path) {
        if (node == null) return;
        path.add(node.val);
        if (node.left == null && node.right == null) paths.add(new ArrayList<>(path));
        collect(node.left, path);
        collect(node.right, path);
        path.remove(path.size() - 1);
    }

    public boolean solve(TreeNode root, int[] arr) {
        collect(root, new ArrayList<>());
        for (List<Integer> p : paths) {
            if (p.size() != arr.length) continue;
            boolean same = true;
            for (int i = 0; i < arr.length; i++) {
                if (p.get(i) != arr[i]) { same = false; break; }
            }
            if (same) return true;
        }
        return false;
    }
}
