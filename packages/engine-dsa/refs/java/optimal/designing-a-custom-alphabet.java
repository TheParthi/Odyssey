import java.util.*;

class Solution {
    public String solve(String[] names) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < 26; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[26];
        for (int i = 0; i + 1 < names.length; i++) {
            String a = names[i], b = names[i + 1];
            int p = 0;
            while (p < a.length() && p < b.length() && a.charAt(p) == b.charAt(p)) p++;
            if (p == b.length()) return "";
            if (p < a.length()) { adj.get(a.charAt(p) - 'a').add(b.charAt(p) - 'a'); indeg[b.charAt(p) - 'a']++; }
        }
        PriorityQueue<Integer> ready = new PriorityQueue<>();
        for (int c = 0; c < 26; c++) if (indeg[c] == 0) ready.add(c);
        StringBuilder order = new StringBuilder();
        while (!ready.isEmpty()) {
            int c = ready.poll();
            order.append((char) ('a' + c));
            for (int y : adj.get(c)) if (--indeg[y] == 0) ready.add(y);
        }
        return order.length() < 26 ? "" : order.toString();
    }
}
