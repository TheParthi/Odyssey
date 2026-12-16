import java.util.*;

class Solution {
    public int solve(TreeNode p, TreeNode q) {
        Set<Integer> seen = new HashSet<>();
        for (TreeNode a = p; a != null; a = a.parent) seen.add(a.val);
        TreeNode b = q;
        while (!seen.contains(b.val)) b = b.parent;
        return b.val;
    }
}
