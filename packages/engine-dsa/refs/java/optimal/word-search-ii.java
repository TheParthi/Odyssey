import java.util.*;

class Solution {
    static class Node { Node[] next = new Node[26]; String word; }
    public String[] solve(String[] board, String[] words) {
        Node root = new Node();
        for (String w : words) {
            Node n = root;
            for (char c : w.toCharArray()) { if (n.next[c - 'a'] == null) n.next[c - 'a'] = new Node(); n = n.next[c - 'a']; }
            n.word = w;
        }
        char[][] g = new char[board.length][];
        for (int i = 0; i < board.length; i++) g[i] = board[i].toCharArray();
        TreeSet<String> found = new TreeSet<>();
        for (int r = 0; r < g.length; r++) for (int c = 0; c < g[r].length; c++) dfs(g, r, c, root, found);
        return found.toArray(new String[0]);
    }
    void dfs(char[][] g, int r, int c, Node n, Set<String> found) {
        if (r < 0 || c < 0 || r >= g.length || c >= g[r].length) return;
        char ch = g[r][c];
        if (ch == '#' || n.next[ch - 'a'] == null) return;
        n = n.next[ch - 'a'];
        if (n.word != null) found.add(n.word);
        g[r][c] = '#';
        dfs(g, r + 1, c, n, found); dfs(g, r - 1, c, n, found); dfs(g, r, c + 1, n, found); dfs(g, r, c - 1, n, found);
        g[r][c] = ch;
    }
}
