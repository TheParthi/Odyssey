import java.util.*;

class Solution {
    public int[] solve(TreeNode tree) {
        if (tree == null) return new int[0];
        Map<Integer, Integer> view = new HashMap<>();
        int minCol = 0, maxCol = 0;
        ArrayDeque<TreeNode> nodes = new ArrayDeque<>();
        ArrayDeque<Integer> colsOf = new ArrayDeque<>();
        nodes.add(tree);
        colsOf.add(0);
        while (!nodes.isEmpty()) {
            TreeNode node = nodes.poll();
            int col = colsOf.poll();
            view.putIfAbsent(col, node.val);
            minCol = Math.min(minCol, col);
            maxCol = Math.max(maxCol, col);
            if (node.left != null) { nodes.add(node.left); colsOf.add(col - 1); }
            if (node.right != null) { nodes.add(node.right); colsOf.add(col + 1); }
        }
        int[] out = new int[maxCol - minCol + 1];
        for (int c = minCol; c <= maxCol; c++) out[c - minCol] = view.get(c);
        return out;
    }
}
