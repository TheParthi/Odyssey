import java.util.*;

class Solution {
    public TreeNode solve(TreeNode root) {
        List<TreeNode> spine = new ArrayList<>();
        TreeNode node = root;
        while (node != null) {
            spine.add(node);
            node = node.left;
        }
        int i = spine.size() - 1;
        while (i > 0) {
            TreeNode parent = spine.get(i - 1);
            spine.get(i).left = parent.right;
            spine.get(i).right = parent;
            parent.left = null;
            parent.right = null;
            i--;
        }
        return spine.isEmpty() ? null : spine.get(spine.size() - 1);
    }
}
