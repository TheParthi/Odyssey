class Solution {
    private TreeNode build(String text) {
        if (text.isEmpty()) return null;
        int i = 0;
        while (i < text.length() && text.charAt(i) != '(') i++;
        TreeNode node = new TreeNode(Integer.parseInt(text.substring(0, i)));
        if (i == text.length()) return node;
        int depth = 1, j = i + 1;
        while (depth > 0) {
            char c = text.charAt(j);
            if (c == '(') depth++;
            else if (c == ')') depth--;
            j++;
        }
        node.left = build(text.substring(i + 1, j - 1));
        if (j < text.length()) node.right = build(text.substring(j + 1, text.length() - 1));
        return node;
    }

    public TreeNode solve(String s) {
        return build(s);
    }
}
