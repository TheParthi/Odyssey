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

    public int solve(TreeNode tree, int p, int q) {
        List<Integer> a = new ArrayList<>(), b = new ArrayList<>();
        pathTo(tree, p, a);
        pathTo(tree, q, b);
        int i = 0;
        while (i < a.size() && i < b.size() && a.get(i).equals(b.get(i))) i++;
        return a.get(i - 1);
    }
}
