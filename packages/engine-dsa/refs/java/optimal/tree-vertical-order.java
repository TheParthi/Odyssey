import java.util.*;

class Solution {
    public int[][] solve(TreeNode tree) {
        if (tree == null) return new int[0][];
        Map<Integer, List<Integer>> cols = new HashMap<>();
        int minCol = 0, maxCol = 0;
        List<TreeNode> nodes = new ArrayList<>();
        List<Integer> colsOf = new ArrayList<>();
        nodes.add(tree);
        colsOf.add(0);
        while (!nodes.isEmpty()) {
            Map<Integer, List<Integer>> rowCells = new HashMap<>();
            List<TreeNode> nextNodes = new ArrayList<>();
            List<Integer> nextCols = new ArrayList<>();
            for (int i = 0; i < nodes.size(); i++) {
                TreeNode node = nodes.get(i);
                int col = colsOf.get(i);
                rowCells.computeIfAbsent(col, c -> new ArrayList<>()).add(node.val);
                minCol = Math.min(minCol, col);
                maxCol = Math.max(maxCol, col);
                if (node.left != null) { nextNodes.add(node.left); nextCols.add(col - 1); }
                if (node.right != null) { nextNodes.add(node.right); nextCols.add(col + 1); }
            }
            for (Map.Entry<Integer, List<Integer>> e : rowCells.entrySet()) {
                List<Integer> vals = e.getValue();
                Collections.sort(vals);
                cols.computeIfAbsent(e.getKey(), c -> new ArrayList<>()).addAll(vals);
            }
            nodes = nextNodes;
            colsOf = nextCols;
        }
        int[][] out = new int[maxCol - minCol + 1][];
        for (int c = minCol; c <= maxCol; c++) {
            out[c - minCol] = cols.get(c).stream().mapToInt(Integer::intValue).toArray();
        }
        return out;
    }
}
