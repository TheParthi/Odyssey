import java.util.*;

class Solution {
    private final Map<String, String> parent = new HashMap<>();
    private final Map<String, Integer> size = new HashMap<>();
    private String find(String x) {
        while (parent.containsKey(x)) x = parent.get(x);
        return x;
    }
    public boolean solve(String[] sentence1, String[] sentence2, String[][] similarPairs) {
        if (sentence1.length != sentence2.length) return false;
        for (String[] p : similarPairs) {
            String rx = find(p[0]), ry = find(p[1]);
            if (rx.equals(ry)) continue;
            if (size.getOrDefault(rx, 1) < size.getOrDefault(ry, 1)) { String t = rx; rx = ry; ry = t; }
            parent.put(ry, rx);
            size.put(rx, size.getOrDefault(rx, 1) + size.getOrDefault(ry, 1));
        }
        for (int i = 0; i < sentence1.length; i++) if (!find(sentence1[i]).equals(find(sentence2[i]))) return false;
        return true;
    }
}
