import java.util.*;

class Solution {
    private final List<Integer> seen = new ArrayList<>();
    private final Deque<TreeNode> stack = new ArrayDeque<>();
    private int at = -1;

    public Solution(TreeNode root) {
        pushLeft(root);
    }

    private void pushLeft(TreeNode n) {
        while (n != null) { stack.push(n); n = n.left; }
    }

    public int next() {
        at++;
        if (at == seen.size()) {
            TreeNode n = stack.pop();
            seen.add(n.val);
            pushLeft(n.right);
        }
        return seen.get(at);
    }

    public int prev() {
        at--;
        return seen.get(at);
    }

    public boolean hasPrev() {
        return at > 0;
    }

    public boolean hasNext() {
        return at < seen.size() - 1 || !stack.isEmpty();
    }
}
