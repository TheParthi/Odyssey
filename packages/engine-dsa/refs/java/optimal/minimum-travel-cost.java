import java.util.*;

class Solution {
    public int[] solve(TreeNode root, int[] cost, int[][] queries) {
        int n = cost.length;
        int[] up = new int[n + 1], depth = new int[n + 1];
        List<Integer> order = new ArrayList<>();
        ArrayDeque<TreeNode> queue = new ArrayDeque<>();
        queue.add(root);
        while (!queue.isEmpty()) {
            TreeNode node = queue.poll();
            order.add(node.val);
            for (TreeNode ch : new TreeNode[] { node.left, node.right }) {
                if (ch != null) {
                    up[ch.val] = node.val;
                    depth[ch.val] = depth[node.val] + 1;
                    queue.add(ch);
                }
            }
        }
        int[] visits = new int[n + 1];
        for (int[] q : queries) {
            int a = q[0], b = q[1];
            while (depth[a] > depth[b]) a = up[a];
            while (depth[b] > depth[a]) b = up[b];
            while (a != b) { a = up[a]; b = up[b]; }
            visits[q[0]]++;
            visits[q[1]]++;
            visits[a]--;
            if (up[a] != 0) visits[up[a]]--;
        }
        int[] total = new int[n];
        for (int k = n - 1; k >= 0; k--) {
            int v = order.get(k);
            if (up[v] != 0) visits[up[v]] += visits[v];
            int price = cost[v - 1];
            for (int t = 0; t < visits[v] && price > 0; t++) {
                total[v - 1] += price;
                price /= 2;
            }
        }
        return total;
    }
}
