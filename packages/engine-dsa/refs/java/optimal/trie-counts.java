import java.util.*;

class TrieCountNode {
    Map<Character, TrieCountNode> next = new HashMap<>();
    int pass = 0;
    int end = 0;
}

class Solution {
    public int[] solve(String[][] ops) {
        TrieCountNode root = new TrieCountNode();
        List<Integer> out = new ArrayList<>();
        for (String[] op : ops) {
            String kind = op[0], word = op[1];
            boolean insert = kind.equals("insert");
            TrieCountNode node = root;
            for (int i = 0; i < word.length(); i++) {
                char ch = word.charAt(i);
                TrieCountNode nx = node.next.get(ch);
                if (nx == null) {
                    if (!insert) { node = null; break; }
                    nx = new TrieCountNode();
                    node.next.put(ch, nx);
                }
                node = nx;
                if (insert) node.pass++;
            }
            if (insert) node.end++;
            else if (kind.equals("count")) out.add(node != null ? node.end : 0);
            else if (kind.equals("starts")) out.add(node != null ? node.pass : 0);
            else if (node != null && node.end > 0) {
                node = root;
                for (int i = 0; i < word.length(); i++) {
                    node = node.next.get(word.charAt(i));
                    node.pass--;
                }
                node.end--;
            }
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
