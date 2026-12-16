import java.util.*;

class Solution {
    private void walk(TreeNode node, int col, int row, List<int[]> cells) {
        if (node == null) return;
        cells.add(new int[] { col, row, cells.size(), node.val });
        walk(node.left, col - 1, row + 1, cells);
        walk(node.right, col + 1, row + 1, cells);
    }

    public int[] solve(TreeNode tree) {
        List<int[]> cells = new ArrayList<>();
        walk(tree, 0, 0, cells);
        cells.sort((a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : a[1] != b[1] ? Integer.compare(a[1], b[1]) : Integer.compare(a[2], b[2]));
        List<Integer> out = new ArrayList<>();
        for (int i = 0; i < cells.size(); i++) {
            if (i == cells.size() - 1 || cells.get(i)[0] != cells.get(i + 1)[0]) out.add(cells.get(i)[3]);
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
