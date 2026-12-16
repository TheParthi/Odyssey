import java.util.*;

class Solution {
    private boolean pathTo(TreeNode node, int target, List<Integer> path) {
        if (node == null) return false;
        path.add(node.val);
        if (node.val == target) return true;
        if (pathTo(node.left, target, path) || pathTo(node.right, target, path)) return true;
        path.remove(path.size() - 1);
        return false;
    }

    public int solve(TreeNode root, int[] nodes) {
        List<Integer> common = null;
        for (int target : nodes) {
            List<Integer> path = new ArrayList<>();
            pathTo(root, target, path);
            if (common == null) {
                common = path;
            } else {
                int k = 0;
                while (k < common.size() && k < path.size() && common.get(k).equals(path.get(k))) k++;
                common = new ArrayList<>(common.subList(0, k));
            }
        }
        return common.get(common.size() - 1);
    }
}
