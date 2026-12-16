import java.util.*;

class Solution {
    public String solve(String[] names) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int c = 0; c < 26; c++) adj.add(new ArrayList<>());
        int[] indeg = new int[26];
        for (int i = 0; i < names.length; i++) {
            for (int j = i + 1; j < names.length; j++) {
                String a = names[i], b = names[j];
                int p = 0;
                while (p < a.length() && p < b.length() && a.charAt(p) == b.charAt(p)) p++;
                if (p == b.length()) return "";
                if (p < a.length()) {
                    int x = a.charAt(p) - 'a', y = b.charAt(p) - 'a';
                    adj.get(x).add(y);
                    indeg[y]++;
                }
            }
        }
        List<Integer> left = new ArrayList<>();
        for (int c = 0; c < 26; c++) left.add(c);
        StringBuilder order = new StringBuilder();
        while (!left.isEmpty()) {
            int at = -1;
            for (int k = 0; k < left.size(); k++) if (indeg[left.get(k)] == 0) { at = k; break; }
            if (at == -1) return "";
            int pick = left.remove(at);
            order.append((char) ('a' + pick));
            for (int y : adj.get(pick)) indeg[y]--;
        }
        return order.toString();
    }
}
