import java.util.*;

class Solution {
    static class Node {
        Map<Character, Node> next = new HashMap<>();
        boolean end;
    }

    public boolean[] solve(String[][] ops) {
        Node root = new Node();
        List<Boolean> out = new ArrayList<>();
        for (String[] op : ops) {
            String kind = op[0], word = op[1];
            Node node = root;
            boolean ok = true;
            for (char ch : word.toCharArray()) {
                if (!node.next.containsKey(ch)) {
                    if (!kind.equals("insert")) { ok = false; break; }
                    node.next.put(ch, new Node());
                }
                node = node.next.get(ch);
            }
            if (kind.equals("insert")) node.end = true;
            else if (kind.equals("search")) out.add(ok && node.end);
            else out.add(ok);
        }
        boolean[] res = new boolean[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
