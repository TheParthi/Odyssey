import java.util.*;

class Solution {
    public int solve(TreeNode tree) {
        int best = 0;
        List<TreeNode> row = new ArrayList<>();
        row.add(tree);
        while (true) {
            int first = -1, last = -1;
            for (int i = 0; i < row.size(); i++) {
                if (row.get(i) != null) {
                    if (first < 0) first = i;
                    last = i;
                }
            }
            if (first < 0) break;
            best = Math.max(best, last - first + 1);
            List<TreeNode> next = new ArrayList<>(row.size() * 2);
            for (TreeNode n : row) {
                next.add(n == null ? null : n.left);
                next.add(n == null ? null : n.right);
            }
            row = next;
        }
        return best;
    }
}
