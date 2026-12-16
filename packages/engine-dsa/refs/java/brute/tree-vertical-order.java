import java.util.*;

class Solution {
    private void walk(TreeNode node, int col, int row, List<int[]> cells) {
        if (node == null) return;
        cells.add(new int[] { col, row, node.val });
        walk(node.left, col - 1, row + 1, cells);
        walk(node.right, col + 1, row + 1, cells);
    }

    public int[][] solve(TreeNode tree) {
        List<int[]> cells = new ArrayList<>();
        walk(tree, 0, 0, cells);
        cells.sort((a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : a[1] != b[1] ? Integer.compare(a[1], b[1]) : Integer.compare(a[2], b[2]));
        List<List<Integer>> out = new ArrayList<>();
        for (int i = 0; i < cells.size(); i++) {
            if (i == 0 || cells.get(i)[0] != cells.get(i - 1)[0]) out.add(new ArrayList<>());
            out.get(out.size() - 1).add(cells.get(i)[2]);
        }
        int[][] res = new int[out.size()][];
        for (int i = 0; i < res.length; i++) {
            res[i] = new int[out.get(i).size()];
            for (int j = 0; j < res[i].length; j++) res[i][j] = out.get(i).get(j);
        }
        return res;
    }
}
