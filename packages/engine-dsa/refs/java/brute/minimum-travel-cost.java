import java.util.*;

class Solution {
    private boolean found = false;

    private boolean pathTo(TreeNode node, int target, List<Integer> path) {
        if (node == null) return false;
        path.add(node.val);
        if (node.val == target) return true;
        found = pathTo(node.left, target, path);
        if (found) return true;
        found = pathTo(node.right, target, path);
        if (found) return true;
        path.remove(path.size() - 1);
        return false;
    }

    public int[] solve(TreeNode root, int[] cost, int[][] queries) {
        int[] now = cost.clone();
        int[] total = new int[cost.length];
        for (int[] q : queries) {
            List<Integer> px = new ArrayList<>();
            List<Integer> py = new ArrayList<>();
            pathTo(root, q[0], px);
            pathTo(root, q[1], py);
            int same = 0;
            while (same < px.size() && same < py.size() && px.get(same).intValue() == py.get(same).intValue()) same++;
            List<Integer> route = new ArrayList<>(px.subList(same - 1, px.size()));
            route.addAll(py.subList(same, py.size()));
            for (int v : route) {
                total[v - 1] += now[v - 1];
                now[v - 1] = now[v - 1] / 2;
            }
        }
        return total;
    }
}
