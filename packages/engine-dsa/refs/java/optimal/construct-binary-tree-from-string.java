import java.util.*;

class Solution {
    public TreeNode solve(String s) {
        Deque<TreeNode> stack = new ArrayDeque<>();
        TreeNode root = null;
        int i = 0;
        while (i < s.length()) {
            char c = s.charAt(i);
            if (c == '(') i++;
            else if (c == ')') { stack.pop(); i++; }
            else {
                int j = i + 1;
                while (j < s.length() && Character.isDigit(s.charAt(j))) j++;
                TreeNode node = new TreeNode(Integer.parseInt(s.substring(i, j)));
                TreeNode parent = stack.peek();
                if (parent == null) root = node;
                else if (parent.left == null) parent.left = node;
                else parent.right = node;
                stack.push(node);
                i = j;
            }
        }
        return root;
    }
}
