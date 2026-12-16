import java.util.*;

class Solution {
    private boolean pathTo(TreeNode node, int x, List<TreeNode> path) {
        if (node == null) return false;
        path.add(node);
        if (node.val == x) return true;
        if (pathTo(node.left, x, path) || pathTo(node.right, x, path)) return true;
        path.remove(path.size() - 1);
        return false;
    }

    public int solve(TreeNode tree, int p, int q) {
        List<TreeNode> a = new ArrayList<>(), b = new ArrayList<>();
        pathTo(tree, p, a);
        pathTo(tree, q, b);
        int i = 0;
        while (i < a.size() && i < b.size() && a.get(i) == b.get(i)) i++;
        return a.get(i - 1).val;
    }
}
