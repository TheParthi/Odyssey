import java.util.*;

class Solution {
    public int[] solve(TreeNode tree) {
        if (tree == null) return new int[0];
        ArrayDeque<TreeNode> s1 = new ArrayDeque<>();
        ArrayDeque<TreeNode> s2 = new ArrayDeque<>();
        s1.push(tree);
        while (!s1.isEmpty()) {
            TreeNode node = s1.pop();
            s2.push(node);
            if (node.left != null) s1.push(node.left);
            if (node.right != null) s1.push(node.right);
        }
        int[] out = new int[s2.size()];
        int i = 0;
        while (!s2.isEmpty()) out[i++] = s2.pop().val;
        return out;
    }
}
