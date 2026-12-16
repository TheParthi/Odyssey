import java.util.*;

class Solution {
    List<String> out = new ArrayList<>();
    public String[] solve(TreeNode root) { go(root, ""); return out.toArray(new String[0]); }
    void go(TreeNode n, String pre) {
        if (n == null) return;
        String s = pre.isEmpty() ? String.valueOf(n.val) : pre + "->" + n.val;
        if (n.left == null && n.right == null) { out.add(s); return; }
        go(n.left, s); go(n.right, s);
    }
}
