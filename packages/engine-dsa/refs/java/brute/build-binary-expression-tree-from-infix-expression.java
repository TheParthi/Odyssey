import java.util.*;

class Solution {
    private String s;
    private TreeNode build(int lo, int hi) {
        if (lo == hi) return new TreeNode(String.valueOf(s.charAt(lo)));
        int depth = 0;
        int cut = -1;
        for (int k = lo; k <= hi; k++) {
            char c = s.charAt(k);
            if (c == '(') depth++;
            else if (c == ')') depth--;
            else if (depth == 0 && (c == '+' || c == '-')) cut = k;
            else if (depth == 0 && (c == '*' || c == '/') && (cut == -1 || s.charAt(cut) == '*' || s.charAt(cut) == '/')) cut = k;
        }
        if (cut == -1) return build(lo + 1, hi - 1);
        TreeNode t = new TreeNode(String.valueOf(s.charAt(cut)));
        t.left = build(lo, cut - 1);
        t.right = build(cut + 1, hi);
        return t;
    }
    public TreeNode solve(String s) {
        this.s = s;
        if (s.isEmpty()) return null;
        return build(0, s.length() - 1);
    }
}
