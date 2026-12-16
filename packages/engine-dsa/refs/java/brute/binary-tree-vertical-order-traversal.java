import java.util.*;

class Solution {
    private final List<int[]> cells = new ArrayList<>();

    private void walk(TreeNode node, int row, int col) {
        if (node == null) return;
        cells.add(new int[] { col, row, cells.size(), node.val });
        walk(node.left, row + 1, col - 1);
        walk(node.right, row + 1, col + 1);
    }

    public int[][] solve(TreeNode root) {
        cells.clear();
        walk(root, 0, 0);
        cells.sort((x, y) -> x[0] != y[0] ? Integer.compare(x[0], y[0])
                : x[1] != y[1] ? Integer.compare(x[1], y[1]) : Integer.compare(x[2], y[2]));
        List<List<Integer>> out = new ArrayList<>();
        Integer last = null;
        for (int[] cell : cells) {
            if (last == null || cell[0] != last) {
                out.add(new ArrayList<>());
                last = cell[0];
            }
            out.get(out.size() - 1).add(cell[3]);
        }
        int[][] res = new int[out.size()][];
        for (int i = 0; i < res.length; i++) {
            res[i] = out.get(i).stream().mapToInt(Integer::intValue).toArray();
        }
        return res;
    }
}
