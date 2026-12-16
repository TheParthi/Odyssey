import java.util.*;

class Solution {
    public Integer solve(TreeNode root, int p) {
        Integer succ = null;
        TreeNode node = root;
        while (node != null) {
            if (p < node.val) { succ = node.val; node = node.left; }
            else node = node.right;
        }
        return succ;
    }
}
