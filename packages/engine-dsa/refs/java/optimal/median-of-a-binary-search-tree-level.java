import java.util.*;

class Solution {
    public int solve(TreeNode root, int level) {
        List<TreeNode> row = new ArrayList<>();
        if (root != null) row.add(root);
        int depth = 0;
        while (depth < level && !row.isEmpty()) {
            List<TreeNode> below = new ArrayList<>();
            for (TreeNode n : row) {
                if (n.left != null) below.add(n.left);
                if (n.right != null) below.add(n.right);
            }
            row = below;
            depth++;
        }
        if (row.isEmpty()) return -1;
        return row.get(row.size() / 2).val;
    }
}
