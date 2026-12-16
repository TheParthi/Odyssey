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

    public int solve(TreeNode root, int p, int q) {
        List<Integer> pathP = new ArrayList<>(), pathQ = new ArrayList<>();
        pathTo(root, p, pathP);
        pathTo(root, q, pathQ);
        int shared = 0;
        while (shared < pathP.size() && shared < pathQ.size() && pathP.get(shared).equals(pathQ.get(shared))) shared++;
        return pathP.size() + pathQ.size() - 2 * shared;
    }
}
