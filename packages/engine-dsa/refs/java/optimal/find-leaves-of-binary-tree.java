import java.util.*;

class Solution {
    private List<List<Integer>> out;

    private int height(TreeNode node) {
        if (node == null) return -1;
        int h = Math.max(height(node.left), height(node.right)) + 1;
        if (h == out.size()) out.add(new ArrayList<>());
        out.get(h).add(node.val);
        return h;
    }

    public int[][] solve(TreeNode root) {
        out = new ArrayList<>();
        height(root);
        int[][] r = new int[out.size()][];
        for (int i = 0; i < r.length; i++) {
            r[i] = new int[out.get(i).size()];
            for (int j = 0; j < r[i].length; j++) r[i][j] = out.get(i).get(j);
        }
        return r;
    }
}
