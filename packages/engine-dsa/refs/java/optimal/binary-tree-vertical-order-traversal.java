import java.util.*;

class Solution {
    public int[][] solve(TreeNode root) {
        if (root == null) return new int[0][];
        Map<Integer, List<Integer>> cols = new HashMap<>();
        ArrayDeque<TreeNode> nq = new ArrayDeque<>();
        ArrayDeque<Integer> cq = new ArrayDeque<>();
        nq.add(root); cq.add(0);
        int lo = 0, hi = 0;
        while (!nq.isEmpty()) {
            TreeNode node = nq.poll();
            int col = cq.poll();
            cols.computeIfAbsent(col, x -> new ArrayList<>()).add(node.val);
            lo = Math.min(lo, col); hi = Math.max(hi, col);
            if (node.left != null) { nq.add(node.left); cq.add(col - 1); }
            if (node.right != null) { nq.add(node.right); cq.add(col + 1); }
        }
        int[][] out = new int[hi - lo + 1][];
        for (int c = lo; c <= hi; c++) {
            List<Integer> l = cols.get(c);
            out[c - lo] = new int[l.size()];
            for (int i = 0; i < l.size(); i++) out[c - lo][i] = l.get(i);
        }
        return out;
    }
}
