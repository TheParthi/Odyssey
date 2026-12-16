import java.util.*;

class Solution {
    private void collect(TreeNode node, List<TreeNode> leaves) {
        if (node == null) return;
        if (node.left == null && node.right == null) leaves.add(node);
        collect(node.left, leaves);
        collect(node.right, leaves);
    }

    private List<Integer> find(TreeNode node, TreeNode leaf) {
        if (node == null) return null;
        if (node == leaf) {
            List<Integer> p = new ArrayList<>();
            p.add(node.val);
            return p;
        }
        List<Integer> below = find(node.left, leaf);
        if (below == null) below = find(node.right, leaf);
        if (below == null) return null;
        below.add(0, node.val);
        return below;
    }

    public int[][] solve(TreeNode tree) {
        List<TreeNode> leaves = new ArrayList<>();
        collect(tree, leaves);
        int[][] out = new int[leaves.size()][];
        for (int i = 0; i < out.length; i++) {
            List<Integer> p = find(tree, leaves.get(i));
            out[i] = new int[p.size()];
            for (int j = 0; j < p.size(); j++) out[i][j] = p.get(j);
        }
        return out;
    }
}
