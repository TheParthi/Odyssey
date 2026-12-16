import java.util.*;

class PrefixNode {
    Map<Character, PrefixNode> next = new HashMap<>();
    boolean end = false;
}

class Solution {
    public String solve(String[] words) {
        PrefixNode root = new PrefixNode();
        for (String w : words) {
            PrefixNode node = root;
            for (int i = 0; i < w.length(); i++) node = node.next.computeIfAbsent(w.charAt(i), c -> new PrefixNode());
            node.end = true;
        }
        String best = "";
        for (String w : words) {
            PrefixNode node = root;
            boolean ok = true;
            for (int i = 0; i < w.length(); i++) {
                node = node.next.get(w.charAt(i));
                if (!node.end) { ok = false; break; }
            }
            if (!ok) continue;
            if (w.length() > best.length() || (w.length() == best.length() && w.compareTo(best) < 0)) best = w;
        }
        return best.isEmpty() ? "None" : best;
    }
}
