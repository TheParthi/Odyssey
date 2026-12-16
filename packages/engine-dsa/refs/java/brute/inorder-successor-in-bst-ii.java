import java.util.*;

class Solution {
    public Integer solve(TreeNode node) {
        TreeNode top = node;
        while (top.parent != null) top = top.parent;
        List<Integer> vals = new ArrayList<>();
        Deque<TreeNode> stack = new ArrayDeque<>();
        TreeNode cur = top;
        while (cur != null || !stack.isEmpty()) {
            while (cur != null) { stack.push(cur); cur = cur.left; }
            cur = stack.pop();
            vals.add(cur.val);
            cur = cur.right;
        }
        int k = vals.indexOf(node.val);
        if (k + 1 < vals.size()) return vals.get(k + 1);
        return null;
    }
}
