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

    public Integer solve(TreeNode root, int p, int q) {
        List<Integer> pathP = new ArrayList<>(), pathQ = new ArrayList<>();
        boolean foundP = pathTo(root, p, pathP);
        boolean foundQ = pathTo(root, q, pathQ);
        if (!foundP || !foundQ) return null;
        int i = 0;
        while (i + 1 < pathP.size() && i + 1 < pathQ.size() && pathP.get(i + 1).equals(pathQ.get(i + 1))) i++;
        return pathP.get(i);
    }
}
