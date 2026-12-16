import java.util.*;

class Solution {
    public String solve(String[] words, int k) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < k; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[k];
        for (int i = 0; i + 1 < words.length; i++) {
            String s = words[i], t = words[i + 1];
            int j = 0;
            while (j < s.length() && j < t.length() && s.charAt(j) == t.charAt(j)) j++;
            if (j == s.length() || j == t.length()) {
                if (s.length() > t.length()) return "";
                continue;
            }
            int u = s.charAt(j) - 'a', v = t.charAt(j) - 'a';
            adj.get(u).add(v);
            indeg[v]++;
        }
        List<Integer> ready = new ArrayList<>();
        for (int c = 0; c < k; c++) if (indeg[c] == 0) ready.add(c);
        StringBuilder order = new StringBuilder();
        while (!ready.isEmpty()) {
            Integer u = Collections.min(ready);
            ready.remove(u);
            order.append((char) ('a' + u));
            for (int v : adj.get(u)) {
                if (--indeg[v] == 0) ready.add(v);
            }
        }
        return order.length() == k ? order.toString() : "";
    }
}
